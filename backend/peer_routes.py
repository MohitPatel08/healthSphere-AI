"""
peer_routes.py — HealthSphere PeerConnect Backend
==================================================
Peer-to-peer private messaging module for the HealthSphere mental-health
platform. Matches the architecture, auth, rate-limiting, moderation, and
MongoDB patterns established in community_routes.py.

Collections used (all prefixed with 'pc_' to avoid any collision):
  pc_profiles       — public user profiles (discovery pool)
  pc_friends        — friendship graph per user
  pc_friend_requests — pending inbound / outbound requests
  pc_messages       — all chat messages (indexed by chatId)
  pc_status         — online status + current mood per user
  pc_blocked        — who each user has blocked

Register in main.py:
    from peer_routes import peer_bp, init_peer, create_peer_indexes, seed_peer_profiles
    app.register_blueprint(peer_bp)
    init_peer(mongo.db)
    create_peer_indexes()
    seed_peer_profiles()   # optional — seeds demo users
"""

from flask import Blueprint, request, jsonify
from datetime import datetime, timedelta
from bson import ObjectId
from collections import defaultdict
from functools import wraps
import requests as _requests
import json as _json
import html as _html
import re as _re
import os
import time
import uuid

# Load .env automatically so os.getenv() always sees credentials,
# regardless of import order in main.py.
try:
    from dotenv import load_dotenv as _load_dotenv
    _load_dotenv(override=False)
except ImportError:
    pass  # python-dotenv not installed; env vars must be set in the system

# ── Blueprint ─────────────────────────────────────────────────────────────────
peer_bp = Blueprint('peer', __name__)

_db = None


def init_peer(db):
    """Call from main.py after creating the PyMongo db object."""
    global _db
    _db = db


# ── Config ────────────────────────────────────────────────────────────────────
OLLAMA_API_URL = 'http://localhost:11434/api/generate'
OLLAMA_MODEL   = os.getenv('OLLAMA_MODEL', 'llama3.2')

JWT_SECRET   = os.getenv('JWT_SECRET_KEY', 'change-me-in-production')
# Set COMMUNITY_AUTH_ENABLED=true in .env when your login system issues JWTs.
# Defaults to false so the module works during development without touching auth.
AUTH_ENABLED = os.getenv('COMMUNITY_AUTH_ENABLED', 'false').lower() == 'true'

ADMIN_SECRET = os.getenv('COMMUNITY_ADMIN_SECRET', 'admin-secret-change-me')

MAX_MSG_LEN          = 2000   # characters per chat message
MAX_BIO_LEN          = 200    # characters in public bio
MAX_DISPLAY_NAME_LEN = 40
MESSAGES_PER_PAGE    = 40     # history page size
FRIENDS_LIST_LIMIT   = 200    # max friends in one response

VALID_STATUSES = {'available', 'hard-day', 'dnd', 'offline'}
VALID_MOODS    = {'calm', 'anxious', 'sad', 'hopeful', 'tired', 'grateful'}
VALID_MSG_TYPES = {'text', 'hug', 'affirmation', 'support-notice', 'system', 'voice'}
VALID_AFFIRMATION_IDS = {
    'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8',
}

# Typing presence TTL — entries older than this are considered stale
TYPING_TTL_SECONDS = 8

# ── In-memory rate limiter ────────────────────────────────────────────────────
# ⚠️  PRODUCTION NOTE: _rate_store is per-process. Replace with Redis-backed
# limiter before deploying with multiple Gunicorn workers.
#   pip install flask-limiter redis
_rate_store: dict = defaultdict(list)


def _check_rate_limit(key: str, max_calls: int = 10, window: int = 60) -> bool:
    """Return True if the call is allowed, False if rate-limited."""
    now   = time.time()
    calls = [t for t in _rate_store[key] if now - t < window]
    if len(calls) >= max_calls:
        return False
    calls.append(now)
    _rate_store[key] = calls
    return True


# ── Auth helpers ──────────────────────────────────────────────────────────────
def _get_token_username() -> str | None:
    """Decode JWT from Authorization: Bearer <token> and return username."""
    auth = request.headers.get('Authorization', '')
    if not auth.startswith('Bearer '):
        return None
    token = auth[7:]
    try:
        import jwt as _jwt
        payload = _jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
        return payload.get('sub') or payload.get('username')
    except Exception:
        return None


def require_auth(f):
    """Route decorator — enforces JWT auth when AUTH_ENABLED=true."""
    @wraps(f)
    def wrapper(*args, **kwargs):
        if not AUTH_ENABLED:
            return f(*args, **kwargs)
        if not _get_token_username():
            return jsonify({'error': 'Unauthorized — please log in'}), 401
        return f(*args, **kwargs)
    return wrapper


def _authed_username() -> str:
    """
    Return the verified username for the current request.
    When auth is enabled  → decoded from JWT (tamper-proof).
    When auth is disabled → falls back to body / query string (dev mode).
    """
    if AUTH_ENABLED:
        return _get_token_username() or ''
    body = request.get_json(silent=True) or {}
    return (
        body.get('username')
        or request.args.get('username')
        or ''
    ).strip()


def _check_admin() -> bool:
    """Check X-Admin-Secret header matches ADMIN_SECRET."""
    return request.headers.get('X-Admin-Secret', '') == ADMIN_SECRET


# ── Input sanitisation ────────────────────────────────────────────────────────
def _sanitize(text: str) -> str:
    """Strip HTML tags and decode HTML entities (prevents XSS)."""
    if not isinstance(text, str):
        return ''
    text = _html.unescape(text)
    text = _re.sub(r'<[^>]+>', '', text)
    return text.strip()


def _get_chat_id(user_a: str, user_b: str) -> str:
    """Deterministic chat identifier — same value regardless of argument order."""
    return '||'.join(sorted([user_a, user_b]))


# ── Serialisation helpers ─────────────────────────────────────────────────────
def _ts_ms(dt) -> int | None:
    """Convert a datetime to JS-compatible millisecond timestamp."""
    if isinstance(dt, datetime):
        return int(dt.timestamp() * 1000)
    return dt  # already int or None


def _message_to_dict(msg: dict) -> dict:
    """Convert a MongoDB message document to a JSON-safe dict."""
    msg = dict(msg)
    msg['id'] = str(msg.pop('_id', msg.get('id', str(uuid.uuid4()))))
    msg['ts'] = _ts_ms(msg.get('ts')) or 0
    # Never expose deleted message content
    if msg.get('deleted'):
        msg['text']          = ''
        msg['affirmationId'] = None
        msg['audioData']     = None   # strip stored audio from deleted voice notes
    return msg


def _profile_to_dict(doc: dict, viewer: str | None = None) -> dict:
    """Convert a pc_profiles document to a public-safe JSON dict."""
    doc = dict(doc)
    doc['id'] = str(doc.pop('_id', ''))
    doc.pop('createdAt', None)   # internal field
    doc.pop('updatedAt', None)
    return doc


def _request_to_dict(doc: dict) -> dict:
    doc = dict(doc)
    doc['id'] = str(doc.pop('_id', ''))
    doc['sentAt'] = _ts_ms(doc.get('sentAt')) or 0
    doc.pop('updatedAt', None)
    return doc


# ── Ollama moderation ─────────────────────────────────────────────────────────
def _moderate_message(text: str) -> dict:
    """
    Run chat message text through the local Ollama model.
    Fail-open: if Ollama is unreachable, the message is allowed through.

    Returns: { isSafe, severity, reason, category, isCrisis }

    Policy (peer chat context):
    - Venting, depression, anxiety, dark feelings → always SAFE.
    - isCrisis = true if active suicidal ideation / immediate self-harm intent
      detected. Message is still allowed; a crisis banner is shown on the
      frontend.
    - isSafe = false ONLY for: hate speech, harassment, grooming, self-harm
      instructions to others, spam, or targeted abuse.
    """
    prompt = f"""You are a content moderation AI for a private peer-support chat platform.
Analyze the following chat message and classify it.

Message: \"\"\"{text}\"\"\"

Respond ONLY with a valid JSON object. No explanation, no markdown, no extra text.
Use exactly these keys:
{{
  "isSafe": true or false,
  "severity": "low" or "medium" or "high",
  "reason": "brief explanation if unsafe, empty string if safe",
  "category": "type of violation if any, empty string if safe",
  "isCrisis": true or false
}}

Rules:
- isSafe = true for: venting, depression, grief, anxiety, sadness, dark moods,
  passive suicidal ideation used for self-expression, relationship problems, anger.
- isSafe = false ONLY for: hate speech targeting identity, explicit harassment,
  grooming, instructions for self-harm given TO others, spam, or abuse.
- isCrisis = true if the sender expresses active suicidal intent or imminent
  self-harm. Crisis flag does NOT block the message (isSafe stays true);
  the frontend shows a helpline banner.
- severity "high"   → permanent block (hate speech, grooming, severe harassment).
- severity "medium" → 7-day block (repeated harassment, deliberate harm instructions).
- severity "low"    → warning only, no block.

JSON response:"""

    try:
        response = _requests.post(
            OLLAMA_API_URL,
            json={
                'model':   OLLAMA_MODEL,
                'prompt':  prompt,
                'stream':  False,
                'options': {'temperature': 0.0, 'num_predict': 150},
            },
            timeout=15,
        )

        if response.status_code != 200:
            print(f'[peer] Ollama HTTP {response.status_code} — failing open')
            return _safe_mod_default()

        raw = response.json().get('response', '').strip()
        raw = raw.replace('```json', '').replace('```', '').strip()
        start, end = raw.find('{'), raw.rfind('}')
        if start != -1 and end != -1:
            raw = raw[start:end + 1]

        result = _json.loads(raw)
        return {
            'isSafe':   bool(result.get('isSafe',   True)),
            'severity': str(result.get('severity',  'low')),
            'reason':   str(result.get('reason',    '')),
            'category': str(result.get('category',  '')),
            'isCrisis': bool(result.get('isCrisis', False)),
        }

    except _requests.exceptions.ConnectionError:
        print('[peer] Ollama not reachable — failing open')
        return _safe_mod_default()
    except _requests.exceptions.Timeout:
        print('[peer] Ollama timed out — failing open')
        return _safe_mod_default()
    except (_json.JSONDecodeError, KeyError, ValueError) as exc:
        print(f'[peer] Moderation parse error: {exc}')
        return _safe_mod_default()
    except Exception as exc:
        print(f'[peer] Unexpected moderation error: {exc}')
        return _safe_mod_default()


def _safe_mod_default() -> dict:
    return {'isSafe': True, 'severity': 'low', 'reason': '', 'category': '', 'isCrisis': False}


# ── Blocked-user helper ───────────────────────────────────────────────────────
def _is_blocked(username: str, other: str) -> bool:
    """Return True if either user has blocked the other."""
    doc_a = _db.pc_blocked.find_one({'username': username}) or {}
    doc_b = _db.pc_blocked.find_one({'username': other}) or {}
    return other in doc_a.get('blocked', []) or username in doc_b.get('blocked', [])


# ── Friendship helpers ────────────────────────────────────────────────────────
def _are_friends(user_a: str, user_b: str) -> bool:
    doc = _db.pc_friends.find_one({'username': user_a}) or {}
    return user_b in doc.get('friends', [])


def _get_friends_list(username: str) -> list[str]:
    doc = _db.pc_friends.find_one({'username': username}) or {}
    return doc.get('friends', [])


# ── MongoDB indexes ───────────────────────────────────────────────────────────
def create_peer_indexes():
    """
    Create all necessary MongoDB indexes for the peer module.
    Each index is wrapped individually so one failure never prevents the rest.
    Safe to call on every server startup (create_index is idempotent).
    """
    if _db is None:
        return

    def _idx(collection, keys, **kwargs):
        try:
            collection.create_index(keys, **kwargs)
        except Exception as exc:
            print(f'⚠️  Peer index {keys} on {collection.name}: {exc}')

    # Profiles
    _idx(_db.pc_profiles, [('username', 1)],        unique=True)
    _idx(_db.pc_profiles, [('isDiscoverable', 1)])
    _idx(_db.pc_profiles, [('displayName', 1)])
    _idx(_db.pc_profiles, [('status', 1)])

    # Friends
    _idx(_db.pc_friends, [('username', 1)], unique=True)

    # Friend requests
    _idx(_db.pc_friend_requests, [('toUsername', 1), ('status', 1)])
    _idx(_db.pc_friend_requests, [('fromUsername', 1), ('status', 1)])
    _idx(_db.pc_friend_requests, [('fromUsername', 1), ('toUsername', 1)], unique=True)
    _idx(_db.pc_friend_requests, [('sentAt', -1)])

    # Messages
    _idx(_db.pc_messages, [('chatId', 1), ('ts', -1)])
    _idx(_db.pc_messages, [('fromUsername', 1)])
    _idx(_db.pc_messages, [('toUsername', 1)])
    _idx(_db.pc_messages, [('chatId', 1), ('read', 1)])
    _idx(_db.pc_messages, [('ts', -1)])

    # Status
    _idx(_db.pc_status, [('username', 1)], unique=True)
    _idx(_db.pc_status, [('updatedAt', -1)])

    # Blocked
    _idx(_db.pc_blocked, [('username', 1)], unique=True)

    print('✅ PeerConnect indexes created!')


# ── Demo profile seeding ──────────────────────────────────────────────────────
_DEMO_PROFILES = [
    {'username': 'serene_jay',    'displayName': 'Jay K.',    'avatar': '🦋',
     'bio': 'Healing one day at a time',         'mood': 'calm',     'status': 'online'},
    {'username': 'gentle_river',  'displayName': 'River M.',  'avatar': '🌊',
     'bio': 'Anxiety warrior & cat lover',        'mood': 'hopeful',  'status': 'online'},
    {'username': 'starlight_sam', 'displayName': 'Sam T.',    'avatar': '⭐',
     'bio': 'Finding beauty in small things',    'mood': 'grateful', 'status': 'away'},
    {'username': 'quiet_oak',     'displayName': 'Oak L.',    'avatar': '🌿',
     'bio': 'Introvert. Nature heals me.',        'mood': 'calm',     'status': 'online'},
    {'username': 'brave_dawn',    'displayName': 'Dawn P.',   'avatar': '🌅',
     'bio': 'Recovery road. Step by step.',      'mood': 'hopeful',  'status': 'hard-day'},
    {'username': 'moonbeam_alex', 'displayName': 'Alex N.',   'avatar': '🌙',
     'bio': 'Night owl with anxiety',             'mood': 'anxious',  'status': 'online'},
    {'username': 'warm_ember',    'displayName': 'Ember R.',  'avatar': '🔥',
     'bio': 'Building resilience daily',          'mood': 'tired',    'status': 'offline'},
    {'username': 'silver_cloud',  'displayName': 'Cloud S.',  'avatar': '☁️',
     'bio': 'Finding silver linings',             'mood': 'sad',      'status': 'online'},
    {'username': 'lotus_rose',    'displayName': 'Rose T.',   'avatar': '🌸',
     'bio': 'Mindfulness & meditations',          'mood': 'calm',     'status': 'away'},
    {'username': 'steady_pine',   'displayName': 'Pine W.',   'avatar': '🌲',
     'bio': 'Trauma survivor. Steady growth.',   'mood': 'hopeful',  'status': 'online'},
]


def seed_peer_profiles():
    """
    Idempotent — inserts demo profiles if they do not already exist.
    Safe to call on every startup.
    """
    if _db is None:
        return
    inserted = 0
    for p in _DEMO_PROFILES:
        if not _db.pc_profiles.find_one({'username': p['username']}):
            _db.pc_profiles.insert_one({
                **p,
                'isDiscoverable': True,
                'createdAt':      datetime.utcnow(),
                'updatedAt':      datetime.utcnow(),
            })
            _db.pc_status.update_one(
                {'username': p['username']},
                {'$set': {
                    'username':  p['username'],
                    'status':    p.get('status', 'offline'),
                    'mood':      p.get('mood', 'calm'),
                    'typingTo':  None,
                    'lastSeen':  datetime.utcnow(),
                    'updatedAt': datetime.utcnow(),
                }},
                upsert=True,
            )
            inserted += 1
    print(f'✅ PeerConnect: seeded {inserted} demo profile(s).')


# ============================================================================
# ROUTES
# ============================================================================

# ── GET /api/peer/health ─────────────────────────────────────────────────────
@peer_bp.route('/api/peer/health', methods=['GET'])
def peer_health():
    """
    Simple health-check endpoint.
    Response: { status: 'ok', module: 'peer', db: true|false }
    """
    db_ok = False
    try:
        _db.command('ping')
        db_ok = True
    except Exception:
        pass
    return jsonify({'status': 'ok', 'module': 'peer', 'db': db_ok}), 200


# ============================================================================
# PROFILES
# ============================================================================

# ── GET /api/peer/users/search ───────────────────────────────────────────────
@peer_bp.route('/api/peer/users/search', methods=['GET'])
@require_auth
def peer_search_users():
    """
    Search real database users for PeerConnect.
    Replaces the old pc_profiles-only search so that real registered accounts
    (stored in the `users` collection) are discoverable.

    Query params:
      q   — search string (min 2 chars)
      me  — current user's username (excluded from results)

    Response: { users: [UserObject, ...], count: <int> }
    """
    q  = request.args.get('q', '').strip()
    me = _authed_username() or request.args.get('me', '').strip()

    if len(q) < 2:
        return jsonify({'users': [], 'count': 0})

    try:
        regex_filter = {'$regex': q, '$options': 'i'}

        cursor = _db.users.find(
            {
                'username': {'$ne': me},
                '$or': [
                    {'username':     regex_filter},
                    {'full_name':    regex_filter},
                    {'display_name': regex_filter},
                ]
            },
            {
                'password': 0,
                'email':    0,
                '_id':      0,
            }
        ).limit(15)

        users = []
        for u in cursor:
            uname = u.get('username', '')
            if not uname:
                continue

            profile = _db.peer_profiles.find_one(
                {'username': uname},
                {'_id': 0}
            ) or {}

            display_name = (
                profile.get('displayName')
                or u.get('full_name')
                or u.get('display_name')
                or uname
            )

            users.append({
                'username':    uname,
                'displayName': display_name,
                'avatar':      profile.get('avatar', '🌿'),
                'bio':         profile.get('bio', ''),
                'mood':        profile.get('mood', 'calm'),
                'status':      profile.get('status', 'online'),
            })

        return jsonify({'users': users, 'count': len(users)})

    except Exception as e:
        print(f'[PeerConnect] /api/peer/users/search error: {e}')
        return jsonify({'error': 'Search could not be completed', 'users': []}), 500

# ── GET /api/peer/users/<target_username>/profile ────────────────────────────
@peer_bp.route('/api/peer/users/<target_username>/profile', methods=['GET'])
@require_auth
def get_user_profile(target_username):
    """
    Return the public profile of a specific user, including live status and
    current mood.

    Response: { user: ProfileObject }
    """
    username = _authed_username() or request.args.get('username', '').strip()

    doc = _db.pc_profiles.find_one({'username': target_username})
    if not doc:
        return jsonify({'error': 'User not found'}), 404

    if _is_blocked(username, target_username):
        return jsonify({'error': 'User not found'}), 404

    p = _profile_to_dict(doc)

    s = _db.pc_status.find_one({'username': target_username}) or {}
    p['status']   = s.get('status',  doc.get('status', 'offline'))
    p['mood']     = s.get('mood',    doc.get('mood',   'calm'))
    p['lastSeen'] = _ts_ms(s.get('lastSeen'))
    p['isFriend'] = _are_friends(username, target_username)

    return jsonify({'user': p}), 200


# ── GET /api/peer/users/<target_username> ────────────────────────────────────
@peer_bp.route('/api/peer/users/<target_username>', methods=['GET'])
@require_auth
def peer_get_user_profile(target_username):
    """
    Return a single user's PeerConnect-visible profile by username.
    Looks up the real `users` collection and enriches with `peer_profiles` data.
    Called when a user is added as a friend to populate the chat header.

    Response: { username, displayName, avatar, bio, mood, status }
    """
    try:
        user = _db.users.find_one(
            {'username': target_username},
            {'password': 0, 'email': 0, '_id': 0}
        )
        if not user:
            return jsonify({'error': 'User not found'}), 404

        profile = _db.peer_profiles.find_one(
            {'username': target_username},
            {'_id': 0}
        ) or {}

        return jsonify({
            'username':    target_username,
            'displayName': (
                profile.get('displayName')
                or user.get('full_name')
                or user.get('display_name')
                or target_username
            ),
            'avatar': profile.get('avatar', '🌿'),
            'bio':    profile.get('bio', ''),
            'mood':   profile.get('mood', 'calm'),
            'status': profile.get('status', 'online'),
        })

    except Exception as e:
        print(f'[PeerConnect] /api/peer/users/{target_username} error: {e}')
        return jsonify({'error': 'Could not load profile'}), 500


# ── POST /api/peer/users/profile ─────────────────────────────────────────────
@peer_bp.route('/api/peer/users/profile', methods=['POST'])
@require_auth
def upsert_profile():
    """
    Create or update the caller's public profile.
    Called automatically on first login and whenever the user edits their bio
    or avatar in the frontend settings.

    Body (all fields optional except username):
      username      — string (required)
      displayName   — string (max 40 chars)
      avatar        — single emoji character
      bio           — string (max 200 chars)
      isDiscoverable — bool (default true)

    Response: { profile: ProfileObject }
    """
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    if not username:
        return jsonify({'error': 'username is required'}), 400

    display_name   = _sanitize(data.get('displayName', '')).strip()
    avatar         = _sanitize(data.get('avatar',      '🌿')).strip()
    bio            = _sanitize(data.get('bio',         '')).strip()
    is_discoverable = bool(data.get('isDiscoverable', True))

    # Validation
    if display_name and len(display_name) > MAX_DISPLAY_NAME_LEN:
        return jsonify({'error': f'displayName must be ≤ {MAX_DISPLAY_NAME_LEN} characters'}), 400
    if bio and len(bio) > MAX_BIO_LEN:
        return jsonify({'error': f'bio must be ≤ {MAX_BIO_LEN} characters'}), 400

    # Fall back to username as displayName if not provided
    if not display_name:
        existing = _db.pc_profiles.find_one({'username': username})
        display_name = (existing or {}).get('displayName', username)

    update_fields = {
        'username':       username,
        'displayName':    display_name,
        'avatar':         avatar or '🌿',
        'bio':            bio,
        'isDiscoverable': is_discoverable,
        'updatedAt':      datetime.utcnow(),
    }

    _db.pc_profiles.update_one(
        {'username': username},
        {
            '$set':         update_fields,
            '$setOnInsert': {'createdAt': datetime.utcnow()},
        },
        upsert=True,
    )

    doc = _db.pc_profiles.find_one({'username': username})
    return jsonify({'profile': _profile_to_dict(doc)}), 200


# ============================================================================
# STATUS & MOOD
# ============================================================================

# ── GET /api/peer/status/<username> ──────────────────────────────────────────
@peer_bp.route('/api/peer/status/<username>', methods=['GET'])
@require_auth
def get_status(username):
    """
    Return the live status and mood for a given user.

    Response: { username, status, mood, lastSeen }
    """
    doc = _db.pc_status.find_one({'username': username}) or {}
    return jsonify({
        'username': username,
        'status':   doc.get('status',   'offline'),
        'mood':     doc.get('mood',     'calm'),
        'lastSeen': _ts_ms(doc.get('lastSeen')),
    }), 200


# ── PUT /api/peer/status/<username> ──────────────────────────────────────────
@peer_bp.route('/api/peer/status/<username>', methods=['PUT'])
@require_auth
def update_status(username):
    """
    Update the caller's presence status and/or current mood.

    Body:
      status — 'available' | 'hard-day' | 'dnd' | 'offline'
      mood   — 'calm' | 'anxious' | 'sad' | 'hopeful' | 'tired' | 'grateful'

    Response: { username, status, mood, lastSeen }
    """
    caller = _authed_username()
    if AUTH_ENABLED and caller != username:
        return jsonify({'error': 'Forbidden — you can only update your own status'}), 403

    data   = request.get_json() or {}
    status = data.get('status', '').strip().lower()
    mood   = data.get('mood',   '').strip().lower()

    if status and status not in VALID_STATUSES:
        return jsonify({'error': f"status must be one of: {', '.join(sorted(VALID_STATUSES))}"}), 400
    if mood and mood not in VALID_MOODS:
        return jsonify({'error': f"mood must be one of: {', '.join(sorted(VALID_MOODS))}"}), 400

    set_fields = {'lastSeen': datetime.utcnow(), 'updatedAt': datetime.utcnow()}
    if status:
        set_fields['status'] = status
    if mood:
        set_fields['mood'] = mood

    _db.pc_status.update_one(
        {'username': username},
        {
            '$set':         set_fields,
            '$setOnInsert': {'username': username},
        },
        upsert=True,
    )
    # Mirror to profile so search results reflect live status
    if status:
        _db.pc_profiles.update_one({'username': username}, {'$set': {'status': status}})
    if mood:
        _db.pc_profiles.update_one({'username': username}, {'$set': {'mood': mood}})

    doc = _db.pc_status.find_one({'username': username}) or {}
    return jsonify({
        'username': username,
        'status':   doc.get('status',   status or 'offline'),
        'mood':     doc.get('mood',     mood   or 'calm'),
        'lastSeen': _ts_ms(doc.get('lastSeen')),
    }), 200


# ── GET /api/peer/status/batch ────────────────────────────────────────────────
@peer_bp.route('/api/peer/status/batch', methods=['GET'])
@require_auth
def batch_status():
    """
    Return status + mood for multiple users at once (for populating friend list).

    Query param:
      usernames — comma-separated list of usernames (max 50)

    Response: { statuses: { <username>: { status, mood, lastSeen }, ... } }
    """
    raw       = request.args.get('usernames', '')
    usernames = [u.strip() for u in raw.split(',') if u.strip()][:50]

    if not usernames:
        return jsonify({'statuses': {}}), 200

    cursor = _db.pc_status.find({'username': {'$in': usernames}})
    result = {}
    for doc in cursor:
        uname           = doc['username']
        result[uname]   = {
            'status':   doc.get('status',   'offline'),
            'mood':     doc.get('mood',     'calm'),
            'lastSeen': _ts_ms(doc.get('lastSeen')),
        }

    # Fill in 'offline' for any usernames not found in pc_status
    for u in usernames:
        if u not in result:
            result[u] = {'status': 'offline', 'mood': 'calm', 'lastSeen': None}

    return jsonify({'statuses': result}), 200


# ── POST /api/peer/typing ─────────────────────────────────────────────────────
@peer_bp.route('/api/peer/typing', methods=['POST'])
@require_auth
def set_typing():
    """
    Signal that the caller is (or has stopped) typing to a specific peer.
    The frontend should call this with isTyping=true on keystroke (debounced),
    and with isTyping=false on send / blur / timeout.

    Body: { username, to, isTyping }
    Response: { ok: true }
    """
    data      = request.get_json() or {}
    username  = _authed_username() or data.get('username', '').strip()
    to        = _sanitize(data.get('to', '')).strip()
    is_typing = bool(data.get('isTyping', False))

    if not username or not to:
        return jsonify({'error': 'username and to are required'}), 400

    typing_to = to if is_typing else None
    _db.pc_status.update_one(
        {'username': username},
        {
            '$set':         {'typingTo': typing_to, 'typingAt': datetime.utcnow()},
            '$setOnInsert': {'username': username},
        },
        upsert=True,
    )
    return jsonify({'ok': True}), 200


# ── GET /api/peer/typing/<username> ──────────────────────────────────────────
@peer_bp.route('/api/peer/typing/<username>', methods=['GET'])
@require_auth
def get_typing(username):
    """
    Poll whether any of this user's friends are currently typing to them.
    Entries older than TYPING_TTL_SECONDS are considered stale and ignored.

    Response: { typingFrom: [username, ...] }
    """
    friends_list = _get_friends_list(username)
    if not friends_list:
        return jsonify({'typingFrom': []}), 200

    cutoff = datetime.utcnow() - timedelta(seconds=TYPING_TTL_SECONDS)
    cursor = _db.pc_status.find({
        'username':  {'$in': friends_list},
        'typingTo':  username,
        'typingAt':  {'$gte': cutoff},
    })
    typing_from = [doc['username'] for doc in cursor]
    return jsonify({'typingFrom': typing_from}), 200


# ============================================================================
# FRIENDS & FRIEND REQUESTS
# ============================================================================

# ── GET /api/peer/friends/<username> ─────────────────────────────────────────
@peer_bp.route('/api/peer/friends/<username>', methods=['GET'])
@require_auth
def get_friends(username):
    """
    Return the full friends list with live status, mood, and the last
    message preview for each conversation.

    Response:
    {
      friends: [
        {
          username, displayName, avatar, bio, status, mood, lastSeen,
          lastMessage: { type, text, ts } | null,
          unreadCount: int
        },
        ...
      ]
    }
    """
    caller = _authed_username()
    if AUTH_ENABLED and caller != username:
        return jsonify({'error': 'Forbidden'}), 403

    friends_list = _get_friends_list(username)
    if not friends_list:
        return jsonify({'friends': []}), 200

    # Pre-fetch profiles, statuses in bulk
    profiles_map = {
        d['username']: d
        for d in _db.pc_profiles.find({'username': {'$in': friends_list}})
    }
    statuses_map = {
        d['username']: d
        for d in _db.pc_status.find({'username': {'$in': friends_list}})
    }

    # Build chat IDs for last-message lookup
    chat_ids  = [_get_chat_id(username, f) for f in friends_list]
    # For each chatId, find the most recent non-deleted message
    last_msgs = {}
    for cid in chat_ids:
        msg = _db.pc_messages.find_one(
            {'chatId': cid, 'deleted': {'$ne': True}},
            sort=[('ts', -1)],
        )
        if msg:
            last_msgs[cid] = _message_to_dict(msg)

    # Unread counts: messages sent TO the caller that haven't been read
    unread_counts = {}
    pipeline = [
        {'$match': {
            'toUsername': username,
            'read':       False,
            'deleted':    {'$ne': True},
            'chatId':     {'$in': chat_ids},
        }},
        {'$group': {'_id': '$chatId', 'count': {'$sum': 1}}},
    ]
    for row in _db.pc_messages.aggregate(pipeline):
        unread_counts[row['_id']] = row['count']

    friends_out = []
    for friend_uname in friends_list:
        prof = profiles_map.get(friend_uname) or {}
        stat = statuses_map.get(friend_uname) or {}
        cid  = _get_chat_id(username, friend_uname)

        friends_out.append({
            'username':    friend_uname,
            'displayName': prof.get('displayName', friend_uname),
            'avatar':      prof.get('avatar', '🌿'),
            'bio':         prof.get('bio', ''),
            'status':      stat.get('status', prof.get('status', 'offline')),
            'mood':        stat.get('mood',   prof.get('mood',   'calm')),
            'lastSeen':    _ts_ms(stat.get('lastSeen')),
            'lastMessage': last_msgs.get(cid),
            'unreadCount': unread_counts.get(cid, 0),
        })

    # Sort: friends with unread messages first, then by last message timestamp
    friends_out.sort(
        key=lambda f: (
            -(f['unreadCount'] > 0),
            -(f['lastMessage']['ts'] if f.get('lastMessage') else 0),
        )
    )

    return jsonify({'friends': friends_out}), 200


# ── POST /api/peer/friends/request ───────────────────────────────────────────
@peer_bp.route('/api/peer/friends/request', methods=['POST'])
@require_auth
def send_friend_request():
    """
    Send a friend request from the calling user to another user.

    Body: { username (sender), to (recipient username) }
    Response: { requestId, fromUsername, toUsername, sentAt, status }

    Returns 409 if:
      - Already friends
      - A pending request already exists in either direction
    """
    data = request.get_json() or {}
    from_user = _authed_username() or data.get('username', '').strip()
    to_user   = _sanitize(data.get('to', '')).strip()

    if not from_user or not to_user:
        return jsonify({'error': 'username and to are required'}), 400
    if from_user == to_user:
        return jsonify({'error': 'Cannot send a friend request to yourself'}), 400

    if not _check_rate_limit(f'fr_send:{from_user}', max_calls=15, window=600):
        return jsonify({'error': 'Too many requests — please wait a moment.'}), 429

    # Check target exists in pc_profiles OR the main users collection.
    # Real users who have never opened PeerConnect won't have a pc_profile yet.
    profile_exists = _db.pc_profiles.find_one({'username': to_user})
    user_exists    = _db.users.find_one(
        {'username': to_user},
        {'_id': 1, 'full_name': 1, 'display_name': 1},
    )
    if not profile_exists and not user_exists:
        return jsonify({'error': 'User not found'}), 404

    # Seed a minimal pc_profile so all downstream queries work correctly
    if not profile_exists and user_exists:
        _db.pc_profiles.update_one(
            {'username': to_user},
            {'$setOnInsert': {
                'username':       to_user,
                'displayName':    (
                    user_exists.get('full_name')
                    or user_exists.get('display_name')
                    or to_user
                ),
                'avatar':         '🌿',
                'bio':            '',
                'isDiscoverable': True,
                'createdAt':      datetime.utcnow(),
                'updatedAt':      datetime.utcnow(),
            }},
            upsert=True,
        )

    if _is_blocked(from_user, to_user):
        return jsonify({'error': 'Cannot send request to this user'}), 403

    if _are_friends(from_user, to_user):
        return jsonify({'error': 'Already friends'}), 409

    # Check existing request in either direction
    existing = _db.pc_friend_requests.find_one({
        '$or': [
            {'fromUsername': from_user, 'toUsername': to_user,   'status': 'pending'},
            {'fromUsername': to_user,   'toUsername': from_user, 'status': 'pending'},
        ]
    })
    if existing:
        return jsonify({'error': 'A pending request already exists between these users'}), 409

    doc = {
        'fromUsername': from_user,
        'toUsername':   to_user,
        'status':       'pending',
        'sentAt':       datetime.utcnow(),
    }

    try:
        result = _db.pc_friend_requests.insert_one(doc)
    except Exception:
        # Unique-index violation means a request already exists
        return jsonify({'error': 'Friend request already sent'}), 409

    doc['_id'] = result.inserted_id
    return jsonify({'request': _request_to_dict(doc)}), 201


# ── GET /api/peer/friends/requests/<username> ─────────────────────────────────
@peer_bp.route('/api/peer/friends/requests/<username>', methods=['GET'])
@require_auth
def get_friend_requests(username):
    """
    Return all PENDING inbound friend requests for the given user.

    Response: { requests: [{ id, fromUsername, displayName, avatar, sentAt }, ...] }
    """
    caller = _authed_username()
    if AUTH_ENABLED and caller != username:
        return jsonify({'error': 'Forbidden'}), 403

    cursor = (
        _db.pc_friend_requests
        .find({'toUsername': username, 'status': 'pending'})
        .sort('sentAt', -1)
        .limit(50)
    )

    requests_out = []
    for doc in cursor:
        req = _request_to_dict(doc)
        # Enrich with sender profile info
        prof = _db.pc_profiles.find_one({'username': req['fromUsername']}) or {}
        req['displayName'] = prof.get('displayName', req['fromUsername'])
        req['avatar']      = prof.get('avatar', '🌿')
        req['bio']         = prof.get('bio', '')
        requests_out.append(req)

    return jsonify({'requests': requests_out}), 200


# ── POST /api/peer/friends/accept ─────────────────────────────────────────────
@peer_bp.route('/api/peer/friends/accept', methods=['POST'])
@require_auth
def accept_friend_request():
    """
    Accept a pending inbound friend request.
    Adds both users to each other's friends list and marks the request as accepted.

    Body: { username (acceptor), fromUsername }
    Response: { accepted: true, friend: ProfileObject }
    """
    data          = request.get_json() or {}
    username      = _authed_username() or data.get('username', '').strip()
    from_username = _sanitize(data.get('fromUsername', '')).strip()

    if not username or not from_username:
        return jsonify({'error': 'username and fromUsername are required'}), 400

    req_doc = _db.pc_friend_requests.find_one({
        'fromUsername': from_username,
        'toUsername':   username,
        'status':       'pending',
    })
    if not req_doc:
        return jsonify({'error': 'No pending request found'}), 404

    # Update request to accepted
    _db.pc_friend_requests.update_one(
        {'_id': req_doc['_id']},
        {'$set': {'status': 'accepted', 'updatedAt': datetime.utcnow()}},
    )

    # Add each other to friends lists (idempotent via $addToSet)
    for user, friend in [(username, from_username), (from_username, username)]:
        _db.pc_friends.update_one(
            {'username': user},
            {
                '$addToSet':    {'friends': friend},
                '$setOnInsert': {'username': user},
            },
            upsert=True,
        )

    # Return enriched profile of the new friend
    prof = _db.pc_profiles.find_one({'username': from_username}) or {}
    stat = _db.pc_status.find_one({'username': from_username}) or {}
    friend_profile                = _profile_to_dict(prof) if prof else {'username': from_username}
    friend_profile['status']      = stat.get('status', 'offline')
    friend_profile['mood']        = stat.get('mood', 'calm')
    friend_profile['isFriend']    = True
    friend_profile['unreadCount'] = 0
    friend_profile['lastMessage'] = None

    return jsonify({'accepted': True, 'friend': friend_profile}), 200


# ── POST /api/peer/friends/decline ────────────────────────────────────────────
@peer_bp.route('/api/peer/friends/decline', methods=['POST'])
@require_auth
def decline_friend_request():
    """
    Decline or cancel a pending friend request.

    Body:
      { username (decliner), fromUsername }  → decline inbound request
      OR
      { username (canceller), toUsername }   → cancel outbound request

    Response: { declined: true }
    """
    data          = request.get_json() or {}
    username      = _authed_username() or data.get('username', '').strip()
    from_username = _sanitize(data.get('fromUsername', '')).strip()
    to_username   = _sanitize(data.get('toUsername',   '')).strip()

    if not username:
        return jsonify({'error': 'username is required'}), 400

    if from_username:
        # Declining an inbound request
        result = _db.pc_friend_requests.delete_one({
            'fromUsername': from_username,
            'toUsername':   username,
            'status':       'pending',
        })
    elif to_username:
        # Cancelling an outbound request
        result = _db.pc_friend_requests.delete_one({
            'fromUsername': username,
            'toUsername':   to_username,
            'status':       'pending',
        })
    else:
        return jsonify({'error': 'fromUsername or toUsername is required'}), 400

    if result.deleted_count == 0:
        return jsonify({'error': 'No pending request found'}), 404

    return jsonify({'declined': True}), 200


# ── DELETE /api/peer/friends ──────────────────────────────────────────────────
@peer_bp.route('/api/peer/friends', methods=['DELETE'])
@require_auth
def remove_friend():
    """
    Remove a friend from both users' lists (mutual unfriend).

    Body: { username, friendUsername }
    Response: { removed: true, friendUsername }
    """
    data            = request.get_json() or {}
    username        = _authed_username() or data.get('username', '').strip()
    friend_username = _sanitize(data.get('friendUsername', '')).strip()

    if not username or not friend_username:
        return jsonify({'error': 'username and friendUsername are required'}), 400

    # Remove from both sides
    for user, friend in [(username, friend_username), (friend_username, username)]:
        _db.pc_friends.update_one(
            {'username': user},
            {'$pull': {'friends': friend}},
        )

    return jsonify({'removed': True, 'friendUsername': friend_username}), 200


# ============================================================================
# BLOCK / UNBLOCK
# ============================================================================

# ── POST /api/peer/block ──────────────────────────────────────────────────────
@peer_bp.route('/api/peer/block', methods=['POST'])
@require_auth
def block_peer():
    """
    Block a user. Automatically removes them from the friends list.

    Body: { username, blockedUsername }
    Response: { blocked: [blocked usernames] }
    """
    data             = request.get_json() or {}
    username         = _authed_username() or data.get('username', '').strip()
    blocked_username = _sanitize(data.get('blockedUsername', '')).strip()

    if not username or not blocked_username:
        return jsonify({'error': 'username and blockedUsername are required'}), 400
    if username == blocked_username:
        return jsonify({'error': 'Cannot block yourself'}), 400

    _db.pc_blocked.update_one(
        {'username': username},
        {
            '$addToSet':    {'blocked': blocked_username},
            '$setOnInsert': {'username': username},
        },
        upsert=True,
    )
    # Remove from friends on both sides
    for user, friend in [(username, blocked_username), (blocked_username, username)]:
        _db.pc_friends.update_one({'username': user}, {'$pull': {'friends': friend}})

    doc = _db.pc_blocked.find_one({'username': username}) or {}
    return jsonify({'blocked': doc.get('blocked', [])}), 200


# ── DELETE /api/peer/block ────────────────────────────────────────────────────
@peer_bp.route('/api/peer/block', methods=['DELETE'])
@require_auth
def unblock_peer():
    """
    Unblock a previously blocked user.

    Body: { username, blockedUsername }
    Response: { unblocked: true, blocked: [remaining blocked usernames] }
    """
    data             = request.get_json() or {}
    username         = _authed_username() or data.get('username', '').strip()
    blocked_username = _sanitize(data.get('blockedUsername', '')).strip()

    if not username or not blocked_username:
        return jsonify({'error': 'username and blockedUsername are required'}), 400

    _db.pc_blocked.update_one(
        {'username': username},
        {'$pull': {'blocked': blocked_username}},
    )
    doc = _db.pc_blocked.find_one({'username': username}) or {}
    return jsonify({'unblocked': True, 'blocked': doc.get('blocked', [])}), 200


# ── GET /api/peer/block/<username> ────────────────────────────────────────────
@peer_bp.route('/api/peer/block/<username>', methods=['GET'])
@require_auth
def get_blocked(username):
    """
    Return the list of users blocked by username.

    Response: { blocked: [username, ...] }
    """
    caller = _authed_username()
    if AUTH_ENABLED and caller != username:
        return jsonify({'error': 'Forbidden'}), 403

    doc = _db.pc_blocked.find_one({'username': username}) or {}
    return jsonify({'blocked': doc.get('blocked', [])}), 200


# ============================================================================
# MESSAGES
# ============================================================================

# ── GET /api/peer/messages/<username>/<peer_username> ─────────────────────────
@peer_bp.route('/api/peer/messages/<username>/<peer_username>', methods=['GET'])
@require_auth
def get_messages(username, peer_username):
    """
    Return paginated chat history between two users, oldest-first within the
    page so the frontend can simply append to the message list.

    Query params:
      before  — ISO timestamp or ms timestamp; returns messages older than this
      limit   — page size (1–100, default 40)

    Response:
    {
      messages: [MessageObject, ...],
      hasMore:  bool,
      chatId:   str
    }
    """
    caller = _authed_username()
    if AUTH_ENABLED and caller != username:
        return jsonify({'error': 'Forbidden'}), 403

    if _is_blocked(username, peer_username):
        return jsonify({'error': 'Cannot retrieve messages with this user'}), 403

    try:
        limit = min(max(1, int(request.args.get('limit', MESSAGES_PER_PAGE))), 100)
    except (ValueError, TypeError):
        limit = MESSAGES_PER_PAGE

    chat_id = _get_chat_id(username, peer_username)
    query   = {'chatId': chat_id}

    before_param = request.args.get('before', '').strip()
    if before_param:
        try:
            before_ts = int(before_param)
            query['ts'] = {'$lt': datetime.utcfromtimestamp(before_ts / 1000)}
        except (ValueError, TypeError):
            pass

    cursor = (
        _db.pc_messages.find(query)
        .sort('ts', -1)               # newest first from DB
        .limit(limit + 1)             # +1 to determine hasMore
    )

    msgs     = list(cursor)
    has_more = len(msgs) > limit
    if has_more:
        msgs = msgs[:limit]

    # Reverse so the response is chronological (oldest → newest)
    msgs.reverse()

    return jsonify({
        'messages': [_message_to_dict(m) for m in msgs],
        'hasMore':  has_more,
        'chatId':   chat_id,
    }), 200


# ── POST /api/peer/messages ───────────────────────────────────────────────────
@peer_bp.route('/api/peer/messages', methods=['POST'])
@require_auth
def send_message():
    """
    Send a message from one user to another.

    Body:
      from           — sender username (required)
      to             — recipient username (required)
      type           — 'text' | 'hug' | 'affirmation' | 'support-notice'
      text           — message text (required for type='text')
      mood           — sender's current mood (optional)
      affirmationId  — affirmation card ID (required for type='affirmation')
      supportType    — support type label (for type='support-notice')

    Rate limited: 30 messages per user per minute.

    Response: { message: MessageObject }
    """
    data          = request.get_json() or {}
    from_username = _authed_username() or data.get('from', '').strip()
    to_username   = _sanitize(data.get('to',   '')).strip()
    msg_type      = _sanitize(data.get('type', 'text')).strip().lower()
    text          = _sanitize(data.get('text', '')).strip()
    mood          = (data.get('mood') or '').strip().lower() or None
    aff_id        = _sanitize(data.get('affirmationId', '')).strip() or None
    support_type  = _sanitize(data.get('supportType', '')).strip() or None
    reply_to_id   = _sanitize(data.get('replyToId', '') or '').strip() or None
    audio_data    = (data.get('audioData', '') or '').strip() or None  # base64 data-URL for voice notes

    if not from_username or not to_username:
        return jsonify({'error': 'from and to are required'}), 400

    if msg_type not in VALID_MSG_TYPES:
        return jsonify({'error': f"type must be one of: {', '.join(sorted(VALID_MSG_TYPES))}"}), 400

    if msg_type == 'text' and not text:
        return jsonify({'error': 'text is required for type=text'}), 400

    if msg_type == 'text' and len(text) > MAX_MSG_LEN:
        return jsonify({'error': f'Message exceeds {MAX_MSG_LEN} character limit'}), 400

    if msg_type == 'affirmation' and (not aff_id or aff_id not in VALID_AFFIRMATION_IDS):
        return jsonify({'error': 'Valid affirmationId is required for type=affirmation'}), 400

    if msg_type == 'voice' and not audio_data:
        return jsonify({'error': 'audioData is required for type=voice'}), 400
    MAX_VOICE_BYTES = 800_000  # ~600 KB base64 ≈ ~450 KB raw audio — fits a ~30 s note at 128 kbps
    if msg_type == 'voice' and len(audio_data) > MAX_VOICE_BYTES:
        return jsonify({'error': 'Voice note exceeds the 450 KB size limit — please keep notes under ~30 s'}), 400

    if mood and mood not in VALID_MOODS:
        mood = None

    if not _check_rate_limit(f'msg:{from_username}', max_calls=30, window=60):
        return jsonify({'error': 'RATE_LIMITED', 'message': 'Too many messages — please slow down.'}), 429

    if _is_blocked(from_username, to_username):
        return jsonify({'error': 'Cannot send messages to this user'}), 403

    # Only enforce friendship check for real text/affirmation/hug messages
    # (support-notice can be sent by the system even before friendship is confirmed)
    if msg_type in ('text', 'hug', 'affirmation'):
        if not _are_friends(from_username, to_username):
            return jsonify({'error': 'You must be friends to send messages'}), 403

    # ── Content moderation (text messages only) ─────────────────────────────
    is_crisis = False
    if msg_type == 'text' and text:
        mod = _moderate_message(text)
        if not mod['isSafe']:
            # Log the blocked message attempt but do not ban (private chat context)
            print(
                f'[peer] Message from {from_username} to {to_username} blocked '
                f'(severity={mod["severity"]}, reason={mod["reason"]!r})'
            )
            return jsonify({
                'error':    'MESSAGE_BLOCKED',
                'severity': mod['severity'],
                'reason':   mod['reason'],
                'category': mod['category'],
            }), 422
        is_crisis = mod.get('isCrisis', False)

    # ── Persist message ─────────────────────────────────────────────────────
    chat_id = _get_chat_id(from_username, to_username)

    # ── Resolve reply-to reference ───────────────────────────────────────────
    # Store a denormalised snapshot so the quote renders even if original deleted.
    reply_to_data = None
    if reply_to_id:
        try:
            ref_oid = ObjectId(reply_to_id)
            ref_msg = _db.pc_messages.find_one(
                {'_id': ref_oid, 'chatId': chat_id, 'deleted': {'$ne': True}},
            )
            if ref_msg:
                reply_to_data = {
                    'id':           str(ref_msg['_id']),
                    'fromUsername': ref_msg.get('fromUsername', ''),
                    'text':         ref_msg.get('text', '')[:150],
                    'type':         ref_msg.get('type', 'text'),
                }
        except Exception:
            pass

    msg_doc = {
        'chatId':        chat_id,
        'fromUsername':  from_username,
        'toUsername':    to_username,
        'type':          msg_type,
        'text':          text if msg_type == 'text' else '',
        'mood':          mood,
        'affirmationId': aff_id,
        'audioData':     audio_data if msg_type == 'voice' else None,
        'supportType':   support_type,
        'replyTo':       reply_to_data,
        'isCrisis':      is_crisis,
        'ts':            datetime.utcnow(),
        'read':          False,
        'deleted':       False,
    }

    result      = _db.pc_messages.insert_one(msg_doc)
    msg_doc['_id'] = result.inserted_id

    # Clear the sender's typing indicator
    _db.pc_status.update_one(
        {'username': from_username},
        {'$set': {'typingTo': None, 'lastSeen': datetime.utcnow()}},
    )

    return jsonify({'message': _message_to_dict(msg_doc), 'isCrisis': is_crisis}), 201


# ── PUT /api/peer/messages/read ───────────────────────────────────────────────
@peer_bp.route('/api/peer/messages/read', methods=['PUT'])
@require_auth
def mark_messages_read():
    """
    Mark all unread messages in a conversation as read.
    Call this whenever the user opens or focuses a chat window.

    Body: { username (reader), peerUsername }
    Response: { markedRead: <count> }
    """
    data          = request.get_json() or {}
    username      = _authed_username() or data.get('username', '').strip()
    peer_username = _sanitize(data.get('peerUsername', '')).strip()

    if not username or not peer_username:
        return jsonify({'error': 'username and peerUsername are required'}), 400

    chat_id = _get_chat_id(username, peer_username)
    result  = _db.pc_messages.update_many(
        {'chatId': chat_id, 'toUsername': username, 'read': False},
        {'$set': {'read': True, 'readAt': datetime.utcnow()}},
    )
    return jsonify({'markedRead': result.modified_count}), 200


# ── DELETE /api/peer/messages/<message_id> ────────────────────────────────────
@peer_bp.route('/api/peer/messages/<message_id>', methods=['DELETE'])
@require_auth
def delete_message(message_id):
    """
    Soft-delete a message. The document remains in MongoDB but its text is
    cleared so neither party can read the original content.
    Only the message sender can delete their own messages.

    Body: { username }
    Response: { deleted: true, messageId }
    """
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    if not username:
        return jsonify({'error': 'username is required'}), 400

    try:
        oid = ObjectId(message_id)
    except Exception:
        return jsonify({'error': 'Invalid message id'}), 400

    msg = _db.pc_messages.find_one({'_id': oid})
    if not msg:
        return jsonify({'error': 'Message not found'}), 404
    if msg.get('fromUsername') != username:
        return jsonify({'error': 'Forbidden — you can only delete your own messages'}), 403
    if msg.get('deleted'):
        return jsonify({'error': 'Message already deleted'}), 400

    _db.pc_messages.update_one(
        {'_id': oid},
        {'$set': {
            'deleted':   True,
            'deletedAt': datetime.utcnow(),
            'text':      '',
            'affirmationId': None,
        }},
    )
    return jsonify({'deleted': True, 'messageId': message_id}), 200


# ── GET /api/peer/messages/unread/<username> ──────────────────────────────────
@peer_bp.route('/api/peer/messages/unread/<username>', methods=['GET'])
@require_auth
def get_unread_counts(username):
    """
    Return per-conversation unread message counts for the given user.

    Response:
    {
      total: int,
      byPeer: { <peer_username>: int, ... }
    }
    """
    caller = _authed_username()
    if AUTH_ENABLED and caller != username:
        return jsonify({'error': 'Forbidden'}), 403

    pipeline = [
        {'$match': {
            'toUsername': username,
            'read':       False,
            'deleted':    {'$ne': True},
        }},
        {'$group': {
            '_id':   '$fromUsername',
            'count': {'$sum': 1},
        }},
    ]

    by_peer = {}
    total   = 0
    for row in _db.pc_messages.aggregate(pipeline):
        by_peer[row['_id']] = row['count']
        total += row['count']

    return jsonify({'total': total, 'byPeer': by_peer}), 200


# ── GET /api/peer/messages/conversations/<username> ────────────────────────────
@peer_bp.route('/api/peer/messages/conversations/<username>', methods=['GET'])
@require_auth
def get_conversations(username):
    """
    Return a summary of all active conversations for the given user —
    ordered by most recent message, with last message preview and unread count.
    This is the data source for the friend list panel in PeerConnect.

    Response:
    {
      conversations: [
        { peerUsername, displayName, avatar, status, mood,
          lastMessage, unreadCount }, ...
      ]
    }
    """
    caller = _authed_username()
    if AUTH_ENABLED and caller != username:
        return jsonify({'error': 'Forbidden'}), 403

    friends_list = _get_friends_list(username)
    if not friends_list:
        return jsonify({'conversations': []}), 200

    # For each friend, find the most recent message and unread count
    chat_ids    = [_get_chat_id(username, f) for f in friends_list]

    # Last message per chat
    last_msgs_pipeline = [
        {'$match': {'chatId': {'$in': chat_ids}, 'deleted': {'$ne': True}}},
        {'$sort':  {'ts': -1}},
        {'$group': {'_id': '$chatId', 'lastMsg': {'$first': '$$ROOT'}}},
    ]
    last_msgs_map = {}
    for row in _db.pc_messages.aggregate(last_msgs_pipeline):
        last_msgs_map[row['_id']] = _message_to_dict(row['lastMsg'])

    # Unread count per peer (messages sent TO username, not yet read)
    unread_pipeline = [
        {'$match': {
            'toUsername': username,
            'read':       False,
            'deleted':    {'$ne': True},
            'chatId':     {'$in': chat_ids},
        }},
        {'$group': {'_id': '$chatId', 'count': {'$sum': 1}}},
    ]
    unread_map = {row['_id']: row['count'] for row in _db.pc_messages.aggregate(unread_pipeline)}

    # Profiles and statuses bulk fetch
    profiles = {d['username']: d for d in _db.pc_profiles.find({'username': {'$in': friends_list}})}
    statuses = {d['username']: d for d in _db.pc_status.find({'username':  {'$in': friends_list}})}

    conversations = []
    for friend_uname in friends_list:
        cid  = _get_chat_id(username, friend_uname)
        prof = profiles.get(friend_uname, {})
        stat = statuses.get(friend_uname, {})

        conversations.append({
            'peerUsername':  friend_uname,
            'displayName':   prof.get('displayName', friend_uname),
            'avatar':        prof.get('avatar', '🌿'),
            'bio':           prof.get('bio', ''),
            'status':        stat.get('status', prof.get('status', 'offline')),
            'mood':          stat.get('mood',   prof.get('mood', 'calm')),
            'lastSeen':      _ts_ms(stat.get('lastSeen')),
            'lastMessage':   last_msgs_map.get(cid),
            'unreadCount':   unread_map.get(cid, 0),
        })

    # Sort: conversations with unread messages first, then by lastMessage ts
    conversations.sort(
        key=lambda c: (
            -(c['unreadCount'] > 0),
            -(c['lastMessage']['ts'] if c.get('lastMessage') else 0),
        )
    )

    return jsonify({'conversations': conversations}), 200


# ============================================================================
# WELLBEING & SAFETY
# ============================================================================

# ── POST /api/peer/crisis-flag ────────────────────────────────────────────────
@peer_bp.route('/api/peer/crisis-flag', methods=['POST'])
@require_auth
def flag_crisis_message():
    """
    Allows a user to manually flag a message they are concerned about
    as a potential crisis. Creates an admin-reviewable record.

    Body: { username (flagger), messageId, note? }
    Response: { flagged: true }
    """
    data       = request.get_json() or {}
    username   = _authed_username() or data.get('username', '').strip()
    message_id = data.get('messageId', '').strip()
    note       = _sanitize(data.get('note', ''))[:500]

    if not username or not message_id:
        return jsonify({'error': 'username and messageId are required'}), 400

    try:
        oid = ObjectId(message_id)
    except Exception:
        return jsonify({'error': 'Invalid messageId'}), 400

    msg = _db.pc_messages.find_one({'_id': oid})
    if not msg:
        return jsonify({'error': 'Message not found'}), 404

    # Verify the flagger is a participant in the conversation
    if username not in (msg.get('fromUsername'), msg.get('toUsername')):
        return jsonify({'error': 'Forbidden — you are not in this conversation'}), 403

    _db.pc_crisis_flags.insert_one({
        'messageId':   message_id,
        'flaggedBy':   username,
        'chatId':      msg.get('chatId'),
        'messageText': msg.get('text', '')[:500],
        'note':        note,
        'flaggedAt':   datetime.utcnow(),
        'status':      'pending',
    })
    # Mark the message itself
    _db.pc_messages.update_one({'_id': oid}, {'$set': {'crisisFlagged': True}})

    return jsonify({'flagged': True}), 200


# ── GET /api/peer/crisis-flags — admin ────────────────────────────────────────
@peer_bp.route('/api/peer/crisis-flags', methods=['GET'])
def get_crisis_flags():
    """
    Return pending crisis flags for admin review.
    Requires X-Admin-Secret header.

    Response: { flags: [FlagObject, ...] }
    """
    if not _check_admin():
        return jsonify({'error': 'Forbidden'}), 403

    try:
        limit = min(int(request.args.get('limit', 50)), 200)
    except (ValueError, TypeError):
        limit = 50

    status = request.args.get('status', 'pending')
    cursor = (
        _db.pc_crisis_flags
        .find({'status': status})
        .sort('flaggedAt', -1)
        .limit(limit)
    )

    flags = []
    for doc in cursor:
        doc['id'] = str(doc.pop('_id'))
        doc['flaggedAt'] = _ts_ms(doc.get('flaggedAt'))
        flags.append(doc)

    return jsonify({'flags': flags, 'total': len(flags)}), 200


# ── PATCH /api/peer/crisis-flags/<flag_id> — admin resolve ───────────────────
@peer_bp.route('/api/peer/crisis-flags/<flag_id>', methods=['PATCH'])
def resolve_crisis_flag(flag_id):
    """
    Mark a crisis flag as resolved or dismissed.
    Requires X-Admin-Secret header.

    Body: { status: 'resolved' | 'dismissed' }
    """
    if not _check_admin():
        return jsonify({'error': 'Forbidden'}), 403

    data   = request.get_json() or {}
    status = data.get('status', 'resolved')
    if status not in ('resolved', 'dismissed'):
        return jsonify({'error': 'status must be resolved or dismissed'}), 400

    try:
        oid = ObjectId(flag_id)
    except Exception:
        return jsonify({'error': 'Invalid flag id'}), 400

    result = _db.pc_crisis_flags.update_one(
        {'_id': oid},
        {'$set': {'status': status, 'resolvedAt': datetime.utcnow()}},
    )
    if result.matched_count == 0:
        return jsonify({'error': 'Flag not found'}), 404

    return jsonify({'updated': True, 'status': status}), 200


# ============================================================================
# ADMIN
# ============================================================================

# ── GET /api/peer/admin/stats ─────────────────────────────────────────────────
@peer_bp.route('/api/peer/admin/stats', methods=['GET'])
def get_admin_stats():
    """
    Basic platform statistics for the peer module.
    Requires X-Admin-Secret header.

    Response:
    {
      totalProfiles, discoverableProfiles, totalFriendships,
      pendingRequests, totalMessages, unreadMessages,
      onlineNow, hardDayNow, crisisFlagsPending
    }
    """
    if not _check_admin():
        return jsonify({'error': 'Forbidden'}), 403

    try:
        cutoff_online = datetime.utcnow() - timedelta(minutes=5)
        stats = {
            'totalProfiles':       _db.pc_profiles.count_documents({}),
            'discoverableProfiles': _db.pc_profiles.count_documents({'isDiscoverable': True}),
            'totalFriendships':    _db.pc_friends.count_documents({}),
            'pendingRequests':     _db.pc_friend_requests.count_documents({'status': 'pending'}),
            'totalMessages':       _db.pc_messages.count_documents({'deleted': {'$ne': True}}),
            'unreadMessages':      _db.pc_messages.count_documents({'read': False, 'deleted': {'$ne': True}}),
            'onlineNow':           _db.pc_status.count_documents({
                'status':    {'$in': ['available', 'hard-day']},
                'updatedAt': {'$gte': cutoff_online},
            }),
            'hardDayNow': _db.pc_status.count_documents({
                'status':    'hard-day',
                'updatedAt': {'$gte': cutoff_online},
            }),
            'crisisFlagsPending': _db.pc_crisis_flags.count_documents({'status': 'pending'}),
        }
        return jsonify(stats), 200
    except Exception as exc:
        return jsonify({'error': str(exc)}), 500


# ── POST /api/peer/admin/purge-chat ──────────────────────────────────────────
@peer_bp.route('/api/peer/admin/purge-chat', methods=['POST'])
def admin_purge_chat():
    """
    Hard-delete all messages in a conversation (for moderation/legal purposes).
    Requires X-Admin-Secret header.

    Body: { user_a, user_b }
    Response: { purged: <count> }
    """
    if not _check_admin():
        return jsonify({'error': 'Forbidden'}), 403

    data   = request.get_json() or {}
    user_a = data.get('user_a', '').strip()
    user_b = data.get('user_b', '').strip()

    if not user_a or not user_b:
        return jsonify({'error': 'user_a and user_b are required'}), 400

    chat_id = _get_chat_id(user_a, user_b)
    result  = _db.pc_messages.delete_many({'chatId': chat_id})
    print(f'[peer] Admin purged {result.deleted_count} messages from chat {chat_id}')
    return jsonify({'purged': result.deleted_count, 'chatId': chat_id}), 200