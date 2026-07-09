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
import io
import uuid

# Load .env file automatically so os.getenv() always sees the credentials,
# regardless of whether main.py calls load_dotenv() before importing this module.
try:
    from dotenv import load_dotenv as _load_dotenv
    _load_dotenv(override=False)   # override=False — system env vars take priority
except ImportError:
    pass   # python-dotenv not installed; env vars must be set in the system environment

try:
    import cloudinary
    import cloudinary.uploader
    _CLOUDINARY_AVAILABLE = True
except ImportError:
    _CLOUDINARY_AVAILABLE = False
    print('[community] ⚠️  cloudinary package not installed — run: pip install cloudinary')

# ── Blueprint ─────────────────────────────────────────────────────────────────
community_bp = Blueprint('community', __name__)

_db = None

def init_community(db):
    """Call from main.py after creating the PyMongo db object."""
    global _db
    _db = db

# ── Config ────────────────────────────────────────────────────────────────────
OLLAMA_API_URL = 'http://localhost:11434/api/generate'
OLLAMA_MODEL   = os.getenv('OLLAMA_MODEL', 'llama3.2')

JWT_SECRET     = os.getenv('JWT_SECRET_KEY', 'change-me-in-production')
# Set COMMUNITY_AUTH_ENABLED=true in .env when your login system issues JWTs.
# Defaults to false so the module keeps working without touching main.py auth.
AUTH_ENABLED   = os.getenv('COMMUNITY_AUTH_ENABLED', 'false').lower() == 'true'

# Admin routes (unban, reports) require this header: X-Admin-Secret
ADMIN_SECRET   = os.getenv('COMMUNITY_ADMIN_SECRET', 'admin-secret-change-me')

MAX_POST_LEN    = 1500
MAX_COMMENT_LEN = 500
VALID_TAGS      = {'anxiety', 'depression', 'grief', 'relationships', 'work', 'wins', 'general'}
VALID_REACTIONS = {'hug', 'proud', 'relate', 'inspired', 'peace'}
VALID_GROUP_CATEGORIES = {
    'anxiety', 'depression', 'grief', 'relationships', 'lgbtq',
    'parenting', 'work', 'trauma', 'addiction', 'wins', 'general',
}

# ── Session slot definitions ──────────────────────────────────────────────────
# Times MUST be 24-hour HH:MM strings — the frontend parses them with split(':')
# Weekday slots (Monday–Friday): 2 per day
WEEKDAY_SLOTS = [
    {'index': 0, 'label': 'Morning Session',  'start': '10:00', 'end': '11:00'},
    {'index': 1, 'label': 'Evening Session',  'start': '18:00', 'end': '19:00'},
]
# Weekend slots (Saturday–Sunday): 4 per day
WEEKEND_SLOTS = [
    {'index': 0, 'label': 'Morning Session',    'start': '09:00', 'end': '10:00'},
    {'index': 1, 'label': 'Afternoon Session',  'start': '12:00', 'end': '13:00'},
    {'index': 2, 'label': 'Late Aftn Session',  'start': '15:00', 'end': '16:00'},
    {'index': 3, 'label': 'Evening Session',    'start': '19:00', 'end': '20:00'},
]
MAX_SPEAKERS_PER_SESSION = 5    # max bookable speakers per slot
MAX_SESSION_MSG_LEN      = 1500 # speaker share message character limit
MAX_SUPPORT_MSG_LEN      = 500  # listener response character limit

# ── Cloudinary config ─────────────────────────────────────────────────────────
# Values are read from your .env file — never hard-code credentials here.
CLOUDINARY_CLOUD_NAME = os.getenv('CLOUDINARY_CLOUD_NAME', '')
CLOUDINARY_API_KEY    = os.getenv('CLOUDINARY_API_KEY',    '')
CLOUDINARY_API_SECRET = os.getenv('CLOUDINARY_API_SECRET', '')

# Max upload size accepted by this endpoint (bytes). Change freely.
# Default: 5 MB.  Example: 10 * 1024 * 1024 = 10 MB
MAX_IMAGE_BYTES = int(os.getenv('COMMUNITY_MAX_IMAGE_BYTES', str(5 * 1024 * 1024)))

ALLOWED_MIME_TYPES = {'image/jpeg', 'image/png', 'image/gif', 'image/webp'}

# Cloudinary is configured lazily inside _upload_to_cloudinary() on each call,
# so credentials picked up from .env always take effect after a server restart.
if _CLOUDINARY_AVAILABLE and os.getenv('CLOUDINARY_CLOUD_NAME',''):
    print('[community] ✅ Cloudinary env vars detected — will configure on first upload.')
else:
    print('[community] ℹ️  Cloudinary env vars not set yet — image upload disabled until configured.')

# ── In-memory rate limiter ────────────────────────────────────────────────────
_rate_store = defaultdict(list)   # key -> [timestamp, ...]
# ⚠️  PRODUCTION NOTE: _rate_store is per-process. With multiple Gunicorn
# workers the effective rate limit is (max_calls × worker_count). Replace
# with a Redis-backed limiter before deploying with more than 1 worker:
#   pip install flask-limiter redis
#   from flask_limiter import Limiter
#   from flask_limiter.util import get_remote_address
#   limiter = Limiter(app, key_func=get_remote_address,
#                    storage_uri="redis://localhost:6379")

def _check_rate_limit(key, max_calls=5, window=60):
    """Return True if the call is allowed, False if rate-limited."""
    now = time.time()
    calls = [t for t in _rate_store[key] if now - t < window]
    if len(calls) >= max_calls:
        return False
    calls.append(now)
    _rate_store[key] = calls
    return True

# ── Auth helpers ──────────────────────────────────────────────────────────────
def _get_token_username():
    """Decode JWT from Authorization: Bearer <token> and return username, or None."""
    auth = request.headers.get('Authorization', '')
    if not auth.startswith('Bearer '):
        return None
    token = auth[7:]
    try:
        import jwt as _jwt          # PyJWT — already a common Flask dep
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


def _authed_username():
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

# ── Input sanitisation ────────────────────────────────────────────────────────
def _sanitize(text):
    """Strip HTML tags and decode HTML entities (prevents XSS)."""
    if not isinstance(text, str):
        return ''
    text = _html.unescape(text)
    text = _re.sub(r'<[^>]+>', '', text)
    return text.strip()

# ── Serialisation helper ──────────────────────────────────────────────────────
def _post_to_dict(post):
    """Convert a MongoDB post document to a JSON-safe dict."""
    post['id'] = str(post.pop('_id'))
    # Frontend reads 'username' — backend stores 'authorId'. Add alias.
    post['username'] = post.get('authorId', '')
    if isinstance(post.get('timestamp'), datetime):
        post['timestamp'] = int(post['timestamp'].timestamp() * 1000)
    if isinstance(post.get('editedAt'), datetime):
        post['editedAt'] = int(post['editedAt'].timestamp() * 1000)
    for c in post.get('comments', []):
        if isinstance(c.get('timestamp'), datetime):
            c['timestamp'] = int(c['timestamp'].timestamp() * 1000)
        # Frontend reads 'c.username' — backend stores 'authorId'. Add alias.
        c['username'] = c.get('authorId', '')
    # Ensure reactions map exists (backward compat for old posts)
    if 'reactions' not in post:
        post['reactions'] = {}


    return post
# ── Ban helpers ───────────────────────────────────────────────────────────────
def _is_banned(username):
    """Check ban status; auto-expires temporary bans."""
    doc = _db.community_banned.find_one({'username': username})
    if not doc:
        return False
    expires = doc.get('expiresAt')
    if expires and datetime.utcnow() > expires:
        _db.community_banned.delete_one({'username': username})
        return False
    return True


def _ban_user(username, reason, severity):
    """
    Apply a ban.
    - high severity  → permanent
    - medium severity → 7-day temp ban
    - low severity   → no ban (handled by caller as warning only)
    """
    if severity == 'low':
        return   # warnings don't ban
    expires = None if severity == 'high' else datetime.utcnow() + timedelta(days=7)
    _db.community_banned.update_one(
        {'username': username},
        {'$set': {
            'username':  username,
            'bannedAt':  datetime.utcnow(),
            'reason':    reason,
            'severity':  severity,
            'permanent': severity == 'high',
            'expiresAt': expires,
        }},
        upsert=True,
    )

# ── Ollama moderation ─────────────────────────────────────────────────────────
def _moderate_with_ollama(text):
    """
    Run content through the local Ollama model.
    Fail-open: if Ollama is unreachable the content is allowed through.
    Returns { isSafe, severity, reason, category, isCrisis }
    """
    prompt = f"""You are a content moderation AI for a mental health peer-support community.
Analyze the following user-submitted message and classify it.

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

Classification rules:
- isSafe = false ONLY for: hate speech, harassment, cult recruitment, self-harm instructions,
  explicit sexual content, spam, or content that could exploit vulnerable users.
- isSafe = true for: depression, anxiety, sadness, venting, dark feelings — these must be allowed.
- isCrisis = true if the user expresses active suicidal ideation or immediate self-harm intent.
  A crisis post should NOT be blocked (isSafe stays true); it is only flagged to show a helpline banner.
- severity "high"   → permanent ban (hate speech, harassment, exploitation).
- severity "medium" → 7-day temp ban.
- severity "low"    → warning only, no ban.

JSON response:"""

    try:
        response = _requests.post(
            OLLAMA_API_URL,
            json={
                'model':  OLLAMA_MODEL,
                'prompt': prompt,
                'stream': False,
                'options': {'temperature': 0.0, 'num_predict': 150},
            },
            timeout=15,
        )

        if response.status_code != 200:
            print(f'[community] Ollama HTTP {response.status_code} — failing open')
            return _safe_default()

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
        print('[community] Ollama not reachable — failing open')
        return _safe_default()
    except _requests.exceptions.Timeout:
        print('[community] Ollama timed out — failing open')
        return _safe_default()
    except (_json.JSONDecodeError, KeyError, ValueError) as e:
        print(f'[community] Parse error: {e}')
        return _safe_default()
    except Exception as e:
        print(f'[community] Unexpected error: {e}')
        return _safe_default()


def _safe_default():
    return {'isSafe': True, 'severity': 'low', 'reason': '', 'category': '', 'isCrisis': False}


# ── Session Report Generation (Ollama-powered) ──────────────────────────────
def _generate_session_report(session_doc):
    """
    Generate a structured therapy session report using Ollama.
    Called automatically when a session ends (pass-mic last speaker or manual end).
    Stores the report directly in the session document.
    Fail-safe: if Ollama is unreachable, generates a basic summary from raw data.

    Returns the report dict (also saved to DB).
    """
    session_id = session_doc.get('_id')
    speakers   = session_doc.get('speakers', [])
    messages   = session_doc.get('messages', [])
    reactions  = session_doc.get('reactions', {})
    group_id   = session_doc.get('groupId', '')
    date_str   = session_doc.get('dateStr', '')
    start_time = session_doc.get('startTime', '')
    end_time   = session_doc.get('endTime', '')

    # ── Build transcript for Ollama ──────────────────────────────────────────
    transcript_lines = []
    for msg in messages:
        speaker_name = msg.get('displayName') or msg.get('username', 'Unknown')
        content      = msg.get('content', '')
        transcript_lines.append(f"[Speaker: {speaker_name}]\n{content}")

        # Include listener responses/suggestions
        for resp in msg.get('responses', []):
            resp_name    = resp.get('displayName') or resp.get('username', 'Unknown')
            resp_content = resp.get('content', '')
            transcript_lines.append(f"  [Response from {resp_name}]: {resp_content}")

    transcript = '\n\n'.join(transcript_lines) if transcript_lines else '(No messages were shared during this session)'

    # ── Build reaction summary ───────────────────────────────────────────────
    reaction_summary = ', '.join(
        f"{k}: {v}" for k, v in reactions.items() if v
    ) or 'No reactions recorded'

    speaker_names = [sp.get('displayName') or sp.get('username', 'Unknown') for sp in speakers]

    # Calculate actual duration if available
    actual_end = session_doc.get('actualEndTime') or end_time
    ended_at   = session_doc.get('endedAt')
    created_at = session_doc.get('createdAt')
    if ended_at and created_at and isinstance(ended_at, datetime) and isinstance(created_at, datetime):
        duration_mins = int((ended_at - created_at).total_seconds() / 60)
        duration_str  = f'{duration_mins} minutes' if duration_mins > 0 else 'Unknown'
    else:
        duration_str = 'Unknown'

    time_display = f'{start_time} – {actual_end}' if actual_end else f'{start_time} (open-ended)'

    # ── Ollama prompt ────────────────────────────────────────────────────────
    prompt = f"""You are a compassionate clinical session report writer for a peer-support therapy group.
Generate a structured session report from the following therapy session transcript.

SESSION DETAILS:
- Date: {date_str}
- Time: {time_display}
- Duration: {duration_str}
- Speakers: {', '.join(speaker_names) if speaker_names else 'None'}
- Total participants: {len(speakers)}
- Audience reactions: {reaction_summary}

SESSION TRANSCRIPT:
{transcript}

Generate a JSON report with EXACTLY these keys. Write thoughtfully and empathetically.
Do NOT include any identifying usernames — use "Speaker 1", "Speaker 2", etc.
Respond ONLY with valid JSON, no markdown, no explanation, no extra text.

{{
  "title": "A short, evocative title for this session (5–10 words)",
  "summary": "A 2–3 sentence overview of what was discussed and the emotional tone of the session",
  "minutesOfMeeting": [
    "First key moment or topic discussed (1–2 sentences each)",
    "Second key moment...",
    "Third key moment..."
  ],
  "coreObjectives": [
    "What the speakers seemed to be working through or seeking (1 sentence each)",
    "Another objective..."
  ],
  "topicsAndThemes": [
    "Theme 1: brief description",
    "Theme 2: brief description",
    "Theme 3: brief description"
  ],
  "emotionalTone": "Overall emotional quality of the session (e.g. 'Vulnerable and supportive', 'Heavy but hopeful')",
  "communityEngagement": "How the audience/listeners participated — reactions, suggestions, shared experiences",
  "keyInsights": [
    "A meaningful takeaway or insight that emerged",
    "Another insight..."
  ],
  "recommendations": [
    "A gentle suggestion for future sessions or follow-up (1 sentence each)"
  ]
}}

JSON response:"""

    report = None

    try:
        response = _requests.post(
            OLLAMA_API_URL,
            json={
                'model':   OLLAMA_MODEL,
                'prompt':  prompt,
                'stream':  False,
                'options': {'temperature': 0.3, 'num_predict': 2000},
            },
            timeout=60,  # reports are longer — give Ollama more time
        )

        if response.status_code == 200:
            raw = response.json().get('response', '').strip()
            raw = raw.replace('```json', '').replace('```', '').strip()
            start, end = raw.find('{'), raw.rfind('}')
            if start != -1 and end != -1:
                raw = raw[start:end + 1]
            report = _json.loads(raw)
            print(f'[community] ✅ Ollama session report generated for session {session_id}')
        else:
            print(f'[community] Ollama HTTP {response.status_code} for report — using fallback')

    except _requests.exceptions.ConnectionError:
        print('[community] Ollama not reachable for report — using fallback')
    except _requests.exceptions.Timeout:
        print('[community] Ollama timed out for report — using fallback')
    except (_json.JSONDecodeError, KeyError, ValueError) as e:
        print(f'[community] Report parse error: {e} — using fallback')
    except Exception as e:
        print(f'[community] Unexpected report error: {e} — using fallback')

    # ── Fallback: basic report from raw data ─────────────────────────────────
    if not report:
        report = {
            'title':               f'Session Report — {date_str}',
            'summary':             f'A support session held on {date_str} starting at {start_time} '
                                   f'({duration_str}) with {len(speakers)} speaker(s). '
                                   f'{len(messages)} message(s) were shared during the session.',
            'minutesOfMeeting':    [msg.get('content', '')[:120] + '…' for msg in messages[:6]] or ['No messages recorded'],
            'coreObjectives':      ['Peer support and shared experience'],
            'topicsAndThemes':     ['Themes could not be automatically extracted — Ollama was unavailable'],
            'emotionalTone':       'Not analysed',
            'communityEngagement': f'Reactions: {reaction_summary}',
            'keyInsights':         ['Report was generated without AI analysis — review the session transcript for details'],
            'recommendations':     ['Consider reviewing the full session transcript for deeper insights'],
        }

    # ── Attach metadata and save ─────────────────────────────────────────────
    report['generatedAt']    = datetime.utcnow()
    report['speakerCount']   = len(speakers)
    report['messageCount']   = len(messages)
    report['totalReactions'] = sum(reactions.values()) if reactions else 0
    report['speakerNames']   = speaker_names
    report['duration']       = duration_str
    report['isAIGenerated']  = report.get('title', '') != f'Session Report — {date_str}'

    # Save report into the session document
    _db.community_sessions.update_one(
        {'_id': session_id},
        {'$set': {'report': report, 'reportGeneratedAt': datetime.utcnow()}}
    )

    return report


# ── Admin check helper ────────────────────────────────────────────────────────
def _check_admin():
    return request.headers.get('X-Admin-Secret', '') == ADMIN_SECRET

# ── Cloudinary upload helper ──────────────────────────────────────────────────
def _upload_to_cloudinary(file_stream, original_filename='upload'):
    """
    Upload a file stream to Cloudinary under the 'healthsphere/community'
    folder. Returns the secure HTTPS URL on success, None on failure.

    Credentials are re-read from the environment on every call (lazy config)
    so that adding .env vars and restarting the server always takes effect
    without needing to restart Python entirely.

    Images are auto-transformed to:
      - max 1200 px wide (preserving aspect ratio)
      - quality auto (Cloudinary picks best compression)
      - stripped of EXIF metadata (privacy)
    """
    if not _CLOUDINARY_AVAILABLE:
        print('[community] Cloudinary package not installed — run: pip install cloudinary')
        return None

    # Re-read credentials fresh on every call (lazy config).
    # This ensures .env changes take effect after a server restart.
    cloud_name = os.getenv('CLOUDINARY_CLOUD_NAME', '').strip()
    api_key    = os.getenv('CLOUDINARY_API_KEY',    '').strip()
    api_secret = os.getenv('CLOUDINARY_API_SECRET', '').strip()

    if not cloud_name or not api_key or not api_secret:
        print(
            '[community] Cloudinary env vars missing.\n'
            '  Add to your .env file:\n'
            '    CLOUDINARY_CLOUD_NAME=<your cloud name>\n'
            '    CLOUDINARY_API_KEY=<your api key>\n'
            '    CLOUDINARY_API_SECRET=<your api secret>\n'
            '  Then restart the Flask server.'
        )
        return None

    try:
        # Reconfigure every call — safe and negligible overhead
        cloudinary.config(
            cloud_name = cloud_name,
            api_key    = api_key,
            api_secret = api_secret,
            secure     = True,
        )
        result = cloudinary.uploader.upload(
            file_stream,
            folder          = 'healthsphere/community',
            resource_type   = 'image',
            overwrite       = False,
            invalidate      = True,
            transformation  = [
                {'width': 1200, 'crop': 'limit'},
                {'quality': 'auto'},
                {'flags': 'strip_profile'},
            ],
        )
        return result.get('secure_url')
    except Exception as e:
        print(f'[community] Cloudinary upload error: {e}')
        return None


# ── MongoDB indexes ───────────────────────────────────────────────────────────
def create_community_indexes():
    if _db is None:
        return
    # Each index gets its own try-except so one failure never prevents the rest.
    # Previously a single try block meant any failure (e.g. duplicate-key error
    # when recreating a unique index on a dirty collection) would silently skip
    # ALL subsequent indexes, including the critical session slot index.
    def _idx(collection, keys, **kwargs):
        try:
            collection.create_index(keys, **kwargs)
        except Exception as e:
            print(f'⚠️  Index {keys} on {collection.name}: {e}')

    _idx(_db.community_posts,          [('timestamp', -1)])
    _idx(_db.community_posts,          [('authorName', 1)])
    _idx(_db.community_posts,          [('tags', 1)])
    _idx(_db.community_posts,          [('groupId', 1)])
    _idx(_db.community_friends,        [('username', 1)], unique=True)
    _idx(_db.community_blocked,        [('username', 1)], unique=True)
    _idx(_db.community_banned,         [('username', 1)], unique=True)
    _idx(_db.community_reports,        [('postId', 1)])
    _idx(_db.community_reports,        [('reportedAt', -1)])
    _idx(_db.community_groups,         [('slug', 1)], unique=True)
    _idx(_db.community_groups,         [('focusArea', 1)])
    _idx(_db.community_groups,         [('isActive', 1)])
    _idx(_db.community_groups,         [('category', 1)])
    _idx(_db.community_groups,         [('isPrivate', 1)])
    _idx(_db.community_group_members,  [('username', 1)])
    _idx(_db.community_group_members,  [('groupId', 1)])
    _idx(_db.community_group_members,  [('groupId', 1), ('joinedAt', 1)])
    _idx(_db.community_group_members,  [('username', 1), ('groupId', 1)], unique=True)
    _idx(_db.community_group_members,  [('groupId', 1), ('isModerator', 1)])
    _idx(_db.community_sessions,       [('groupId', 1), ('date', 1)])
    _idx(_db.community_sessions,       [('groupId', 1), ('status', 1)])
    _idx(_db.community_sessions,       [('groupId', 1), ('dateStr', 1), ('slotIndex', 1)], unique=True, sparse=True)
    print('✅ Community indexes created (including groups)!')


# ============================================================================
# ROUTES
# ============================================================================



# ── GET /api/community/cloudinary-status — debug ─────────────────────────────
@community_bp.route('/api/community/cloudinary-status', methods=['GET'])
def cloudinary_status():
    """
    Safe diagnostic endpoint — confirms whether Cloudinary is ready.
    Never exposes actual credential values, only whether each var is set.
    """
    cloud_name = os.getenv('CLOUDINARY_CLOUD_NAME', '').strip()
    api_key    = os.getenv('CLOUDINARY_API_KEY',    '').strip()
    api_secret = os.getenv('CLOUDINARY_API_SECRET', '').strip()

    status = {
        'package_installed':       _CLOUDINARY_AVAILABLE,
        'CLOUDINARY_CLOUD_NAME':   bool(cloud_name),
        'CLOUDINARY_API_KEY':      bool(api_key),
        'CLOUDINARY_API_SECRET':   bool(api_secret),
        'all_vars_set':            bool(cloud_name and api_key and api_secret),
        'ready':                   _CLOUDINARY_AVAILABLE and bool(cloud_name and api_key and api_secret),
        'max_image_bytes':         MAX_IMAGE_BYTES,
        'allowed_mime_types':      list(ALLOWED_MIME_TYPES),
    }
    http_code = 200 if status['ready'] else 503
    return jsonify(status), http_code

# ── GET /api/community/trending ───────────────────────────────────────────────
@community_bp.route('/api/community/trending', methods=['GET'])
def get_trending():
    """
    Return the top 5 tags ranked by post count in the last 24 hours.
    No auth required — safe to call publicly.
    Response: { trending: [{ tag, count, emoji }, ...] }
    """
    _TAG_EMOJIS = {
        'anxiety':       '🌊',
        'depression':    '🌧️',
        'grief':         '🕊️',
        'relationships': '💛',
        'work':          '💼',
        'wins':          '🌟',
        'general':       '💬',
    }
    try:
        since = datetime.utcnow() - timedelta(hours=24)
        pipeline = [
            # Only posts from the last 24 h that have at least one tag
            {'$match': {
                'timestamp': {'$gte': since},
                'tags':      {'$exists': True, '$not': {'$size': 0}},
            }},
            # Expand the tags array — one doc per tag value
            {'$unwind': '$tags'},
            # Count posts per tag
            {'$group': {'_id': '$tags', 'count': {'$sum': 1}}},
            # Highest first
            {'$sort': {'count': -1}},
            # Top 5
            {'$limit': 5},
        ]
        results  = list(_db.community_posts.aggregate(pipeline))
        trending = [
            {
                'tag':   r['_id'],
                'count': r['count'],
                'emoji': _TAG_EMOJIS.get(r['_id'], '💬'),
            }
            for r in results
        ]
        return jsonify({'trending': trending}), 200

    except Exception as e:
        print(f'[community] /trending error: {e}')
        return jsonify({'error': str(e)}), 500


# ── GET /api/community/posts ─────────────────────────────────────────────────
@community_bp.route('/api/community/posts', methods=['GET'])
@require_auth
def get_posts():
    username = _authed_username() or request.args.get('username', '')
    try:
        page  = max(1, int(request.args.get('page', 1)))
        limit = min(max(1, int(request.args.get('limit', 20))), 50)
    except (ValueError, TypeError):
        page, limit = 1, 20

    tag = request.args.get('tag', '').strip().lower()

    blocked_doc   = _db.community_blocked.find_one({'username': username}) or {}
    blocked_names = blocked_doc.get('blocked', [])

    friends_doc  = _db.community_friends.find_one({'username': username}) or {}
    friends_list = friends_doc.get('friends', [])

    query = {}
    if blocked_names:
        query['authorName'] = {'$nin': blocked_names}
    if tag and tag != 'all':
        query['tags'] = tag

    skip = (page - 1) * limit
    posts_cursor = (
        _db.community_posts.find(query)
        .sort('timestamp', -1)
        .skip(skip)
        .limit(limit + 1)   # fetch one extra to determine hasMore
    )
    posts    = [_post_to_dict(p) for p in posts_cursor]
    has_more = len(posts) > limit
    if has_more:
        posts = posts[:limit]

    return jsonify({
        'posts':   posts,
        'friends': friends_list,
        'blocked': blocked_names,
        'hasMore': has_more,
        'page':    page,
    }), 200


# ── POST /api/community/posts ────────────────────────────────────────────────
@community_bp.route('/api/community/posts', methods=['POST'])
@require_auth
def create_post():
    data        = request.get_json() or {}
    username    = _authed_username() or data.get('username', '').strip()
    content     = _sanitize(data.get('content', ''))
    author_name = _sanitize(data.get('authorName', 'Anonymous Soul'))
    image_url   = data.get('imageUrl') or None    # Cloudinary URL set by /upload
    raw_tags    = data.get('tags', [])
    tags        = [t for t in raw_tags if isinstance(t, str) and t in VALID_TAGS][:3]

    if not content:
        return jsonify({'error': 'Content is required'}), 400
    if len(content) > MAX_POST_LEN:
        return jsonify({'error': f'Post exceeds {MAX_POST_LEN} character limit'}), 400

    # Rate limit: 5 posts/min per user
    if not _check_rate_limit(f'post:{username}', max_calls=5, window=60):
        return jsonify({'error': 'RATE_LIMITED', 'message': 'Too many posts — please wait a moment.'}), 429

    if _is_banned(username):
        return jsonify({'error': 'BANNED', 'message': 'Your account is restricted.'}), 403

    mod = _moderate_with_ollama(content)
    if not mod['isSafe']:
        _ban_user(username, mod['reason'], mod['severity'])
        return jsonify({
            'error':    'MODERATED',
            'severity': mod['severity'],
            'reason':   mod['reason'],
            'category': mod['category'],
        }), 422

    post = {
        'authorId':           username,
        'authorName':         author_name,
        'content':            content,
        'imageUrl':           image_url,            # Cloudinary HTTPS URL or None
        'imageReviewPending': bool(image_url),       # flag for human moderation
        'timestamp':          datetime.utcnow(),
        'hugs':               0,
        'huggedBy':           [],
        'reactions':          {},
        'comments':           [],
        'isCrisis':           mod.get('isCrisis', False),
        'tags':               tags,
        'edited':             False,
        'editedAt':           None,
        'reportCount':        0,
    }
    result = _db.community_posts.insert_one(post)
    post['_id'] = result.inserted_id
    return jsonify({'post': _post_to_dict(post)}), 201


# ── PATCH /api/community/posts/<post_id> — edit own post ─────────────────────
@community_bp.route('/api/community/posts/<post_id>', methods=['PATCH'])
@require_auth
def edit_post(post_id):
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()
    content  = _sanitize(data.get('content', ''))

    if not content:
        return jsonify({'error': 'Content is required'}), 400
    if len(content) > MAX_POST_LEN:
        return jsonify({'error': f'Post exceeds {MAX_POST_LEN} character limit'}), 400

    if not _check_rate_limit(f'edit:{username}', max_calls=10, window=60):
        return jsonify({'error': 'RATE_LIMITED', 'message': 'Too many edits — please wait.'}), 429

    try:
        oid = ObjectId(post_id)
    except Exception:
        return jsonify({'error': 'Invalid post id'}), 400

    post = _db.community_posts.find_one({'_id': oid})
    if not post:
        return jsonify({'error': 'Post not found'}), 404
    if post.get('authorId') != username:
        return jsonify({'error': 'Forbidden — you can only edit your own posts'}), 403

    # Re-moderate edited content
    mod = _moderate_with_ollama(content)
    if not mod['isSafe']:
        _ban_user(username, mod['reason'], mod['severity'])
        return jsonify({
            'error':    'MODERATED',
            'severity': mod['severity'],
            'reason':   mod['reason'],
            'category': mod['category'],
        }), 422

    _db.community_posts.update_one(
        {'_id': oid},
        {'$set': {
            'content':  content,
            'edited':   True,
            'editedAt': datetime.utcnow(),
            'isCrisis': mod.get('isCrisis', False),
        }}
    )
    updated = _db.community_posts.find_one({'_id': oid})
    return jsonify({'post': _post_to_dict(updated)}), 200


# ── DELETE /api/community/posts/<post_id> ────────────────────────────────────
@community_bp.route('/api/community/posts/<post_id>', methods=['DELETE'])
@require_auth
def delete_post(post_id):
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    if not username:
        return jsonify({'error': 'username is required'}), 400

    try:
        oid = ObjectId(post_id)
    except Exception:
        return jsonify({'error': 'Invalid post id'}), 400

    post = _db.community_posts.find_one({'_id': oid})
    if not post:
        return jsonify({'error': 'Post not found'}), 404

    if post.get('authorId') != username:
        # Allow group creator or moderator to delete any post in their group
        group_id_ref = post.get('groupId')
        if group_id_ref:
            try:
                grp = _db.community_groups.find_one({'_id': ObjectId(group_id_ref)})
            except Exception:
                grp = None
            mem        = _db.community_group_members.find_one({'username': username, 'groupId': group_id_ref})
            is_creator = grp and grp.get('creatorUsername') == username
            is_mod     = mem and (bool(mem.get('isModerator')) or bool(mem.get('isAdmin')))
            if not (is_creator or is_mod):
                return jsonify({'error': 'Forbidden — you can only delete your own posts'}), 403
        else:
            return jsonify({'error': 'Forbidden — you can only delete your own posts'}), 403

    _db.community_posts.delete_one({'_id': oid})
    _db.community_reports.delete_many({'postId': post_id})
    # Keep group post count accurate
    if post.get('groupId'):
        try:
            _db.community_groups.update_one(
                {'_id': ObjectId(post['groupId'])},
                {'$inc': {'postCount': -1}}
            )
        except Exception:
            pass
    return jsonify({'deleted': True, 'id': post_id}), 200


# ── POST /api/community/posts/<post_id>/comments ─────────────────────────────
@community_bp.route('/api/community/posts/<post_id>/comments', methods=['POST'])
@require_auth
def add_comment(post_id):
    data        = request.get_json() or {}
    username    = _authed_username() or data.get('username', '').strip()
    content     = _sanitize(data.get('content', ''))
    author_name = _sanitize(data.get('authorName', 'Kind Stranger'))
    parent_id   = data.get('parentId') or None

    if not content:
        return jsonify({'error': 'Content is required'}), 400
    if len(content) > MAX_COMMENT_LEN:
        return jsonify({'error': f'Comment exceeds {MAX_COMMENT_LEN} character limit'}), 400

    if not _check_rate_limit(f'comment:{username}', max_calls=10, window=60):
        return jsonify({'error': 'RATE_LIMITED', 'message': 'Too many comments — please slow down.'}), 429

    if _is_banned(username):
        return jsonify({'error': 'BANNED'}), 403

    mod = _moderate_with_ollama(content)
    if not mod['isSafe']:
        _ban_user(username, mod['reason'], mod['severity'])
        return jsonify({
            'error':    'MODERATED',
            'severity': mod['severity'],
            'reason':   mod['reason'],
            'category': mod['category'],
        }), 422

    comment = {
        'id':         str(ObjectId()),
        'username':   username,
        'authorId':   username,
        'authorName': author_name,
        'content':    content,
        'timestamp':  datetime.utcnow(),
        'parentId':   parent_id,
    }

    try:
        oid = ObjectId(post_id)
    except Exception:
        return jsonify({'error': 'Invalid post id'}), 400

    result = _db.community_posts.update_one(
        {'_id': oid},
        {'$push': {'comments': comment}}
    )
    if result.matched_count == 0:
        return jsonify({'error': 'Post not found'}), 404

    comment['timestamp'] = int(comment['timestamp'].timestamp() * 1000)
    return jsonify({'comment': comment}), 201


# ── DELETE /api/community/posts/<post_id>/comments/<comment_id> ──────────────
@community_bp.route('/api/community/posts/<post_id>/comments/<comment_id>', methods=['DELETE'])
@require_auth
def delete_comment(post_id, comment_id):
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    try:
        oid = ObjectId(post_id)
    except Exception:
        return jsonify({'error': 'Invalid post id'}), 400

    post = _db.community_posts.find_one({'_id': oid})
    if not post:
        return jsonify({'error': 'Post not found'}), 404

    comment = next((c for c in post.get('comments', []) if c.get('id') == comment_id), None)
    if not comment:
        return jsonify({'error': 'Comment not found'}), 404
    if comment.get('authorId') != username:
        return jsonify({'error': 'Forbidden — you can only delete your own comments'}), 403

    _db.community_posts.update_one(
        {'_id': oid},
        {'$pull': {'comments': {'id': comment_id}}}
    )
    return jsonify({'deleted': True, 'commentId': comment_id}), 200


# ── POST /api/community/posts/<post_id>/hug ───────────────────────────────────
@community_bp.route('/api/community/posts/<post_id>/hug', methods=['POST'])
@require_auth
def toggle_hug(post_id):
    """
    Toggle a reaction on a post. Accepts an optional `reaction` field
    in the request body (one of VALID_REACTIONS). Defaults to 'hug'
    for backward compatibility with the original frontend.

    The legacy `hugs` / `huggedBy` fields are kept in sync when the
    reaction type is 'hug', so older frontend versions still work.

    Body: { username, reaction? }
    Response: { hugs, hugged, reactions }
    """
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()
    reaction = data.get('reaction', 'hug').strip().lower()

    # Validate reaction type — fall back to 'hug' if unknown
    if reaction not in VALID_REACTIONS:
        reaction = 'hug'

    if not _check_rate_limit(f'hug:{username}', max_calls=30, window=60):
        return jsonify({'error': 'RATE_LIMITED'}), 429

    try:
        oid = ObjectId(post_id)
    except Exception:
        return jsonify({'error': 'Invalid post id'}), 400

    post = _db.community_posts.find_one({'_id': oid})
    if not post:
        return jsonify({'error': 'Post not found'}), 404

    # ── Toggle the reaction in the reactions map ─────────────────────────
    reactions_map = post.get('reactions', {})
    reaction_list = reactions_map.get(reaction, [])

    if username in reaction_list:
        # Remove the reaction
        _db.community_posts.update_one(
            {'_id': oid},
            {'$pull': {f'reactions.{reaction}': username}}
        )
        toggled_on = False
    else:
        # Add the reaction
        _db.community_posts.update_one(
            {'_id': oid},
            {'$addToSet': {f'reactions.{reaction}': username}}
        )
        toggled_on = True

    # ── Keep legacy huggedBy / hugs fields in sync for 'hug' reactions ───
    if reaction == 'hug':
        hugged_by = post.get('huggedBy', [])
        if username in hugged_by:
            _db.community_posts.update_one(
                {'_id': oid},
                {'$pull': {'huggedBy': username}, '$inc': {'hugs': -1}}
            )
        else:
            _db.community_posts.update_one(
                {'_id': oid},
                {'$addToSet': {'huggedBy': username}, '$inc': {'hugs': 1}}
            )

    updated = _db.community_posts.find_one(
        {'_id': oid},
        {'hugs': 1, 'huggedBy': 1, 'reactions': 1}
    )
    return jsonify({
        'hugs':      updated.get('hugs', 0),
        'hugged':    toggled_on,
        'reactions': updated.get('reactions', {}),
        'reaction':  reaction,
    }), 200

# ── POST /api/community/posts/<post_id>/report ────────────────────────────────
@community_bp.route('/api/community/posts/<post_id>/report', methods=['POST'])
@require_auth
def report_post(post_id):
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()
    reason   = _sanitize(data.get('reason', 'Inappropriate content'))[:200]

    if not _check_rate_limit(f'report:{username}', max_calls=5, window=600):
        return jsonify({'error': 'RATE_LIMITED', 'message': 'Too many reports — please wait.'}), 429

    try:
        oid = ObjectId(post_id)
    except Exception:
        return jsonify({'error': 'Invalid post id'}), 400

    post = _db.community_posts.find_one({'_id': oid})
    if not post:
        return jsonify({'error': 'Post not found'}), 404
    if post.get('authorId') == username:
        return jsonify({'error': 'Cannot report your own post'}), 400

    if _db.community_reports.find_one({'postId': post_id, 'reportedBy': username}):
        return jsonify({'error': 'ALREADY_REPORTED', 'message': 'You have already reported this post.'}), 409

    _db.community_reports.insert_one({
        'postId':     post_id,
        'authorId':   post.get('authorId'),
        'authorName': post.get('authorName'),
        'content':    post.get('content'),
        'reportedBy': username,
        'reason':     reason,
        'reportedAt': datetime.utcnow(),
        'status':     'pending',
    })
    _db.community_posts.update_one({'_id': oid}, {'$inc': {'reportCount': 1}})
    return jsonify({'reported': True}), 200


# ── POST /api/community/upload — image upload ────────────────────────────────
@community_bp.route('/api/community/upload', methods=['POST'])
@require_auth
def upload_image():
    """
    Accept a multipart image file and return an imageUrl.

    Strategy (automatic fallback — no config needed to start):
      • Cloudinary configured → upload to Cloudinary, return HTTPS URL
      • Cloudinary NOT configured → convert to base64 data URL, return inline

    This means image upload always works out-of-the-box. Cloudinary is an
    optional upgrade that activates automatically once the 3 env vars are set.

    Rate limited: 10 uploads per user per minute.
    """
    username = _authed_username() or request.form.get('username', '').strip()

    if not _check_rate_limit(f'upload:{username}', max_calls=10, window=60):
        return jsonify({'error': 'RATE_LIMITED', 'message': 'Too many uploads — please wait.'}), 429

    if 'image' not in request.files:
        return jsonify({'error': 'No image file provided. Send the file under the key "image".'}), 400

    file = request.files['image']

    if file.filename == '':
        return jsonify({'error': 'Empty filename'}), 400

    # MIME type validation
    mime = (file.content_type or '').split(';')[0].strip().lower()
    if not mime:
        # Fallback: guess from extension
        ext = (file.filename or '').rsplit('.', 1)[-1].lower()
        mime = {
            'jpg': 'image/jpeg', 'jpeg': 'image/jpeg',
            'png': 'image/png',  'gif':  'image/gif',
            'webp': 'image/webp',
        }.get(ext, 'image/jpeg')

    if mime not in ALLOWED_MIME_TYPES:
        return jsonify({
            'error': f'Unsupported file type. Allowed: JPEG, PNG, GIF, WebP.'
        }), 415

    # Read file bytes once
    file_bytes = file.read()

    # File size check
    if len(file_bytes) > MAX_IMAGE_BYTES:
        mb = MAX_IMAGE_BYTES / (1024 * 1024)
        return jsonify({'error': f'Image exceeds the {mb:.0f} MB limit.'}), 413

    # ── Try Cloudinary first ──────────────────────────────────────────────────
    cloud_name = os.getenv('CLOUDINARY_CLOUD_NAME', '').strip()
    api_key    = os.getenv('CLOUDINARY_API_KEY',    '').strip()
    api_secret = os.getenv('CLOUDINARY_API_SECRET', '').strip()

    if _CLOUDINARY_AVAILABLE and cloud_name and api_key and api_secret:
        url = _upload_to_cloudinary(io.BytesIO(file_bytes), file.filename)
        if url:
            print(f'[community] Image uploaded to Cloudinary: {url[:60]}...')
            return jsonify({'imageUrl': url, 'storage': 'cloudinary'}), 200
        # Cloudinary call failed — fall through to base64
        print('[community] Cloudinary upload failed — falling back to base64')

    # ── Fallback: base64 data URL (always works, no external dependency) ──────
    import base64 as _b64
    b64 = _b64.b64encode(file_bytes).decode('utf-8')
    data_url = f'data:{mime};base64,{b64}'
    print(f'[community] Image stored as base64 ({len(file_bytes) // 1024} KB). '
          f'Set Cloudinary env vars for cloud storage.')
    return jsonify({'imageUrl': data_url, 'storage': 'base64'}), 200


# ── GET /api/community/social/<username> ──────────────────────────────────────
@community_bp.route('/api/community/social/<username>', methods=['GET'])
@require_auth
def get_social(username):
    friends_doc = _db.community_friends.find_one({'username': username}) or {}
    blocked_doc = _db.community_blocked.find_one({'username': username}) or {}
    return jsonify({
        'friends': friends_doc.get('friends', []),
        'blocked': blocked_doc.get('blocked', []),
    }), 200


# ── POST /api/community/friends ───────────────────────────────────────────────
@community_bp.route('/api/community/friends', methods=['POST'])
@require_auth
def toggle_friend():
    data        = request.get_json() or {}
    username    = _authed_username() or data.get('username', '').strip()
    friend_name = _sanitize(data.get('friendName', ''))

    if not username or not friend_name:
        return jsonify({'error': 'username and friendName are required'}), 400

    friends_doc     = _db.community_friends.find_one({'username': username}) or {'friends': []}
    current_friends = friends_doc.get('friends', [])

    if friend_name in current_friends:
        new_friends = [f for f in current_friends if f != friend_name]
        action = 'removed'
    else:
        new_friends = current_friends + [friend_name]
        action = 'added'

    _db.community_friends.update_one(
        {'username': username},
        {'$set': {'username': username, 'friends': new_friends}},
        upsert=True,
    )
    return jsonify({'action': action, 'friends': new_friends}), 200


# ── POST /api/community/block ─────────────────────────────────────────────────
@community_bp.route('/api/community/block', methods=['POST'])
@require_auth
def block_user():
    data         = request.get_json() or {}
    username     = _authed_username() or data.get('username', '').strip()
    blocked_name = _sanitize(data.get('blockedName', ''))

    if not username or not blocked_name:
        return jsonify({'error': 'username and blockedName are required'}), 400

    blocked_doc     = _db.community_blocked.find_one({'username': username}) or {'blocked': []}
    current_blocked = blocked_doc.get('blocked', [])
    if blocked_name not in current_blocked:
        current_blocked.append(blocked_name)

    _db.community_blocked.update_one(
        {'username': username},
        {'$set': {'username': username, 'blocked': current_blocked}},
        upsert=True,
    )
    # Also remove from friends
    _db.community_friends.update_one(
        {'username': username},
        {'$pull': {'friends': blocked_name}}
    )
    return jsonify({'blocked': current_blocked}), 200


# ── DELETE /api/community/block — unblock ─────────────────────────────────────
@community_bp.route('/api/community/block', methods=['DELETE'])
@require_auth
def unblock_user():
    data         = request.get_json() or {}
    username     = _authed_username() or data.get('username', '').strip()
    blocked_name = _sanitize(data.get('blockedName', ''))

    if not username or not blocked_name:
        return jsonify({'error': 'username and blockedName are required'}), 400

    _db.community_blocked.update_one(
        {'username': username},
        {'$pull': {'blocked': blocked_name}}
    )
    doc = _db.community_blocked.find_one({'username': username}) or {}
    return jsonify({'unblocked': True, 'blocked': doc.get('blocked', [])}), 200


# ── GET /api/community/status/<username> ─────────────────────────────────────
@community_bp.route('/api/community/status/<username>', methods=['GET'])
def check_status(username):
    banned  = _is_banned(username)
    doc     = _db.community_banned.find_one({'username': username}) if banned else None
    payload = {'banned': banned}
    if doc:
        payload['permanent'] = doc.get('permanent', True)
        if doc.get('expiresAt'):
            payload['expiresAt'] = int(doc['expiresAt'].timestamp() * 1000)
    return jsonify(payload), 200


# ── POST /api/community/unban — admin ─────────────────────────────────────────
@community_bp.route('/api/community/unban', methods=['POST'])
def unban_user():
    """Lift a ban. Requires X-Admin-Secret header matching COMMUNITY_ADMIN_SECRET."""
    if not _check_admin():
        return jsonify({'error': 'Forbidden'}), 403

    data   = request.get_json() or {}
    target = _sanitize(data.get('targetUsername', ''))
    if not target:
        return jsonify({'error': 'targetUsername is required'}), 400

    result = _db.community_banned.delete_one({'username': target})
    if result.deleted_count == 0:
        return jsonify({'error': 'User not found or not currently banned'}), 404

    return jsonify({'unbanned': True, 'username': target}), 200


# ── GET /api/community/reports — admin ───────────────────────────────────────
@community_bp.route('/api/community/reports', methods=['GET'])
def get_reports():
    """Return the report queue. Requires X-Admin-Secret header."""
    if not _check_admin():
        return jsonify({'error': 'Forbidden'}), 403

    status = request.args.get('status', 'pending')
    try:
        limit = min(int(request.args.get('limit', 50)), 200)
    except (ValueError, TypeError):
        limit = 50

    cursor  = _db.community_reports.find({'status': status}).sort('reportedAt', -1).limit(limit)
    reports = []
    for r in cursor:
        r['id'] = str(r.pop('_id'))
        if isinstance(r.get('reportedAt'), datetime):
            r['reportedAt'] = int(r['reportedAt'].timestamp() * 1000)
        reports.append(r)

    return jsonify({'reports': reports, 'total': len(reports)}), 200


# ── PATCH /api/community/reports/<report_id> — admin resolve ─────────────────
@community_bp.route('/api/community/reports/<report_id>', methods=['PATCH'])
def resolve_report(report_id):
    """Mark a report as resolved or dismissed. Requires X-Admin-Secret header."""
    if not _check_admin():
        return jsonify({'error': 'Forbidden'}), 403

    data   = request.get_json() or {}
    status = data.get('status', 'resolved')  # 'resolved' | 'dismissed'

    try:
        oid = ObjectId(report_id)
    except Exception:
        return jsonify({'error': 'Invalid report id'}), 400

    result = _db.community_reports.update_one(
        {'_id': oid},
        {'$set': {'status': status, 'resolvedAt': datetime.utcnow()}}
    )
    if result.matched_count == 0:
        return jsonify({'error': 'Report not found'}), 404

    return jsonify({'updated': True, 'status': status}), 200


# ============================================================================
# SUPPORT GROUPS
# ============================================================================
# Collections used:
#   community_groups         — group definitions (seeded on first startup)
#   community_group_members  — { username, groupId, joinedAt }
#   community_posts          — posts now carry optional groupId field
# ============================================================================

# ── Default groups seeded on startup ─────────────────────────────────────────

DEFAULT_GROUPS = [
    {
        "slug":        "anxiety-warriors",
        "name":        "Anxiety Warriors",
        "emoji":       "\U0001f30a",
        "color":       "#3d9eff",
        "focusArea":   "anxiety",
        "description": "A safe space to share your experience with anxiety, panic, "
                       "and worry. You are not alone in this fight.",
        "rules": [
            "Be kind and non-judgmental — everyone is fighting a battle you may not see.",
            "No unsolicited advice. Ask before offering suggestions.",
            "Trigger warnings required for detailed descriptions of panic attacks.",
            "No self-diagnosis or diagnosing others.",
            "Crisis resources must not be dismissed or mocked.",
        ],
        "memberCount": 0,
        "postCount":   0,
        "isActive":    True,
        "createdBy":   "system",
    },
    {
        "slug":        "depression-corner",
        "name":        "Depression Corner",
        "emoji":       "\U0001f327\ufe0f",
        "color":       "#b16fff",
        "focusArea":   "depression",
        "description": "A judgement-free corner for those navigating depression, "
                       "low mood, and emotional exhaustion.",
        "rules": [
            "Hold space — listen more than you advise.",
            "No toxic positivity. 'Just be happy' comments will be removed.",
            "If you are in crisis, please reach out to a helpline. iCall India: 9152987821.",
            "Respect the privacy of others and their stories.",
            "No comparison of suffering — all pain is valid.",
        ],
        "memberCount": 0,
        "postCount":   0,
        "isActive":    True,
        "createdBy":   "system",
    },
    {
        "slug":        "grief-and-loss",
        "name":        "Grief & Loss",
        "emoji":       "\U0001f54a\ufe0f",
        "color":       "#ffd060",
        "focusArea":   "grief",
        "description": "Honouring every kind of loss — bereavement, heartbreak, "
                       "change, and endings. Grief has no timeline here.",
        "rules": [
            "All forms of grief are welcome — death, relationships, identity, health.",
            "No rush. There is no moving-on deadline here.",
            "Avoid phrases like 'at least' or 'they are in a better place'.",
            "Be present — sometimes just saying 'I hear you' is enough.",
            "Respect cultural differences in grieving practices.",
        ],
        "memberCount": 0,
        "postCount":   0,
        "isActive":    True,
        "createdBy":   "system",
    },
    {
        "slug":        "relationship-support",
        "name":        "Relationship Support",
        "emoji":       "\U0001f49b",
        "color":       "#ffa94d",
        "focusArea":   "relationships",
        "description": "Navigating love, family, friendships, and connection. "
                       "Share, seek perspective, and heal together.",
        "rules": [
            "No naming or identifying third parties from outside the group.",
            "Advice should be offered gently, not forcefully.",
            "Do not encourage harmful behaviours toward others.",
            "Respect that people must make their own choices.",
            "No hate speech about any gender, orientation, or relationship style.",
        ],
        "memberCount": 0,
        "postCount":   0,
        "isActive":    True,
        "createdBy":   "system",
    },
    {
        "slug":        "workplace-stress",
        "name":        "Workplace Stress",
        "emoji":       "\U0001f4bc",
        "color":       "#74c0fc",
        "focusArea":   "work",
        "description": "Burnout, toxic workplaces, career anxiety, imposter syndrome — "
                       "this is where work stress gets unpacked.",
        "rules": [
            "No identifying your employer or colleagues by name.",
            "Constructive conversation only — venting is fine, harassment is not.",
            "Career advice should be framed as personal experience, not instruction.",
            "Burnout is real — validate each other's exhaustion.",
            "Respect different work cultures and economic situations.",
        ],
        "memberCount": 0,
        "postCount":   0,
        "isActive":    True,
        "createdBy":   "system",
    },
    {
        "slug":        "celebrate-wins",
        "name":        "Celebrate Wins",
        "emoji":       "\U0001f31f",
        "color":       "#00e5a0",
        "focusArea":   "wins",
        "description": "Big wins, tiny wins, invisible wins — all wins count here. "
                       "This space is dedicated to celebrating your progress.",
        "rules": [
            "All wins are valid — no win is too small.",
            "Cheer each other on. Supportive reactions only.",
            "No comparison or one-upmanship.",
            "You are allowed to be proud of yourself here.",
            "Encourage others when they share their victories.",
        ],
        "memberCount": 0,
        "postCount":   0,
        "isActive":    True,
        "createdBy":   "system",
    },
    {
        "slug":        "general-support",
        "name":        "General Support",
        "emoji":       "\U0001f4ac",
        "color":       "#00d4e0",
        "focusArea":   "general",
        "description": "Everything that does not fit neatly into another group. "
                       "Open conversations, introductions, and general wellbeing.",
        "rules": [
            "Be respectful and kind at all times.",
            "No spam, self-promotion, or advertising.",
            "Crisis content should be moved to appropriate groups.",
            "Keep conversations relevant to mental health and wellbeing.",
            "Welcome newcomers warmly — everyone starts somewhere.",
        ],
        "memberCount": 0,
        "postCount":   0,
        "isActive":    True,
        "createdBy":   "system",
    },
]

def seed_groups():
    """
    Idempotent — inserts default groups if they don't exist yet.
    Safe to call on every startup.
    """
    if _db is None:
        return
    import random, string as _string                # ← moved here (outside loop)

    def _gen_seed_code():                           # ← moved here (outside loop)
        return ''.join(random.choices(_string.ascii_uppercase + _string.digits, k=6))

    for g in DEFAULT_GROUPS:
        existing = _db.community_groups.find_one({'slug': g['slug']})
        if not existing:
            invite_code = _gen_seed_code()
            while _db.community_groups.find_one({'inviteCode': invite_code}):
                invite_code = _gen_seed_code()
            _db.community_groups.insert_one({
                **g,
                'inviteCode': invite_code,
                'createdAt':  datetime.utcnow(),
            })

    print('✅ Support groups seeded!')


def _group_to_dict(g):
    """Convert a MongoDB group document to a JSON-safe dict."""
    g = dict(g)          # work on a shallow copy — never mutate the original
    g['id'] = str(g.pop('_id'))

    if isinstance(g.get('createdAt'), datetime):
        g['createdAt'] = int(g['createdAt'].timestamp() * 1000)
    # Ensure new fields always present with safe defaults
    g.setdefault('isPrivate', False)
    g.setdefault('category', g.get('focusArea', ''))
    g.setdefault('inviteCode', '') 
    return g


# ── GET /api/community/groups ─────────────────────────────────────────────────
@community_bp.route('/api/community/groups', methods=['GET'])
@require_auth
def get_groups():
    """Return all active groups with membership status for the requesting user."""
    username = _authed_username() or request.args.get('username', '')

    category_filter = request.args.get('category', '').strip().lower()

    query = {'isActive': True}
    if category_filter and category_filter in VALID_GROUP_CATEGORIES:
        query['$or'] = [{'category': category_filter}, {'focusArea': category_filter}]

    groups_cursor = _db.community_groups.find(query).sort('focusArea', 1)

    # Pre-fetch user's memberships for O(1) lookup
    member_docs = list(_db.community_group_members.find({'username': username}))
    joined_set  = {m['groupId'] for m in member_docs}
    joined_ids  = list(joined_set)

    groups = []
    for g in groups_cursor:
        g_dict = _group_to_dict(g)
        is_member = g_dict['id'] in joined_set
        # Private groups are hidden from discover unless the user is already a member
        if g_dict.get('isPrivate') and not is_member:
            continue
        g_dict['isMember'] = is_member
        groups.append(g_dict)

    return jsonify({'groups': groups}), 200


# ── GET /api/community/groups/check-name ──────────────────────────────────────
@community_bp.route('/api/community/groups/check-name', methods=['GET'])
def check_group_name():
    """Return whether a group name is already taken."""
    name = request.args.get('name', '').strip()
    if not name:
        return jsonify({'taken': False}), 200
    existing = _db.community_groups.find_one(
        {'name': {'$regex': f'^{_re.escape(name)}$', '$options': 'i'}}
    )
    return jsonify({'taken': bool(existing)}), 200


# ── POST /api/community/groups ────────────────────────────────────────────────
@community_bp.route('/api/community/groups', methods=['POST'])
@require_auth
def create_group():
    """Create a new user-defined support group."""
    import random, string

    data        = request.get_json() or {}
    username    = _authed_username() or data.get('username', '').strip()
    name        = _sanitize(data.get('name', '').strip())
    emoji       = data.get('emoji', '🫂')
    color       = data.get('color', '#00e5a0')
    description = _sanitize(data.get('description', '').strip())
    raw_rules   = data.get('rules', [])
    rules       = [_sanitize(str(r)) for r in raw_rules if str(r).strip()][:10]
    is_private  = bool(data.get('isPrivate', False))
    raw_cat     = _sanitize(data.get('category', '')).strip().lower()
    category    = raw_cat if raw_cat in VALID_GROUP_CATEGORIES else ''

    if not name:
        return jsonify({'error': 'Group name is required.'}), 400
    if len(name) > 50:
        return jsonify({'error': 'Group name must be 50 characters or fewer.'}), 400
    if not description:
        return jsonify({'error': 'Description is required.'}), 400
    if not rules:
        return jsonify({'error': 'At least one rule is required.'}), 400

    # Uniqueness check (case-insensitive)
    if _db.community_groups.find_one(
        {'name': {'$regex': f'^{_re.escape(name)}$', '$options': 'i'}}
    ):
        return jsonify({'error': 'A group with this name already exists.'}), 409

    # Generate a unique invite code
    def _gen_code():
        return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

    invite_code = _gen_code()
    while _db.community_groups.find_one({'inviteCode': invite_code}):
        invite_code = _gen_code()

    group_doc = {
        'name':            name,
        'slug':            name.lower().replace(' ', '-'),
        'emoji':           emoji,
        'color':           color,
        'description':     description,
        'rules':           rules,
        'focusArea':       category or 'user-created',
        'category':        category,
        'isPrivate':       is_private,
        'isActive':        True,
        'isUserGroup':     True,
        'createdBy':       username,
        'creatorUsername': username,
        'inviteCode':      invite_code,
        'memberCount':     1,
        'postCount':       0,
        'createdAt':       datetime.utcnow(),
    }
    result = _db.community_groups.insert_one(group_doc)
    group_doc['_id'] = result.inserted_id
    group_id = str(result.inserted_id)

    # Auto-join creator
    _db.community_group_members.insert_one({
        'username': username,
        'groupId':  group_id,
        'joinedAt': datetime.utcnow(),
        'isAdmin':  True,
    })

    return jsonify({'group': _group_to_dict(group_doc)}), 201


# ── POST /api/community/groups/join-by-invite ─────────────────────────────────
@community_bp.route('/api/community/groups/join-by-invite', methods=['POST'])
@require_auth
def join_by_invite():
    """Join a group using its invite code."""
    data        = request.get_json() or {}
    username    = _authed_username() or data.get('username', '').strip()
    invite_code = data.get('inviteCode', '').strip().upper()

    if not invite_code:
        return jsonify({'error': 'Invite code is required.'}), 400

    g = _db.community_groups.find_one({'inviteCode': invite_code, 'isActive': True})
    if not g:
        return jsonify({'error': 'Invalid or expired invite code.'}), 404

    group_id = str(g['_id'])

    # Already a member?
    if _db.community_group_members.find_one({'username': username, 'groupId': group_id}):
        g['isMember'] = True
        return jsonify({'group': _group_to_dict(g), 'alreadyMember': True}), 200

    _db.community_group_members.insert_one({
        'username': username,
        'groupId':  group_id,
        'joinedAt': datetime.utcnow(),
        'isAdmin':  False,
    })
    _db.community_groups.update_one({'_id': g['_id']}, {'$inc': {'memberCount': 1}})
    updated = _db.community_groups.find_one({'_id': g['_id']})
    updated['isMember'] = True
    return jsonify({'group': _group_to_dict(updated)}), 200



# ── GET /api/community/groups/mine ────────────────────────────────────────────
@community_bp.route('/api/community/groups/mine', methods=['GET'])
@require_auth
def get_my_groups():
    """Return only groups the user has joined."""
    username = _authed_username() or request.args.get('username', '')

    member_docs = list(_db.community_group_members.find({'username': username}))
    group_ids   = [m['groupId'] for m in member_docs]

    if not group_ids:
        return jsonify({'groups': []}), 200

    groups = []
    for gid in group_ids:
        try:
            g = _db.community_groups.find_one({'_id': ObjectId(gid), 'isActive': True})
            if g:
                g_dict = _group_to_dict(g)
                g_dict['isMember'] = True
                groups.append(g_dict)
        except Exception:
            continue

    return jsonify({'groups': groups}), 200


# ── GET /api/community/groups/<group_id> ──────────────────────────────────────
@community_bp.route('/api/community/groups/<group_id>', methods=['GET'])
@require_auth
def get_group(group_id):
    """Return a single group with full details and membership status."""
    username = _authed_username() or request.args.get('username', '')

    # Accept both ObjectId and slug
    try:
        g = _db.community_groups.find_one({'_id': ObjectId(group_id)})
    except Exception:
        g = _db.community_groups.find_one({'slug': group_id})

    if not g:
        return jsonify({'error': 'Group not found'}), 404

    g_dict = _group_to_dict(g)
    g_dict['isMember'] = bool(
        _db.community_group_members.find_one(
            {'username': username, 'groupId': g_dict['id']}
        )
    )
    return jsonify({'group': g_dict}), 200


# ── POST /api/community/groups/<group_id>/join ────────────────────────────────
@community_bp.route('/api/community/groups/<group_id>/join', methods=['POST'])
@require_auth
def join_group(group_id):
    """Join a support group."""
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    if _is_banned(username):
        return jsonify({'error': 'BANNED'}), 403

    if not _check_rate_limit(f'join:{username}', max_calls=10, window=60):
        return jsonify({'error': 'RATE_LIMITED'}), 429

    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    g = _db.community_groups.find_one({'_id': oid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    # Private groups require an invite code — block direct join
    if g.get('isPrivate'):
        return jsonify({'error': 'PRIVATE_GROUP', 'message': 'This group is invite-only. Use an invite code to join.'}), 403

    already = _db.community_group_members.find_one(
        {'username': username, 'groupId': group_id}
    )
    if already:
        return jsonify({'error': 'ALREADY_MEMBER', 'message': 'You are already in this group.'}), 409

    _db.community_group_members.insert_one({
        'username':  username,
        'groupId':   group_id,
        'joinedAt':  datetime.utcnow(),
    })
    _db.community_groups.update_one(
        {'_id': oid},
        {'$inc': {'memberCount': 1}}
    )
    updated = _db.community_groups.find_one({'_id': oid})
    return jsonify({'joined': True, 'memberCount': updated.get('memberCount', 0)}), 200


# ── DELETE /api/community/groups/<group_id>/leave ─────────────────────────────
@community_bp.route('/api/community/groups/<group_id>/leave', methods=['DELETE'])
@require_auth
def leave_group(group_id):
    """Leave a support group."""
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    result = _db.community_group_members.delete_one(
        {'username': username, 'groupId': group_id}
    )
    if result.deleted_count == 0:
        return jsonify({'error': 'You are not a member of this group'}), 404

    _db.community_groups.update_one(
        {'_id': oid},
        {'$inc': {'memberCount': -1}}
    )
    updated = _db.community_groups.find_one({'_id': oid})
    return jsonify({'left': True, 'memberCount': max(0, updated.get('memberCount', 0))}), 200


# ── GET /api/community/groups/<group_id>/members ─────────────────────────────
@community_bp.route('/api/community/groups/<group_id>/members', methods=['GET'])
@require_auth
def get_group_members(group_id):
    """Return the full member list for a group.

    Intentionally accessible to all authenticated users (not restricted to
    group members only) so the Members sidebar is visible before joining,
    matching the frontend behaviour.

    Response:
        {
            "members": [
                {
                    "username":    "alice",
                    "displayName": "alice",
                    "joinedAt":    "2024-11-01T10:00:00",
                    "isCreator":   true,
                    "isAdmin":     true
                },
                ...
            ]
        }
    """
    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    # Verify the group exists and is active
    g = _db.community_groups.find_one({'_id': oid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    # creatorUsername is set for user-created groups (Change 2 above).
    # System-seeded groups store 'system' in createdBy — no creator badge needed.
    creator_username = g.get('creatorUsername') or ''

    # Fetch all members sorted by join date ascending (creator will naturally
    # appear first since they joined at group creation time).
    memberships = list(
        _db.community_group_members
        .find({'groupId': group_id})
        .sort('joinedAt', 1)
    )

    members_list = []
    for m in memberships:
        joined_at = m.get('joinedAt')
        uname     = m.get('username', '')
        members_list.append({
            'username':    uname,
            'displayName': uname,      # swap for a profile-name lookup if you add user profiles later
            'joinedAt':    joined_at.isoformat() if isinstance(joined_at, datetime) else None,
            'isCreator':   (uname == creator_username),
            'isAdmin':     bool(m.get('isAdmin', False)),
            'isModerator': bool(m.get('isModerator', False)) or (uname == creator_username),
        })

    return jsonify({'members': members_list}), 200

# ── GET /api/community/groups/<group_id>/posts ────────────────────────────────
@community_bp.route('/api/community/groups/<group_id>/posts', methods=['GET'])
@require_auth
def get_group_posts(group_id):
    """Return paginated posts for a specific group. Members only."""
    username = _authed_username() or request.args.get('username', '')

    # Verify group exists
    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    g = _db.community_groups.find_one({'_id': oid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    # Must be a member to read group posts
    if not _db.community_group_members.find_one({'username': username, 'groupId': group_id}):
        return jsonify({'error': 'MEMBERS_ONLY', 'message': 'Join this group to see its posts.'}), 403

    try:
        page  = max(1, int(request.args.get('page', 1)))
        limit = min(max(1, int(request.args.get('limit', 20))), 50)
    except (ValueError, TypeError):
        page, limit = 1, 20

    blocked_doc   = _db.community_blocked.find_one({'username': username}) or {}
    blocked_names = blocked_doc.get('blocked', [])

    query = {'groupId': group_id}
    if blocked_names:
        query['authorName'] = {'$nin': blocked_names}

    skip = (page - 1) * limit
    posts_cursor = (
        _db.community_posts.find(query)
        .sort('timestamp', -1)
        .skip(skip)
        .limit(limit + 1)
    )
    posts    = [_post_to_dict(p) for p in posts_cursor]
    has_more = len(posts) > limit
    if has_more:
        posts = posts[:limit]

    friends_doc  = _db.community_friends.find_one({'username': username}) or {}
    friends_list = friends_doc.get('friends', [])

    return jsonify({
        'posts':   posts,
        'friends': friends_list,
        'hasMore': has_more,
        'page':    page,
        'group':   _group_to_dict(g),
    }), 200


# ── POST /api/community/groups/<group_id>/posts ───────────────────────────────
@community_bp.route('/api/community/groups/<group_id>/posts', methods=['POST'])
@require_auth
def create_group_post(group_id):
    """Create a post inside a specific support group. Members only."""
    data        = request.get_json() or {}
    username    = _authed_username() or data.get('username', '').strip()
    content     = _sanitize(data.get('content', ''))
    author_name = _sanitize(data.get('authorName', 'Anonymous Soul'))
    image_url   = data.get('imageUrl') or None
    raw_tags    = data.get('tags', [])
    tags        = [t for t in raw_tags if isinstance(t, str) and t in VALID_TAGS][:3]

    if not content:
        return jsonify({'error': 'Content is required'}), 400
    if len(content) > MAX_POST_LEN:
        return jsonify({'error': f'Post exceeds {MAX_POST_LEN} character limit'}), 400

    if not _check_rate_limit(f'post:{username}', max_calls=5, window=60):
        return jsonify({'error': 'RATE_LIMITED', 'message': 'Too many posts — please wait.'}), 429

    if _is_banned(username):
        return jsonify({'error': 'BANNED', 'message': 'Your account is restricted.'}), 403

    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    g = _db.community_groups.find_one({'_id': oid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    # Must be a member to post
    if not _db.community_group_members.find_one({'username': username, 'groupId': group_id}):
        return jsonify({'error': 'MEMBERS_ONLY', 'message': 'Join this group to post here.'}), 403

    mod = _moderate_with_ollama(content)
    if not mod['isSafe']:
        _ban_user(username, mod['reason'], mod['severity'])
        return jsonify({
            'error':    'MODERATED',
            'severity': mod['severity'],
            'reason':   mod['reason'],
            'category': mod['category'],
        }), 422

    post = {
        'authorId':           username,
        'authorName':         author_name,
        'content':            content,
        'imageUrl':           image_url,
        'imageReviewPending': bool(image_url),
        'timestamp':          datetime.utcnow(),
        'hugs':               0,
        'huggedBy':           [],
        'comments':           [],
        'isCrisis':           mod.get('isCrisis', False),
        'tags':               tags,
        'edited':             False,
        'editedAt':           None,
        'reportCount':        0,
        'groupId':            group_id,            # links post to group
        'groupName':          g.get('name', ''),
        'groupEmoji':         g.get('emoji', ''),
        'groupColor':         g.get('color', ''),
    }
    result = _db.community_posts.insert_one(post)
    post['_id'] = result.inserted_id

    # Increment group post count
    _db.community_groups.update_one({'_id': oid}, {'$inc': {'postCount': 1}})

    return jsonify({'post': _post_to_dict(post)}), 201


# ── PATCH /api/community/groups/<group_id> — admin edit ──────────────────────
@community_bp.route('/api/community/groups/<group_id>', methods=['PATCH'])
def update_group(group_id):
    """Admin: update group name, description, or rules."""
    if not _check_admin():
        return jsonify({'error': 'Forbidden'}), 403

    data = request.get_json() or {}

    allowed_fields = {'name', 'description', 'rules', 'emoji', 'color', 'isActive'}
    updates = {k: v for k, v in data.items() if k in allowed_fields}
    if not updates:
        return jsonify({'error': 'No valid fields to update'}), 400

    # Sanitise text fields
    for field in ('name', 'description'):
        if field in updates:
            updates[field] = _sanitize(str(updates[field]))
    if 'rules' in updates:
        updates['rules'] = [_sanitize(str(r)) for r in updates['rules'] if r][:10]

    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    result = _db.community_groups.update_one(
        {'_id': oid},
        {'$set': {**updates, 'updatedAt': datetime.utcnow()}}
    )
    if result.matched_count == 0:
        return jsonify({'error': 'Group not found'}), 404

    updated = _db.community_groups.find_one({'_id': oid})
    return jsonify({'group': _group_to_dict(updated)}), 200


# ── PATCH /api/community/groups/<group_id>/members/<target_username>/role ─────
@community_bp.route('/api/community/groups/<group_id>/members/<target_username>/role', methods=['PATCH'])
@require_auth
def set_member_role(group_id, target_username):
    """Creator assigns or removes the moderator role for a group member."""
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()
    role     = data.get('role', 'member')   # 'moderator' or 'member'

    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    g = _db.community_groups.find_one({'_id': oid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    # Only the creator can assign/remove moderators
    if g.get('creatorUsername') != username:
        return jsonify({'error': 'Only the group creator can manage roles'}), 403

    if target_username == username:
        return jsonify({'error': 'You cannot change your own role'}), 400

    result = _db.community_group_members.update_one(
        {'username': target_username, 'groupId': group_id},
        {'$set': {'isModerator': (role == 'moderator')}}
    )
    if result.matched_count == 0:
        return jsonify({'error': 'Member not found in this group'}), 404

    return jsonify({'updated': True, 'username': target_username, 'role': role}), 200


# ── DELETE /api/community/groups/<group_id>/members/<target_username> ──────────
@community_bp.route('/api/community/groups/<group_id>/members/<target_username>', methods=['DELETE'])
@require_auth
def remove_group_member(group_id, target_username):
    """Creator or moderator removes a member from the group."""
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    g = _db.community_groups.find_one({'_id': oid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    # Requester must be creator or moderator
    mem        = _db.community_group_members.find_one({'username': username, 'groupId': group_id})
    is_creator = g.get('creatorUsername') == username
    is_mod     = mem and (bool(mem.get('isModerator')) or bool(mem.get('isAdmin')))
    if not (is_creator or is_mod):
        return jsonify({'error': 'Only moderators or the creator can remove members'}), 403

    # Cannot remove the creator
    if target_username == g.get('creatorUsername'):
        return jsonify({'error': 'Cannot remove the group creator'}), 400

    result = _db.community_group_members.delete_one(
        {'username': target_username, 'groupId': group_id}
    )
    if result.deleted_count == 0:
        return jsonify({'error': 'Member not found in this group'}), 404

    _db.community_groups.update_one({'_id': oid}, {'$inc': {'memberCount': -1}})
    updated = _db.community_groups.find_one({'_id': oid})
    return jsonify({'removed': True, 'memberCount': max(0, updated.get('memberCount', 0))}), 200


# ── POST /api/community/groups/<group_id>/transfer-ownership ──────────────────
@community_bp.route('/api/community/groups/<group_id>/transfer-ownership', methods=['POST'])
@require_auth
def transfer_group_ownership(group_id):
    """Creator transfers group ownership to another member.
    The previous creator stays as a regular member.
    """
    data      = request.get_json() or {}
    username  = _authed_username() or data.get('username', '').strip()
    new_owner = data.get('newOwner', '').strip()

    if not new_owner:
        return jsonify({'error': 'newOwner is required'}), 400

    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    g = _db.community_groups.find_one({'_id': oid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    if g.get('creatorUsername') != username:
        return jsonify({'error': 'Only the current creator can transfer ownership'}), 403

    if new_owner == username:
        return jsonify({'error': 'You are already the owner'}), 400

    # New owner must already be a member
    if not _db.community_group_members.find_one({'username': new_owner, 'groupId': group_id}):
        return jsonify({'error': 'New owner must already be a member of the group'}), 400

    # Update the group document
    _db.community_groups.update_one(
        {'_id': oid},
        {'$set': {
            'creatorUsername': new_owner,
            'createdBy':       new_owner,
            'updatedAt':       datetime.utcnow(),
        }}
    )
    # Promote new owner's membership record
    _db.community_group_members.update_one(
        {'username': new_owner, 'groupId': group_id},
        {'$set': {'isAdmin': True, 'isModerator': True}}
    )
    # Demote previous owner's membership record
    _db.community_group_members.update_one(
        {'username': username, 'groupId': group_id},
        {'$set': {'isAdmin': False, 'isModerator': False}}
    )

    updated = _db.community_groups.find_one({'_id': oid})
    return jsonify({'transferred': True, 'group': _group_to_dict(updated)}), 200

# ============================================================================
# SESSION BOOKING SYSTEM  (v2.0)
# ============================================================================
# Data model: one `community_sessions` document per slot per day per group.
# Sessions are pre-seeded 7 days ahead on the first GET — no booking required
# to see the schedule.
#
# Speaker model:
#   session.speakers = [{username, displayName, bookedAt}, ...]
#   Up to MAX_SPEAKERS_PER_SESSION (5) speakers per slot.
#   Only booked speakers can post .messages.
#   Any group member can join as a listener and post .responses on messages.
#
# Embedded message model:
#   session.messages = [
#     { id, username, displayName, content, timestamp, isCrisis,
#       responses: [{id, username, displayName, content, timestamp}] }
#   ]
#
# Session status is computed CLIENT-SIDE from startTime/endTime + date.
# The backend `status` field is only written as an admin-override.
#
# Routes:
#   GET    /api/community/groups/<id>/sessions                                 — week schedule
#   POST   /api/community/groups/<id>/sessions                                 — creator: schedule new session
#   POST   /api/community/groups/<id>/sessions/<sid>/book                     — book speaker slot
#   DELETE /api/community/groups/<id>/sessions/<sid>/book                     — cancel booking
#   GET    /api/community/groups/<id>/sessions/<sid>                          — full session + messages
#   PATCH  /api/community/groups/<id>/sessions/<sid>                          — creator: edit timing / start now
#   DELETE /api/community/groups/<id>/sessions/<sid>                          — creator: delete session
#   POST   /api/community/groups/<id>/sessions/<sid>/messages                 — speaker posts share
#   POST   /api/community/groups/<id>/sessions/<sid>/messages/<mid>/responses — listener responds
#   PATCH  /api/community/groups/<id>/sessions/<sid>/status                   — admin override
# ============================================================================


# ── Helpers ───────────────────────────────────────────────────────────────────

def _ensure_sessions_for_group(group_id, days=7):
    """
    Idempotently create session slot documents for the next `days` days.
    Called on every GET /sessions so the schedule always exists.

    FIX: Previously this checked existence using only the 'dateStr' field.
    Documents inserted before 'dateStr' was added had no such field, so
    find_one returned None and duplicate inserts were attempted. Combined
    with a missing unique index (caused by the single-try-block bug in
    create_community_indexes), this left stale/duplicate sessions in the
    collection that the date-range query could no longer match.

    This version:
      1. Deletes any session slots whose date is strictly before today
         (stale slots serve no purpose and block correct re-seeding).
      2. Checks slot existence by BOTH dateStr AND slotIndex so it works
         regardless of whether old documents have the dateStr field.
      3. Falls back to checking by the 'date' datetime field alone when
         the dateStr-based check finds nothing, to handle legacy docs.
    """
    from pymongo.errors import DuplicateKeyError

    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    # ── Step 1: purge stale slots (date < today) ──────────────────────────────
    # These are sessions from previous days that are now in the past.
    # Leaving them creates false "already exists" hits that prevent today's
    # slots from being seeded when the unique index is not yet in place.
    try:
        result = _db.community_sessions.delete_many({
            'groupId': group_id,
            'date':    {'$lt': today},
        })
        if result.deleted_count:
            print(f'[community] 🧹 Removed {result.deleted_count} stale session slots for group {group_id}')
    except Exception as exc:
        print(f'[community] ⚠️  Could not purge stale sessions: {exc}')

    # ── Step 1b: backfill slotIndex for creator sessions ─────────────────────
    # Creator sessions inserted before the fix had no slotIndex, which causes
    # DuplicateKeyError on the sparse unique index (groupId, dateStr, slotIndex)
    # when trying to create a second creator session on the same date.
    try:
        orphans = list(_db.community_sessions.find({
            'groupId':          group_id,
            'isCreatorSession': True,
            '$or': [
                {'slotIndex': {'$exists': False}},
                {'slotIndex': None},
            ],
        }))
        for i, orphan in enumerate(orphans):
            _db.community_sessions.update_one(
                {'_id': orphan['_id']},
                {'$set': {'slotIndex': 1000 + i}}
            )
        if orphans:
            print(f'[community] 🔧 Backfilled slotIndex for {len(orphans)} creator session(s) in group {group_id}')
    except Exception as exc:
        print(f'[community] ⚠️  Could not backfill creator session slotIndex: {exc}')

    # ── Step 2: seed missing slots for the next `days` days ──────────────────
    end     = today + timedelta(days=days)
    created = 0
    for i in range(days):
        day        = today + timedelta(days=i)
        is_weekend = day.weekday() >= 5
        slots      = WEEKEND_SLOTS if is_weekend else WEEKDAY_SLOTS
        date_str   = day.strftime('%Y-%m-%d')

        for slot in slots:
            # Primary check: by dateStr string + slotIndex (fast, index-backed)
            exists = _db.community_sessions.find_one({
                'groupId':   group_id,
                'dateStr':   date_str,
                'slotIndex': slot['index'],
            })
            if not exists:
                # Fallback: check by date datetime + slotIndex for legacy docs
                # that were inserted before the dateStr field was introduced.
                exists = _db.community_sessions.find_one({
                    'groupId':   group_id,
                    'date':      day,
                    'slotIndex': slot['index'],
                })

            if exists:
                # Slot already present — backfill dateStr if missing
                if not exists.get('dateStr'):
                    _db.community_sessions.update_one(
                        {'_id': exists['_id']},
                        {'$set': {'dateStr': date_str}}
                    )
                continue   # slot is present and up-to-date

            try:
                _db.community_sessions.insert_one({
                    'groupId':             group_id,
                    'date':                day,
                    'dateStr':             date_str,
                    'dayType':             'weekend' if is_weekend else 'weekday',
                    'slotIndex':           slot['index'],
                    'label':               slot['label'],
                    'startTime':           slot['start'],
                    'endTime':             slot['end'],
                    'speakers':            [],
                    'status':              'open',
                    'messages':            [],
                    'reactions':           {},
                    'currentSpeakerIndex': 0,
                    'turnStartTime':       None,
                    'turnDuration':        180000,
                    'createdAt':           datetime.utcnow(),
                })
                created += 1
            except DuplicateKeyError:
                pass   # concurrent request already inserted this slot
            except Exception as exc:
                print(f'[community] ⚠️  Failed to create session slot '
                      f'group={group_id} date={date_str} slot={slot["index"]}: {exc}')

    if created:
        print(f'[community] ✅ Created {created} session slots for group {group_id}')


def _session_to_dict(s, requesting_username=''):
    """Convert a MongoDB session document to a JSON-safe dict."""
    s = dict(s)
    s['id'] = str(s.pop('_id'))
    if isinstance(s.get('date'), datetime):
        s['date'] = int(s['date'].timestamp() * 1000)
    if isinstance(s.get('createdAt'), datetime):
        s['createdAt'] = int(s['createdAt'].timestamp() * 1000)
    if isinstance(s.get('updatedAt'), datetime):
        s['updatedAt'] = int(s['updatedAt'].timestamp() * 1000)
    for sp in s.get('speakers', []):
        if isinstance(sp.get('bookedAt'), datetime):
            sp['bookedAt'] = int(sp['bookedAt'].timestamp() * 1000)
    for msg in s.get('messages', []):
        if isinstance(msg.get('timestamp'), datetime):
            msg['timestamp'] = int(msg['timestamp'].timestamp() * 1000)
        for r in msg.get('responses', []):
            if isinstance(r.get('timestamp'), datetime):
                r['timestamp'] = int(r['timestamp'].timestamp() * 1000)

    speakers = s.get('speakers', [])
    s['isSpeaker']    = requesting_username in [sp['username'] for sp in speakers]
    s['speakerCount'] = len(speakers)
    _max_sp           = int(s.get('maxSpeakers') or MAX_SPEAKERS_PER_SESSION)
    s['isFull']       = len(speakers) >= _max_sp
    s['maxSpeakers']  = _max_sp
    s['reactions']    = s.get('reactions', {})

    # Turn management (pass through to frontend)
    s.setdefault('currentSpeakerIndex', 0)
    s.setdefault('turnDuration', 180000)
    tst = s.get('turnStartTime')
    if isinstance(tst, datetime):
        s['turnStartTime'] = int(tst.timestamp() * 1000)
    elif tst is None:
        s['turnStartTime'] = 0

    # Session report (if generated)
    report = s.get('report')
    if report and isinstance(report.get('generatedAt'), datetime):
        report['generatedAt'] = int(report['generatedAt'].timestamp() * 1000)
    rga = s.get('reportGeneratedAt')
    if isinstance(rga, datetime):
        s['reportGeneratedAt'] = int(rga.timestamp() * 1000)
    if isinstance(s.get('endedAt'), datetime):
        s['endedAt'] = int(s['endedAt'].timestamp() * 1000)
    s['hasReport'] = bool(report)

    return s


# ── GET /api/community/groups/<group_id>/sessions ─────────────────────────────
@community_bp.route('/api/community/groups/<group_id>/sessions', methods=['GET'])
@require_auth
def get_group_sessions(group_id):
    """
    Return a flat list of session slots for the next 7 days.
    Slots are lazily created on the first call for each group.
    Members only.
    Response: { sessions: [...], groupId }
    """
    username = _authed_username() or request.args.get('username', '')

    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    g = _db.community_groups.find_one({'_id': oid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    if not _db.community_group_members.find_one({'username': username, 'groupId': group_id}):
        return jsonify({'error': 'Members only — join the group to view sessions'}), 403

    # Lazily seed any missing slots for the next 7 days
    _ensure_sessions_for_group(group_id, days=7)

    today     = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    # Build a set of dateStr values for the next 7 days (e.g. '2026-03-23')
    # and query by string rather than by datetime range. String comparison is
    # simpler, always correct regardless of timezone drift, and works for both
    # new documents (have dateStr) and legacy documents (backfilled above).
    date_strs = [(today + timedelta(days=i)).strftime('%Y-%m-%d') for i in range(7)]

    cursor = _db.community_sessions.find(
        {'groupId': group_id, 'dateStr': {'$in': date_strs}}
    ).sort([('dateStr', 1), ('slotIndex', 1)])

    sessions = [_session_to_dict(s, username) for s in cursor]
    return jsonify({'sessions': sessions, 'groupId': group_id}), 200


# ── POST /api/community/groups/<group_id>/sessions/<session_id>/book ──────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>/book',
    methods=['POST'],
)
@require_auth
def book_session(group_id, session_id):
    """
    Book a speaker slot in a session.
    The requesting user is added to session.speakers.
    Max MAX_SPEAKERS_PER_SESSION (5) speakers per slot.
    Body: { username, displayName? }
    Response: { session }
    """
    data         = request.get_json() or {}
    username     = _authed_username() or data.get('username', '').strip()
    display_name = _sanitize(data.get('displayName', username))

    if not username:
        return jsonify({'error': 'username is required'}), 400

    if _is_banned(username):
        return jsonify({'error': 'BANNED', 'message': 'Your account is restricted.'}), 403

    if not _db.community_group_members.find_one({'username': username, 'groupId': group_id}):
        return jsonify({'error': 'You must be a member to book a session'}), 403

    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    session = _db.community_sessions.find_one({'_id': sid, 'groupId': group_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    if session.get('status') in ('ended', 'cancelled'):
        return jsonify({'error': 'This session has already ended or was cancelled'}), 400

    speakers = session.get('speakers', [])

    if any(sp['username'] == username for sp in speakers):
        return jsonify({'error': 'You have already booked this session'}), 400

    session_max = int(session.get('maxSpeakers') or MAX_SPEAKERS_PER_SESSION)
    if len(speakers) >= session_max:
        return jsonify({'error': f'Session is full ({session_max} speakers max)'}), 400

    new_speaker = {
        'username':    username,
        'displayName': display_name,
        'bookedAt':    datetime.utcnow(),
    }
    new_count  = len(speakers) + 1
    new_status = 'full' if new_count >= session_max else 'open'

    _db.community_sessions.update_one(
        {'_id': sid},
        {'$push': {'speakers': new_speaker},
         '$set':  {'status': new_status, 'updatedAt': datetime.utcnow()}}
    )
    updated = _db.community_sessions.find_one({'_id': sid})
    return jsonify({'session': _session_to_dict(updated, username)}), 200


# ── DELETE /api/community/groups/<group_id>/sessions/<session_id>/book ─────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>/book',
    methods=['DELETE'],
)
@require_auth
def cancel_booking(group_id, session_id):
    """
    Cancel a speaker booking.
    Blocked if status is 'live', 'ended', or 'cancelled'.
    Body: { username? }
    Response: { session }
    """
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    session = _db.community_sessions.find_one({'_id': sid, 'groupId': group_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    if session.get('status') in ('live', 'ended', 'cancelled'):
        return jsonify({'error': 'Cannot cancel a session that has already started or ended'}), 400

    remaining  = [sp for sp in session.get('speakers', []) if sp['username'] != username]
    session_max = int(session.get('maxSpeakers') or MAX_SPEAKERS_PER_SESSION)
    new_status = 'full' if len(remaining) >= session_max else 'open'

    _db.community_sessions.update_one(
        {'_id': sid},
        {'$set': {'speakers': remaining, 'status': new_status, 'updatedAt': datetime.utcnow()}}
    )
    updated = _db.community_sessions.find_one({'_id': sid})
    return jsonify({'session': _session_to_dict(updated, username)}), 200


# ── GET /api/community/groups/<group_id>/sessions/<session_id> ─────────────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>',
    methods=['GET'],
)
@require_auth
def get_session(group_id, session_id):
    """
    Fetch a single session with all embedded messages and responses.
    Members only.
    Response: { session }
    """
    username = _authed_username() or request.args.get('username', '')

    if not _db.community_group_members.find_one({'username': username, 'groupId': group_id}):
        return jsonify({'error': 'You must be a member to view this session'}), 403

    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    session = _db.community_sessions.find_one({'_id': sid, 'groupId': group_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    return jsonify({'session': _session_to_dict(session, username)}), 200


# ── POST /api/community/groups/<group_id>/sessions/<session_id>/messages ───────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>/messages',
    methods=['POST'],
)
@require_auth
def post_session_message(group_id, session_id):
    """
    Booked speakers post their problem/share here.
    Non-speakers (listeners) cannot call this endpoint — they use /responses.
    Content is Ollama-moderated.
    Body: { username, displayName?, content }
    Response: { message }
    """
    data         = request.get_json() or {}
    username     = _authed_username() or data.get('username', '').strip()
    display_name = _sanitize(data.get('displayName', username))
    content      = _sanitize(data.get('content', ''))

    if not content:
        return jsonify({'error': 'Content is required'}), 400
    if len(content) > MAX_SESSION_MSG_LEN:
        return jsonify({'error': f'Message exceeds {MAX_SESSION_MSG_LEN} characters'}), 400

    if not _check_rate_limit(f'sess_msg:{username}', max_calls=10, window=60):
        return jsonify({'error': 'RATE_LIMITED', 'message': 'Too many messages — please slow down.'}), 429

    if _is_banned(username):
        return jsonify({'error': 'BANNED'}), 403

    if not _db.community_group_members.find_one({'username': username, 'groupId': group_id}):
        return jsonify({'error': 'You must be a member to post in this session'}), 403

    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    session = _db.community_sessions.find_one({'_id': sid, 'groupId': group_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    if session.get('status') in ('ended', 'cancelled'):
        return jsonify({'error': 'This session has ended'}), 400

    # Only booked speakers may post top-level messages
    if not any(sp['username'] == username for sp in session.get('speakers', [])):
        return jsonify({'error': 'Only booked speakers can post messages in a session'}), 403

    mod = _moderate_with_ollama(content)
    if not mod['isSafe']:
        _ban_user(username, mod['reason'], mod['severity'])
        return jsonify({
            'error':    'MODERATED',
            'severity': mod['severity'],
            'reason':   mod['reason'],
            'category': mod['category'],
        }), 422

    message = {
        'id':          str(uuid.uuid4()),
        'username':    username,
        'displayName': display_name,
        'content':     content,
        'timestamp':   datetime.utcnow(),
        'isCrisis':    mod.get('isCrisis', False),
        'responses':   [],
    }

    _db.community_sessions.update_one(
        {'_id': sid},
        {'$push': {'messages': message}, '$set': {'updatedAt': datetime.utcnow()}}
    )

    message['timestamp'] = int(message['timestamp'].timestamp() * 1000)
    return jsonify({'message': message}), 201


# ── POST …/sessions/<session_id>/messages/<message_id>/responses ───────────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>/messages/<message_id>/responses',
    methods=['POST'],
)
@require_auth
def post_session_response(group_id, session_id, message_id):
    """
    Any group member (speaker OR listener) responds to a specific speaker share.
    Responses are supportive and are Ollama-moderated.
    Body: { username, displayName?, content }
    Response: { response }
    """
    data         = request.get_json() or {}
    username     = _authed_username() or data.get('username', '').strip()
    display_name = _sanitize(data.get('displayName', username))
    content      = _sanitize(data.get('content', ''))

    if not content:
        return jsonify({'error': 'Response content is required'}), 400
    if len(content) > MAX_SUPPORT_MSG_LEN:
        return jsonify({'error': f'Response exceeds {MAX_SUPPORT_MSG_LEN} characters'}), 400

    if not _check_rate_limit(f'sess_resp:{username}', max_calls=20, window=60):
        return jsonify({'error': 'RATE_LIMITED', 'message': 'Too many responses — please slow down.'}), 429

    if _is_banned(username):
        return jsonify({'error': 'BANNED'}), 403

    if not _db.community_group_members.find_one({'username': username, 'groupId': group_id}):
        return jsonify({'error': 'You must be a member to respond'}), 403

    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    session = _db.community_sessions.find_one({'_id': sid, 'groupId': group_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    if session.get('status') in ('ended', 'cancelled'):
        return jsonify({'error': 'This session has ended'}), 400

    # Confirm the target message exists
    target_msg = next(
        (m for m in session.get('messages', []) if m.get('id') == message_id),
        None,
    )
    if not target_msg:
        return jsonify({'error': 'Message not found in this session'}), 404

    mod = _moderate_with_ollama(content)
    if not mod['isSafe']:
        _ban_user(username, mod['reason'], mod['severity'])
        return jsonify({
            'error':    'MODERATED',
            'severity': mod['severity'],
            'reason':   mod['reason'],
        }), 422

    response_obj = {
        'id':          str(uuid.uuid4()),
        'username':    username,
        'displayName': display_name,
        'content':     content,
        'timestamp':   datetime.utcnow(),
    }

    _db.community_sessions.update_one(
        {'_id': sid, 'messages.id': message_id},
        {'$push': {'messages.$.responses': response_obj},
         '$set':  {'updatedAt': datetime.utcnow()}}
    )

    response_obj['timestamp'] = int(response_obj['timestamp'].timestamp() * 1000)
    return jsonify({'response': response_obj}), 201


# ── PATCH …/sessions/<session_id>/status — admin manual override ───────────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>/status',
    methods=['PATCH'],
)
@require_auth
def update_session_status(group_id, session_id):
    """
    Admin: manually force session status.
    Requires X-Admin-Secret header.
    Valid values: 'open', 'full', 'live', 'ended', 'cancelled'
    Body: { status }
    Response: { session }
    """
    if not _check_admin():
        return jsonify({'error': 'Forbidden'}), 403

    data   = request.get_json() or {}
    status = data.get('status', '')
    if status not in ('open', 'full', 'live', 'ended', 'cancelled'):
        return jsonify({'error': "status must be one of: open, full, live, ended, cancelled"}), 400

    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    result = _db.community_sessions.update_one(
        {'_id': sid, 'groupId': group_id},
        {'$set': {'status': status, 'updatedAt': datetime.utcnow()}}
    )
    if result.matched_count == 0:
        return jsonify({'error': 'Session not found'}), 404

    updated = _db.community_sessions.find_one({'_id': sid})
    return jsonify({'session': _session_to_dict(updated)}), 200

# ── POST …/sessions/<session_id>/reactions ──────────────────────────────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>/reactions',
    methods=['POST'],
)
@require_auth
def post_session_reaction(group_id, session_id):
    """
    Send a reaction during a live session.
    Reactions are lightweight counters — no moderation needed.
    Body: { username, reaction }
    Valid reactions: support, hug, relate, strength, listen
    Response: { reactions: { support: 3, hug: 1, ... } }
    """
    VALID_REACTIONS = {'support', 'hug', 'relate', 'strength', 'listen'}

    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()
    reaction = data.get('reaction', '').strip()

    if not username:
        return jsonify({'error': 'username is required'}), 400

    if reaction not in VALID_REACTIONS:
        return jsonify({
            'error': f'Invalid reaction. Must be one of: {", ".join(sorted(VALID_REACTIONS))}'
        }), 400

    if not _check_rate_limit(f'sess_react:{username}', max_calls=30, window=60):
        return jsonify({'error': 'RATE_LIMITED'}), 429

    if not _db.community_group_members.find_one({'username': username, 'groupId': group_id}):
        return jsonify({'error': 'Members only'}), 403

    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    session = _db.community_sessions.find_one({'_id': sid, 'groupId': group_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    # Increment the reaction counter atomically
    _db.community_sessions.update_one(
        {'_id': sid, 'groupId': group_id},
        {
            '$inc': {f'reactions.{reaction}': 1},
            '$set': {'updatedAt': datetime.utcnow()},
        }
    )

    updated = _db.community_sessions.find_one({'_id': sid})
    return jsonify({'reactions': updated.get('reactions', {})}), 200


# ── POST …/sessions/<session_id>/pass-mic — speaker passes turn ──────────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>/pass-mic',
    methods=['POST'],
)
@require_auth
def pass_mic(group_id, session_id):
    """
    Current speaker voluntarily ends their turn and passes to the next speaker.
    Advances currentSpeakerIndex by 1 and resets turnStartTime.
    If the last speaker passes, the session ends and a report is generated.

    Body: { username }
    Response: { session }
    """
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    if not username:
        return jsonify({'error': 'username is required'}), 400

    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    session = _db.community_sessions.find_one({'_id': sid, 'groupId': group_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    speakers    = session.get('speakers', [])
    current_idx = session.get('currentSpeakerIndex', 0)

    # Verify the requester IS the current speaker
    if current_idx >= len(speakers):
        return jsonify({'error': 'No current speaker — session may have ended'}), 400

    if speakers[current_idx].get('username') != username:
        return jsonify({'error': 'Only the current speaker can pass the mic'}), 403

    # Advance to next speaker
    next_idx = current_idx + 1
    updates  = {
        'currentSpeakerIndex': next_idx,
        'turnStartTime':       datetime.utcnow(),
        'updatedAt':           datetime.utcnow(),
    }

    # If we've gone past the last speaker, end the session & trigger report
    if next_idx >= len(speakers):
        updates['status']       = 'ended'
        updates['actualEndTime'] = datetime.utcnow().strftime('%H:%M')
        updates['endedAt']       = datetime.utcnow()
        # Set endTime if it was open-ended
        if not session.get('endTime'):
            updates['endTime'] = updates['actualEndTime']

    _db.community_sessions.update_one(
        {'_id': sid, 'groupId': group_id},
        {'$set': updates}
    )

    # Generate report when session ends
    if next_idx >= len(speakers):
        try:
            ended_session = _db.community_sessions.find_one({'_id': sid})
            if ended_session:
                _generate_session_report(ended_session)
        except Exception as e:
            print(f'[community] Report generation failed (non-blocking): {e}')

    updated = _db.community_sessions.find_one({'_id': sid})
    return jsonify({'session': _session_to_dict(updated, username)}), 200


# ── GET …/sessions/<session_id>/report — retrieve generated report ────────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>/report',
    methods=['GET'],
)
@require_auth
def get_session_report(group_id, session_id):
    """
    Retrieve the AI-generated session report.
    Only available for ended sessions that have a report.
    If no report exists yet and the session is ended, triggers generation on demand.

    Response: { report: { title, summary, minutesOfMeeting, ... }, session }
    """
    username = _authed_username() or request.args.get('username', '')

    if not _db.community_group_members.find_one({'username': username, 'groupId': group_id}):
        return jsonify({'error': 'Members only'}), 403

    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    session = _db.community_sessions.find_one({'_id': sid, 'groupId': group_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    report = session.get('report')

    # If session is ended but no report exists, generate on demand
    if not report and session.get('status') == 'ended':
        try:
            report = _generate_session_report(session)
        except Exception as e:
            print(f'[community] On-demand report generation failed: {e}')
            return jsonify({'error': 'Report generation failed. Please try again.'}), 500

    if not report:
        return jsonify({
            'error': 'No report available',
            'reason': 'Session has not ended yet' if session.get('status') != 'ended' else 'Report not generated',
        }), 404

    # Convert generatedAt if needed
    if isinstance(report.get('generatedAt'), datetime):
        report['generatedAt'] = int(report['generatedAt'].timestamp() * 1000)

    return jsonify({
        'report':  report,
        'session': _session_to_dict(dict(session), username),
    }), 200


# ── POST /api/community/groups/<group_id>/sessions ────────────────────────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions',
    methods=['POST'],
)
@require_auth
def create_session(group_id):
    """
    Group creator schedules a new session for any future date/time.
    Sessions are open-ended by default — the creator ends them manually.

    Body: { username, dateStr, startTime, endTime?, maxSpeakers? }
      dateStr     — 'YYYY-MM-DD'  (must be today or future)
      startTime   — 'HH:MM' 24-hour
      endTime     — 'HH:MM' 24-hour  (optional — omit for open-ended session)
      maxSpeakers — integer 1–20 (default 5)

    Response: { session }
    """
    from pymongo.errors import DuplicateKeyError

    data         = request.get_json() or {}
    username     = _authed_username() or data.get('username', '').strip()
    date_str     = _sanitize(data.get('dateStr', '')).strip()
    start_time   = _sanitize(data.get('startTime', '')).strip()
    end_time     = _sanitize(data.get('endTime', '')).strip() or None  # None = open-ended
    max_speakers = data.get('maxSpeakers', MAX_SPEAKERS_PER_SESSION)

    # ── Validation ────────────────────────────────────────────────────────────
    if not username:
        return jsonify({'error': 'username is required'}), 400

    if not date_str or not start_time:
        return jsonify({'error': 'dateStr and startTime are required'}), 400

    # Validate date format
    try:
        session_date = datetime.strptime(date_str, '%Y-%m-%d')
    except ValueError:
        return jsonify({'error': 'dateStr must be YYYY-MM-DD format'}), 400

    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    if session_date < today:
        return jsonify({'error': 'dateStr must be today or a future date'}), 400

    # Validate time format (HH:MM)
    import re as _re_local
    time_pattern = r'^\d{2}:\d{2}$'
    if not _re_local.match(time_pattern, start_time):
        return jsonify({'error': 'startTime must be HH:MM format'}), 400

    if end_time:
        if not _re_local.match(time_pattern, end_time):
            return jsonify({'error': 'endTime must be HH:MM format'}), 400
        if end_time <= start_time:
            return jsonify({'error': 'endTime must be after startTime'}), 400

    try:
        max_speakers = max(1, min(20, int(max_speakers)))
    except (ValueError, TypeError):
        max_speakers = MAX_SPEAKERS_PER_SESSION

    # ── Authorization ─────────────────────────────────────────────────────────
    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    g = _db.community_groups.find_one({'_id': oid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    if g.get('creatorUsername') != username:
        return jsonify({'error': 'Only the group creator can schedule sessions'}), 403

    # ── Insert ────────────────────────────────────────────────────────────────
    # MongoDB compound sparse indexes only skip documents where ALL indexed
    # fields are missing. Since groupId and dateStr are always present, a
    # missing slotIndex is treated as null — and two null values for the same
    # (groupId, dateStr) pair trigger DuplicateKeyError.
    #
    # Fix: give creator sessions a unique slotIndex starting at 1000 (seeded
    # slots use 0–3) so they never collide with each other or with auto-seeded
    # sessions.
    existing_creator_count = _db.community_sessions.count_documents({
        'groupId':          group_id,
        'dateStr':          date_str,
        'isCreatorSession': True,
    })
    creator_slot_index = 1000 + existing_creator_count

    session_doc = {
        'groupId':             group_id,
        'date':                session_date,
        'dateStr':             date_str,
        'dayType':             'creator',
        'slotIndex':           creator_slot_index,
        'label':               'Creator Session',
        'startTime':           start_time,
        'endTime':             end_time,
        'maxSpeakers':         max_speakers,
        'speakers':            [],
        'status':              'open',
        'messages':            [],
        'reactions':           {},
        'currentSpeakerIndex': 0,
        'turnStartTime':       None,
        'turnDuration':        180000,
        'createdBy':           username,
        'isCreatorSession':    True,
        'createdAt':           datetime.utcnow(),
    }

    try:
        result = _db.community_sessions.insert_one(session_doc)
    except DuplicateKeyError:
        # Retry with a higher slotIndex in case of race condition
        creator_slot_index += 1
        session_doc['slotIndex'] = creator_slot_index
        try:
            result = _db.community_sessions.insert_one(session_doc)
        except DuplicateKeyError:
            return jsonify({'error': 'A session already exists for this exact time. Try a different time.'}), 409
    except Exception as exc:
        return jsonify({'error': f'Could not create session: {exc}'}), 500

    session_doc['_id'] = result.inserted_id
    return jsonify({'session': _session_to_dict(session_doc, username)}), 201


# ── PATCH /api/community/groups/<group_id>/sessions/<session_id> ──────────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>',
    methods=['PATCH'],
)
@require_auth
def update_session(group_id, session_id):
    """
    Group creator updates an existing session's timing, max speakers, or
    live status (Start Now).

    Accepted body fields (all optional — only provided fields are updated):
      username     — required for auth
      dateStr      — 'YYYY-MM-DD'
      startTime    — 'HH:MM'
      endTime      — 'HH:MM'
      maxSpeakers  — integer 1–20
      status       — 'live' | 'open' | 'ended' | 'cancelled'

    Response: { session }
    """
    import re as _re_local

    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    if not username:
        return jsonify({'error': 'username is required'}), 400

    # ── Fetch group and check creator ─────────────────────────────────────────
    try:
        goid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    g = _db.community_groups.find_one({'_id': goid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    if g.get('creatorUsername') != username:
        return jsonify({'error': 'Only the group creator can edit sessions'}), 403

    # ── Fetch session ─────────────────────────────────────────────────────────
    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    session = _db.community_sessions.find_one({'_id': sid, 'groupId': group_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    # ── Build update payload ──────────────────────────────────────────────────
    updates = {}

    if 'dateStr' in data:
        date_str = _sanitize(str(data['dateStr'])).strip()
        try:
            session_date = datetime.strptime(date_str, '%Y-%m-%d')
            updates['dateStr'] = date_str
            updates['date']    = session_date
        except ValueError:
            return jsonify({'error': 'dateStr must be YYYY-MM-DD format'}), 400

    if 'startTime' in data:
        st = _sanitize(str(data['startTime'])).strip()
        if not _re_local.match(r'^\d{2}:\d{2}$', st):
            return jsonify({'error': 'startTime must be HH:MM format'}), 400
        updates['startTime'] = st

    if 'endTime' in data:
        et = _sanitize(str(data['endTime'])).strip()
        if et:  # non-empty string = set a specific end time
            if not _re_local.match(r'^\d{2}:\d{2}$', et):
                return jsonify({'error': 'endTime must be HH:MM format'}), 400
            updates['endTime'] = et
        else:
            updates['endTime'] = None  # explicitly clear → open-ended

    # Cross-validate start/end only when both are present
    effective_start = updates.get('startTime', session.get('startTime', '00:00'))
    effective_end   = updates.get('endTime',   session.get('endTime'))
    if effective_end and effective_end <= effective_start:
        return jsonify({'error': 'endTime must be after startTime'}), 400

    if 'maxSpeakers' in data:
        try:
            updates['maxSpeakers'] = max(1, min(20, int(data['maxSpeakers'])))
        except (ValueError, TypeError):
            return jsonify({'error': 'maxSpeakers must be an integer between 1 and 20'}), 400

    if 'status' in data:
        valid_statuses = {'open', 'full', 'live', 'ended', 'cancelled'}
        st = str(data['status']).strip().lower()
        if st not in valid_statuses:
            return jsonify({'error': f"status must be one of: {', '.join(sorted(valid_statuses))}"}), 400
        updates['status'] = st

    if not updates:
        return jsonify({'error': 'No valid fields provided to update'}), 400

    updates['updatedAt'] = datetime.utcnow()

    _db.community_sessions.update_one(
        {'_id': sid, 'groupId': group_id},
        {'$set': updates},
    )

    updated = _db.community_sessions.find_one({'_id': sid})

    # Trigger report generation when session is ended via creator PATCH
    if updates.get('status') == 'ended' and updated:
        # Record the actual end time for open-ended sessions
        actual_end = datetime.utcnow().strftime('%H:%M')
        _db.community_sessions.update_one(
            {'_id': sid},
            {'$set': {
                'endTime':       updated.get('endTime') or actual_end,
                'actualEndTime': actual_end,
                'endedAt':       datetime.utcnow(),
            }}
        )
        try:
            ended_session = _db.community_sessions.find_one({'_id': sid})
            _generate_session_report(ended_session)
            # Re-fetch to include the report in the response
            updated = _db.community_sessions.find_one({'_id': sid})
        except Exception as e:
            print(f'[community] Report generation after manual end failed (non-blocking): {e}')
            updated = _db.community_sessions.find_one({'_id': sid})

    return jsonify({'session': _session_to_dict(updated, username)}), 200



# ── DELETE /api/community/groups/<group_id>/sessions/<session_id> ─────────────
@community_bp.route(
    '/api/community/groups/<group_id>/sessions/<session_id>',
    methods=['DELETE'],
)
@require_auth
def delete_session(group_id, session_id):
    """
    Group creator permanently removes a session.
    Live sessions cannot be deleted (must be ended first).

    Body: { username }
    Response: { deleted: true, id: '<session_id>' }
    """
    data     = request.get_json() or {}
    username = _authed_username() or data.get('username', '').strip()

    if not username:
        return jsonify({'error': 'username is required'}), 400

    # ── Authorization ─────────────────────────────────────────────────────────
    try:
        goid = ObjectId(group_id)
    except Exception:
        return jsonify({'error': 'Invalid group id'}), 400

    g = _db.community_groups.find_one({'_id': goid, 'isActive': True})
    if not g:
        return jsonify({'error': 'Group not found'}), 404

    if g.get('creatorUsername') != username:
        return jsonify({'error': 'Only the group creator can delete sessions'}), 403

    # ── Fetch session ─────────────────────────────────────────────────────────
    try:
        sid = ObjectId(session_id)
    except Exception:
        return jsonify({'error': 'Invalid session id'}), 400

    session = _db.community_sessions.find_one({'_id': sid, 'groupId': group_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    # Block deletion of a currently live session
    if session.get('status') == 'live':
        return jsonify({'error': 'Cannot delete a live session. End it first.'}), 400

    _db.community_sessions.delete_one({'_id': sid, 'groupId': group_id})
    return jsonify({'deleted': True, 'id': session_id}), 200