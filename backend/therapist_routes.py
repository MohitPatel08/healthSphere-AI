"""
therapist_routes.py — HealthSphere TherapistConnect Backend
============================================================
Professional therapist directory, booking, and review module.

Collections (all prefixed with 'th_' to avoid collision):
  th_therapists       — therapist profiles (credentials, specialties, pricing, location)
  th_availability     — weekly recurring slots + date-specific overrides
  th_bookings         — all appointments (online video / clinic visit)
  th_reviews          — user reviews + ratings per therapist
  th_reports          — flagged reviews or therapist misconduct reports

Register in main.py:
    from therapist_routes import therapist_bp, init_therapist, create_therapist_indexes, seed_demo_therapists
    app.register_blueprint(therapist_bp)
    init_therapist(mongo.db)
    create_therapist_indexes()
    seed_demo_therapists()   # optional — seeds sample therapists for dev
"""

from flask import Blueprint, request, jsonify
from datetime import datetime, timedelta
from bson import ObjectId
from collections import defaultdict
from functools import wraps
import html as _html
import re as _re
import os
import time
import uuid
import math
import json as _json
import requests as _requests

try:
    from dotenv import load_dotenv as _load_dotenv
    _load_dotenv(override=False)
except ImportError:
    pass

# ── Blueprint ─────────────────────────────────────────────────────────────────
therapist_bp = Blueprint('therapist', __name__)

_db = None


def init_therapist(db):
    """Call from main.py after creating the PyMongo db object."""
    global _db
    _db = db


# ── Config ────────────────────────────────────────────────────────────────────
ADMIN_SECRET = os.getenv('COMMUNITY_ADMIN_SECRET', 'admin-secret-change-me')
ADMIN_USERNAME = os.getenv('ADMIN_USERNAME', 'admin')
ADMIN_PASSWORD = os.getenv('ADMIN_PASSWORD', 'admin123')

VALID_SPECIALTIES = {
    'anxiety', 'depression', 'ptsd', 'ocd', 'adhd', 'bipolar',
    'eating_disorders', 'grief', 'relationships', 'family',
    'addiction', 'trauma', 'stress', 'anger_management',
    'self_esteem', 'lgbtq', 'child_adolescent', 'couples',
    'sleep_disorders', 'chronic_illness', 'workplace', 'general',
}

VALID_APPROACHES = {
    'cbt', 'dbt', 'psychodynamic', 'humanistic', 'emdr',
    'mindfulness', 'act', 'solution_focused', 'art_therapy',
    'play_therapy', 'ifs', 'gestalt', 'narrative', 'integrative',
}

VALID_SESSION_TYPES = {'online', 'clinic', 'both'}
VALID_BOOKING_STATUS = {'pending', 'confirmed', 'completed', 'cancelled', 'no_show'}
VALID_DAYS = {'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'}

MAX_BIO_LEN = 2000
MAX_REVIEW_LEN = 1000
MIN_SESSION_DURATION = 30   # minutes
MAX_SESSION_DURATION = 120  # minutes

# ── Ollama AI Report ─────────────────────────────────────────────────────
OLLAMA_API_URL = os.getenv('OLLAMA_API_URL', 'http://localhost:11434/api/generate')
OLLAMA_MODEL   = os.getenv('OLLAMA_MODEL', 'llama3')

# ── Rate limiter ──────────────────────────────────────────────────────────────
_rate_store = defaultdict(list)


def _check_rate_limit(key, max_calls=10, window=60):
    now = time.time()
    calls = [t for t in _rate_store[key] if now - t < window]
    if len(calls) >= max_calls:
        return False
    calls.append(now)
    _rate_store[key] = calls
    return True


# ── Input sanitisation ────────────────────────────────────────────────────────
def _sanitize(text):
    if not isinstance(text, str):
        return ''
    text = _html.unescape(text)
    text = _re.sub(r'<[^>]+>', '', text)
    return text.strip()


def _check_admin():
    return request.headers.get('X-Admin-Secret', '') == ADMIN_SECRET


# ══════════════════════════════════════════════════════════════════════════════
# INDEXES
# ══════════════════════════════════════════════════════════════════════════════
def create_therapist_indexes():
    """Create MongoDB indexes — idempotent, safe on every restart."""
    if _db is None:
        return
    try:
        _db.th_therapists.create_index('username', unique=True)
        _db.th_therapists.create_index('email', unique=True)
        _db.th_therapists.create_index([('location.city', 1)])
        _db.th_therapists.create_index([('location.state', 1)])
        _db.th_therapists.create_index([('location.country', 1)])
        _db.th_therapists.create_index([('specialties', 1)])
        _db.th_therapists.create_index([('session_types', 1)])
        _db.th_therapists.create_index([('is_verified', 1), ('is_active', 1)])
        _db.th_therapists.create_index([('avg_rating', -1)])
        _db.th_therapists.create_index([('price_per_session', 1)])
        _db.th_therapists.create_index([
            ('is_active', 1), ('is_verified', 1),
            ('specialties', 1), ('location.city', 1),
        ])

        _db.th_bookings.create_index([('patient_username', 1), ('date', -1)])
        _db.th_bookings.create_index([('therapist_id', 1), ('date', 1)])
        _db.th_bookings.create_index([('status', 1)])
        _db.th_bookings.create_index('booking_id', unique=True)

        _db.th_reviews.create_index([('therapist_id', 1), ('created_at', -1)])
        _db.th_reviews.create_index([('reviewer_username', 1)])
        _db.th_reviews.create_index([('therapist_id', 1), ('reviewer_username', 1)], unique=True)

        _db.th_availability.create_index([('therapist_id', 1)], unique=True)

        _db.th_sessions.create_index('booking_id', unique=True)
        _db.th_sessions.create_index([('therapist_id', 1), ('status', 1)])
        _db.th_sessions.create_index([('patient_username', 1)])
        _db.th_session_messages.create_index([('booking_id', 1), ('timestamp', 1)])
        _db.th_session_notes.create_index([('booking_id', 1)])
        _db.th_session_notes.create_index([('therapist_id', 1)])
        _db.th_session_reports.create_index('booking_id', unique=True)
        _db.th_session_reports.create_index([('therapist_id', 1)])
        _db.th_session_reports.create_index([('patient_username', 1), ('status', 1)])

        print('[therapist] ✅ Indexes created')
    except Exception as e:
        print(f'[therapist] ⚠️  Index creation error: {e}')


# ══════════════════════════════════════════════════════════════════════════════
# SEED DATA — Demo therapists for development
# ══════════════════════════════════════════════════════════════════════════════
def seed_demo_therapists():
    """Insert demo therapist profiles if collection is empty. Idempotent."""
    if _db is None or _db.th_therapists.count_documents({}) > 0:
        return

    from werkzeug.security import generate_password_hash

    demos = [
        {
            'username': 'dr_sharma',
            'email': 'sharma@healthsphere.dev',
            'password_hash': generate_password_hash('demo1234'),
            'full_name': 'Dr. Priya Sharma',
            'title': 'Clinical Psychologist',
            'license_number': 'PSY-MH-2019-4521',
            'license_state': 'Maharashtra',
            'years_experience': 8,
            'education': 'Ph.D. Clinical Psychology, NIMHANS Bangalore',
            'bio': 'I specialize in helping young adults navigate anxiety, career stress, and relationship challenges. My approach combines CBT with mindfulness to build lasting resilience. I believe therapy should feel like a safe, judgment-free conversation.',
            'specialties': ['anxiety', 'depression', 'stress', 'relationships', 'workplace'],
            'approaches': ['cbt', 'mindfulness', 'act'],
            'languages': ['English', 'Hindi', 'Marathi'],
            'session_types': 'both',
            'price_per_session': 1500,
            'currency': 'INR',
            'session_duration': 50,
            'location': {
                'clinic_name': 'MindWell Clinic',
                'address': '402, Harmony Tower, Bandra West',
                'city': 'Mumbai',
                'state': 'Maharashtra',
                'country': 'India',
                'pincode': '400050',
            },
            'phone': '+91 98765 43210',
            'profile_image': '',
            'is_verified': True,
            'is_active': True,
            'accepts_insurance': True,
            'insurance_providers': ['Star Health', 'ICICI Lombard', 'Max Bupa'],
            'avg_rating': 4.8,
            'total_reviews': 47,
            'total_sessions': 312,
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow(),
        },
        {
            'username': 'dr_patel',
            'email': 'patel@healthsphere.dev',
            'password_hash': generate_password_hash('demo1234'),
            'full_name': 'Dr. Arjun Patel',
            'title': 'Psychiatrist & Psychotherapist',
            'license_number': 'PSY-GJ-2016-1187',
            'license_state': 'Gujarat',
            'years_experience': 12,
            'education': 'M.D. Psychiatry, AIIMS Delhi; M.Phil Clinical Psychology',
            'bio': 'With over a decade of experience, I work with individuals dealing with trauma, PTSD, and severe anxiety disorders. I use a combination of EMDR and psychodynamic therapy to help people reclaim their lives from past experiences.',
            'specialties': ['ptsd', 'trauma', 'anxiety', 'depression', 'bipolar', 'ocd'],
            'approaches': ['emdr', 'psychodynamic', 'cbt', 'dbt'],
            'languages': ['English', 'Hindi', 'Gujarati'],
            'session_types': 'both',
            'price_per_session': 2000,
            'currency': 'INR',
            'session_duration': 60,
            'location': {
                'clinic_name': 'Serenity Mind Center',
                'address': '12, Navrangpura Main Road',
                'city': 'Ahmedabad',
                'state': 'Gujarat',
                'country': 'India',
                'pincode': '380009',
            },
            'phone': '+91 98765 11111',
            'profile_image': '',
            'is_verified': True,
            'is_active': True,
            'accepts_insurance': True,
            'insurance_providers': ['Star Health', 'Bajaj Allianz'],
            'avg_rating': 4.9,
            'total_reviews': 89,
            'total_sessions': 640,
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow(),
        },
        {
            'username': 'dr_nair',
            'email': 'nair@healthsphere.dev',
            'password_hash': generate_password_hash('demo1234'),
            'full_name': 'Dr. Meera Nair',
            'title': 'Counseling Psychologist',
            'license_number': 'PSY-KA-2020-7782',
            'license_state': 'Karnataka',
            'years_experience': 5,
            'education': 'M.Sc. Counseling Psychology, Christ University',
            'bio': 'I am passionate about helping teenagers and young adults find their footing. Whether it is exam anxiety, identity struggles, or social media overwhelm, I provide a warm, non-judgmental space for growth.',
            'specialties': ['child_adolescent', 'anxiety', 'self_esteem', 'lgbtq', 'stress'],
            'approaches': ['humanistic', 'solution_focused', 'art_therapy', 'narrative'],
            'languages': ['English', 'Hindi', 'Kannada', 'Malayalam'],
            'session_types': 'online',
            'price_per_session': 1000,
            'currency': 'INR',
            'session_duration': 50,
            'location': {
                'clinic_name': '',
                'address': '',
                'city': 'Bangalore',
                'state': 'Karnataka',
                'country': 'India',
                'pincode': '560001',
            },
            'phone': '+91 98765 22222',
            'profile_image': '',
            'is_verified': True,
            'is_active': True,
            'accepts_insurance': False,
            'insurance_providers': [],
            'avg_rating': 4.6,
            'total_reviews': 28,
            'total_sessions': 156,
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow(),
        },
        {
            'username': 'dr_kapoor',
            'email': 'kapoor@healthsphere.dev',
            'password_hash': generate_password_hash('demo1234'),
            'full_name': 'Dr. Vikram Kapoor',
            'title': 'Family & Couples Therapist',
            'license_number': 'PSY-DL-2014-3390',
            'license_state': 'Delhi',
            'years_experience': 14,
            'education': 'Ph.D. Family Therapy, Tata Institute of Social Sciences',
            'bio': 'Relationships are the core of mental health. I specialize in couples therapy, family conflict resolution, and helping individuals navigate grief and loss. My integrative approach draws on decades of research in attachment theory.',
            'specialties': ['couples', 'family', 'grief', 'relationships', 'anger_management'],
            'approaches': ['integrative', 'psychodynamic', 'ifs', 'gestalt'],
            'languages': ['English', 'Hindi', 'Punjabi'],
            'session_types': 'clinic',
            'price_per_session': 2500,
            'currency': 'INR',
            'session_duration': 60,
            'location': {
                'clinic_name': 'Kapoor Family Wellness',
                'address': '78, Defence Colony, Block C',
                'city': 'New Delhi',
                'state': 'Delhi',
                'country': 'India',
                'pincode': '110024',
            },
            'phone': '+91 98765 33333',
            'profile_image': '',
            'is_verified': True,
            'is_active': True,
            'accepts_insurance': True,
            'insurance_providers': ['HDFC Ergo', 'Max Bupa', 'Cigna TTK'],
            'avg_rating': 4.7,
            'total_reviews': 63,
            'total_sessions': 890,
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow(),
        },
    ]

    # Seed default availability for each therapist
    for t in demos:
        result = _db.th_therapists.insert_one(t)
        tid = result.inserted_id

        # Default availability: Mon-Fri 10am-12pm + 2pm-5pm, Sat 10am-1pm
        slots = {
            'monday':    [{'start': '10:00', 'end': '12:00'}, {'start': '14:00', 'end': '17:00'}],
            'tuesday':   [{'start': '10:00', 'end': '12:00'}, {'start': '14:00', 'end': '17:00'}],
            'wednesday': [{'start': '10:00', 'end': '12:00'}, {'start': '14:00', 'end': '17:00'}],
            'thursday':  [{'start': '10:00', 'end': '12:00'}, {'start': '14:00', 'end': '17:00'}],
            'friday':    [{'start': '10:00', 'end': '12:00'}, {'start': '14:00', 'end': '17:00'}],
            'saturday':  [{'start': '10:00', 'end': '13:00'}],
            'sunday':    [],
        }
        _db.th_availability.insert_one({
            'therapist_id': tid,
            'weekly_slots': slots,
            'date_overrides': {},  # e.g. '2025-01-15': [] means unavailable that day
            'updated_at': datetime.utcnow(),
        })

    print(f'[therapist] ✅ Seeded {len(demos)} demo therapists with availability')


# ══════════════════════════════════════════════════════════════════════════════
# HELPER FUNCTIONS
# ══════════════════════════════════════════════════════════════════════════════
def _therapist_to_dict(t):
    """Convert MongoDB therapist document to JSON-safe dict."""
    if not t:
        return None
    return {
        'id': str(t['_id']),
        'username': t.get('username', ''),
        'full_name': t.get('full_name', ''),
        'title': t.get('title', ''),
        'license_number': t.get('license_number', ''),
        'license_state': t.get('license_state', ''),
        'years_experience': t.get('years_experience', 0),
        'education': t.get('education', ''),
        'bio': t.get('bio', ''),
        'specialties': t.get('specialties', []),
        'approaches': t.get('approaches', []),
        'languages': t.get('languages', []),
        'session_types': t.get('session_types', 'online'),
        'price_per_session': t.get('price_per_session', 0),
        'currency': t.get('currency', 'INR'),
        'session_duration': t.get('session_duration', 50),
        'location': t.get('location', {}),
        'phone': t.get('phone', ''),
        'profile_image': t.get('profile_image', ''),
        'is_verified': t.get('is_verified', False),
        'is_active': t.get('is_active', True),
        'accepts_insurance': t.get('accepts_insurance', False),
        'insurance_providers': t.get('insurance_providers', []),
        'avg_rating': t.get('avg_rating', 0),
        'total_reviews': t.get('total_reviews', 0),
        'total_sessions': t.get('total_sessions', 0),
        'created_at': t.get('created_at', datetime.utcnow()).isoformat(),
    }


def _booking_to_dict(b):
    """Convert MongoDB booking document to JSON-safe dict."""
    if not b:
        return None
    return {
        'id': str(b['_id']),
        'booking_id': b.get('booking_id', ''),
        'therapist_id': str(b.get('therapist_id', '')),
        'therapist_name': b.get('therapist_name', ''),
        'therapist_title': b.get('therapist_title', ''),
        'patient_username': b.get('patient_username', ''),
        'patient_name': b.get('patient_name', ''),
        'session_type': b.get('session_type', 'online'),
        'date': b.get('date', ''),
        'start_time': b.get('start_time', ''),
        'end_time': b.get('end_time', ''),
        'duration': b.get('duration', 50),
        'price': b.get('price', 0),
        'currency': b.get('currency', 'INR'),
        'status': b.get('status', 'pending'),
        'notes': b.get('notes', ''),
        'meeting_link': b.get('meeting_link', ''),
        'clinic_address': b.get('clinic_address', ''),
        'created_at': b.get('created_at', datetime.utcnow()).isoformat(),
        'updated_at': b.get('updated_at', datetime.utcnow()).isoformat(),
    }


def _generate_time_slots(start_str, end_str, duration_minutes):
    """Generate individual bookable slots from a time range."""
    slots = []
    sh, sm = map(int, start_str.split(':'))
    eh, em = map(int, end_str.split(':'))
    start = sh * 60 + sm
    end = eh * 60 + em
    while start + duration_minutes <= end:
        s_h, s_m = divmod(start, 60)
        e_h, e_m = divmod(start + duration_minutes, 60)
        slots.append({
            'start': f'{s_h:02d}:{s_m:02d}',
            'end': f'{e_h:02d}:{e_m:02d}',
        })
        start += duration_minutes
    return slots


# ══════════════════════════════════════════════════════════════════════════════
# ROUTES — THERAPIST REGISTRATION & PROFILE
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/therapists/signup', methods=['POST'])
def therapist_signup():
    """Register a new therapist account."""
    data = request.get_json(silent=True) or {}

    required = ['username', 'email', 'password', 'full_name', 'title',
                'license_number', 'license_state']
    for field in required:
        if not data.get(field, '').strip():
            return jsonify({'error': f'{field} is required'}), 400

    username = _sanitize(data['username']).lower()
    email = _sanitize(data['email']).lower()

    if len(username) < 3:
        return jsonify({'error': 'Username must be at least 3 characters'}), 400
    if not _re.match(r'^[a-zA-Z0-9_]+$', username):
        return jsonify({'error': 'Username can only contain letters, numbers, underscores'}), 400
    if not _re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email):
        return jsonify({'error': 'Invalid email address'}), 400

    # Check uniqueness
    if _db.th_therapists.find_one({'username': username}):
        return jsonify({'error': 'Username already taken'}), 409
    if _db.th_therapists.find_one({'email': email}):
        return jsonify({'error': 'Email already registered'}), 409

    from werkzeug.security import generate_password_hash

    specialties = [s for s in data.get('specialties', []) if s in VALID_SPECIALTIES]
    approaches = [a for a in data.get('approaches', []) if a in VALID_APPROACHES]
    session_types = data.get('session_types', 'online')
    if session_types not in VALID_SESSION_TYPES:
        session_types = 'online'

    location = data.get('location', {})

    therapist = {
        'username': username,
        'email': email,
        'password_hash': generate_password_hash(data['password']),
        'full_name': _sanitize(data['full_name']),
        'title': _sanitize(data['title']),
        'license_number': _sanitize(data['license_number']),
        'license_state': _sanitize(data['license_state']),
        'years_experience': int(data.get('years_experience', 0)),
        'education': _sanitize(data.get('education', '')),
        'bio': _sanitize(data.get('bio', ''))[:MAX_BIO_LEN],
        'specialties': specialties,
        'approaches': approaches,
        'languages': data.get('languages', ['English']),
        'session_types': session_types,
        'price_per_session': max(0, int(data.get('price_per_session', 0))),
        'currency': data.get('currency', 'INR'),
        'session_duration': max(MIN_SESSION_DURATION, min(MAX_SESSION_DURATION, int(data.get('session_duration', 50)))),
        'location': {
            'clinic_name': _sanitize(location.get('clinic_name', '')),
            'address': _sanitize(location.get('address', '')),
            'city': _sanitize(location.get('city', '')),
            'state': _sanitize(location.get('state', '')),
            'country': _sanitize(location.get('country', 'India')),
            'pincode': _sanitize(location.get('pincode', '')),
        },
        'phone': _sanitize(data.get('phone', '')),
        'profile_image': '',
        'is_verified': False,   # requires admin approval
        'is_active': True,
        'accepts_insurance': bool(data.get('accepts_insurance', False)),
        'insurance_providers': data.get('insurance_providers', []),
        'avg_rating': 0,
        'total_reviews': 0,
        'total_sessions': 0,
        'created_at': datetime.utcnow(),
        'updated_at': datetime.utcnow(),
    }

    result = _db.th_therapists.insert_one(therapist)
    tid = result.inserted_id

    # Create default empty availability
    _db.th_availability.insert_one({
        'therapist_id': tid,
        'weekly_slots': {d: [] for d in VALID_DAYS},
        'date_overrides': {},
        'updated_at': datetime.utcnow(),
    })

    return jsonify({
        'message': 'Therapist account created successfully. Pending verification.',
        'therapist_id': str(tid),
    }), 201


@therapist_bp.route('/api/therapists/login', methods=['POST'])
def therapist_login():
    """Authenticate therapist."""
    data = request.get_json(silent=True) or {}
    username = _sanitize(data.get('username', '')).lower()
    password = data.get('password', '')

    if not username or not password:
        return jsonify({'error': 'Username and password required'}), 400

    therapist = _db.th_therapists.find_one({'username': username})
    if not therapist:
        return jsonify({'error': 'Invalid credentials'}), 401

    from werkzeug.security import check_password_hash
    if not check_password_hash(therapist['password_hash'], password):
        return jsonify({'error': 'Invalid credentials'}), 401

    if not therapist.get('is_active', True):
        return jsonify({'error': 'Your account has been deactivated. Please contact support.'}), 403

    if not therapist.get('is_verified', False):
        return jsonify({'error': 'Your account is pending admin approval. You will be able to log in once approved.'}), 403

    return jsonify({
        'message': 'Login successful',
        'therapist': _therapist_to_dict(therapist),
    })


@therapist_bp.route('/api/therapists/<therapist_id>/profile', methods=['PUT'])
def update_therapist_profile(therapist_id):
    """Update therapist profile fields."""
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    data = request.get_json(silent=True) or {}
    update = {'updated_at': datetime.utcnow()}

    updatable_fields = [
        'full_name', 'title', 'education', 'bio', 'phone',
        'session_types', 'price_per_session', 'session_duration',
        'currency', 'accepts_insurance', 'profile_image',
    ]

    for field in updatable_fields:
        if field in data:
            val = data[field]
            if isinstance(val, str):
                val = _sanitize(val)
            if field == 'bio':
                val = val[:MAX_BIO_LEN]
            if field == 'session_types' and val not in VALID_SESSION_TYPES:
                continue
            if field == 'price_per_session':
                val = max(0, int(val))
            if field == 'session_duration':
                val = max(MIN_SESSION_DURATION, min(MAX_SESSION_DURATION, int(val)))
            update[field] = val

    if 'specialties' in data:
        update['specialties'] = [s for s in data['specialties'] if s in VALID_SPECIALTIES]
    if 'approaches' in data:
        update['approaches'] = [a for a in data['approaches'] if a in VALID_APPROACHES]
    if 'languages' in data:
        update['languages'] = [_sanitize(l) for l in data['languages'] if l.strip()]
    if 'insurance_providers' in data:
        update['insurance_providers'] = [_sanitize(p) for p in data['insurance_providers']]
    if 'location' in data:
        loc = data['location']
        update['location'] = {
            'clinic_name': _sanitize(loc.get('clinic_name', '')),
            'address': _sanitize(loc.get('address', '')),
            'city': _sanitize(loc.get('city', '')),
            'state': _sanitize(loc.get('state', '')),
            'country': _sanitize(loc.get('country', 'India')),
            'pincode': _sanitize(loc.get('pincode', '')),
        }

    result = _db.th_therapists.update_one({'_id': tid}, {'$set': update})
    if result.matched_count == 0:
        return jsonify({'error': 'Therapist not found'}), 404

    updated = _db.th_therapists.find_one({'_id': tid})
    return jsonify({'therapist': _therapist_to_dict(updated)})


# ══════════════════════════════════════════════════════════════════════════════
# ROUTES — BROWSE & SEARCH THERAPISTS
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/therapists', methods=['GET'])
def list_therapists():
    """
    Browse/search therapists with filtering.
    Query params:
      specialty, approach, city, state, country,
      session_type (online/clinic/both),
      min_price, max_price, min_rating,
      language, insurance, verified_only,
      sort (rating/price_asc/price_desc/experience),
      q (text search in name/bio),
      page, limit
    """
    query = {'is_active': True}

    # Filters
    specialty = request.args.get('specialty', '').strip()
    if specialty and specialty in VALID_SPECIALTIES:
        query['specialties'] = specialty

    approach = request.args.get('approach', '').strip()
    if approach and approach in VALID_APPROACHES:
        query['approaches'] = approach

    city = request.args.get('city', '').strip()
    if city:
        query['location.city'] = {'$regex': city, '$options': 'i'}

    state = request.args.get('state', '').strip()
    if state:
        query['location.state'] = {'$regex': state, '$options': 'i'}

    country = request.args.get('country', '').strip()
    if country:
        query['location.country'] = {'$regex': country, '$options': 'i'}

    session_type = request.args.get('session_type', '').strip()
    if session_type in ('online', 'clinic'):
        query['session_types'] = {'$in': [session_type, 'both']}

    min_price = request.args.get('min_price', type=int)
    max_price = request.args.get('max_price', type=int)
    if min_price is not None or max_price is not None:
        price_q = {}
        if min_price is not None:
            price_q['$gte'] = min_price
        if max_price is not None:
            price_q['$lte'] = max_price
        query['price_per_session'] = price_q

    min_rating = request.args.get('min_rating', type=float)
    if min_rating is not None:
        query['avg_rating'] = {'$gte': min_rating}

    language = request.args.get('language', '').strip()
    if language:
        query['languages'] = {'$regex': language, '$options': 'i'}

    insurance = request.args.get('insurance', '').strip()
    if insurance:
        query['accepts_insurance'] = True
        query['insurance_providers'] = {'$regex': insurance, '$options': 'i'}

    verified_only = request.args.get('verified_only', '').lower()
    if verified_only == 'true':
        query['is_verified'] = True

    # Text search in name and bio
    q = request.args.get('q', '').strip()
    if q:
        query['$or'] = [
            {'full_name': {'$regex': q, '$options': 'i'}},
            {'bio': {'$regex': q, '$options': 'i'}},
            {'title': {'$regex': q, '$options': 'i'}},
        ]

    # Sorting
    sort_by = request.args.get('sort', 'rating')
    sort_map = {
        'rating': [('avg_rating', -1), ('total_reviews', -1)],
        'price_asc': [('price_per_session', 1)],
        'price_desc': [('price_per_session', -1)],
        'experience': [('years_experience', -1)],
        'reviews': [('total_reviews', -1)],
    }
    sort_order = sort_map.get(sort_by, sort_map['rating'])

    # Pagination
    page = max(1, request.args.get('page', 1, type=int))
    limit = min(50, max(1, request.args.get('limit', 20, type=int)))
    skip = (page - 1) * limit

    total = _db.th_therapists.count_documents(query)
    therapists = list(_db.th_therapists.find(query).sort(sort_order).skip(skip).limit(limit))

    return jsonify({
        'therapists': [_therapist_to_dict(t) for t in therapists],
        'total': total,
        'page': page,
        'pages': math.ceil(total / limit) if total > 0 else 1,
    })


@therapist_bp.route('/api/therapists/<therapist_id>', methods=['GET'])
def get_therapist(therapist_id):
    """Get a single therapist's full profile."""
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    therapist = _db.th_therapists.find_one({'_id': tid, 'is_active': True})
    if not therapist:
        return jsonify({'error': 'Therapist not found'}), 404

    return jsonify({'therapist': _therapist_to_dict(therapist)})


# ══════════════════════════════════════════════════════════════════════════════
# ROUTES — AVAILABILITY
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/therapists/<therapist_id>/availability', methods=['GET'])
def get_availability(therapist_id):
    """Get therapist's available slots for a specific date or week."""
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    therapist = _db.th_therapists.find_one({'_id': tid})
    if not therapist:
        return jsonify({'error': 'Therapist not found'}), 404

    avail = _db.th_availability.find_one({'therapist_id': tid})
    if not avail:
        return jsonify({'weekly_slots': {}, 'available_slots': []})

    date_str = request.args.get('date', '')

    if date_str:
        # Return specific slots for a given date, minus already booked
        try:
            date_obj = datetime.strptime(date_str, '%Y-%m-%d')
        except ValueError:
            return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400

        day_name = date_obj.strftime('%A').lower()
        duration = therapist.get('session_duration', 50)

        # Check date-specific overrides first
        overrides = avail.get('date_overrides', {})
        if date_str in overrides:
            day_ranges = overrides[date_str]
        else:
            day_ranges = avail.get('weekly_slots', {}).get(day_name, [])

        # Generate all possible slots
        all_slots = []
        for r in day_ranges:
            all_slots.extend(_generate_time_slots(r['start'], r['end'], duration))

        # Remove already booked slots
        existing = list(_db.th_bookings.find({
            'therapist_id': tid,
            'date': date_str,
            'status': {'$in': ['pending', 'confirmed']},
        }))
        booked_times = {b['start_time'] for b in existing}
        available = [s for s in all_slots if s['start'] not in booked_times]

        return jsonify({
            'date': date_str,
            'day': day_name,
            'available_slots': available,
            'total_slots': len(all_slots),
            'booked_count': len(booked_times),
        })

    # No date specified: return full weekly schedule
    return jsonify({
        'weekly_slots': avail.get('weekly_slots', {}),
        'date_overrides': avail.get('date_overrides', {}),
    })


@therapist_bp.route('/api/therapists/<therapist_id>/availability', methods=['PUT'])
def update_availability(therapist_id):
    """
    Update therapist's availability (therapist-only action).
    Body: { weekly_slots: {...}, date_overrides: {...} }
    """
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    data = request.get_json(silent=True) or {}
    update = {'updated_at': datetime.utcnow()}

    if 'weekly_slots' in data:
        ws = data['weekly_slots']
        clean_ws = {}
        for day in VALID_DAYS:
            if day in ws:
                clean_ws[day] = [
                    {'start': s.get('start', ''), 'end': s.get('end', '')}
                    for s in ws[day] if s.get('start') and s.get('end')
                ]
            else:
                clean_ws[day] = []
        update['weekly_slots'] = clean_ws

    if 'date_overrides' in data:
        update['date_overrides'] = data['date_overrides']

    _db.th_availability.update_one(
        {'therapist_id': tid},
        {'$set': update},
        upsert=True
    )

    return jsonify({'message': 'Availability updated'})


# ══════════════════════════════════════════════════════════════════════════════
# ROUTES — BOOKINGS
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/therapists/<therapist_id>/book', methods=['POST'])
def book_session(therapist_id):
    """
    Book a session with a therapist.
    Body: {
      username, patient_name, session_type ('online'|'clinic'),
      date ('YYYY-MM-DD'), start_time ('HH:MM'), notes
    }
    """
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    data = request.get_json(silent=True) or {}
    username = _sanitize(data.get('username', ''))
    patient_name = _sanitize(data.get('patient_name', username))
    session_type = data.get('session_type', 'online')
    date_str = data.get('date', '')
    start_time = data.get('start_time', '')
    notes = _sanitize(data.get('notes', ''))[:500]

    if not username:
        return jsonify({'error': 'Username is required'}), 400
    if session_type not in ('online', 'clinic'):
        return jsonify({'error': 'Invalid session type'}), 400
    if not date_str or not start_time:
        return jsonify({'error': 'Date and start time required'}), 400

    # Rate limit
    if not _check_rate_limit(f'book:{username}', max_calls=5, window=300):
        return jsonify({'error': 'Too many booking attempts. Please try later.'}), 429

    # Validate therapist exists
    therapist = _db.th_therapists.find_one({'_id': tid, 'is_active': True})
    if not therapist:
        return jsonify({'error': 'Therapist not found'}), 404

    # Check session type compatibility
    t_types = therapist.get('session_types', 'online')
    if session_type == 'clinic' and t_types == 'online':
        return jsonify({'error': 'This therapist only offers online sessions'}), 400
    if session_type == 'online' and t_types == 'clinic':
        return jsonify({'error': 'This therapist only offers clinic visits'}), 400

    # Validate date is in the future
    try:
        date_obj = datetime.strptime(date_str, '%Y-%m-%d')
    except ValueError:
        return jsonify({'error': 'Invalid date format'}), 400

    if date_obj.date() < datetime.utcnow().date():
        return jsonify({'error': 'Cannot book in the past'}), 400

    # Check slot is available
    duration = therapist.get('session_duration', 50)
    sh, sm = map(int, start_time.split(':'))
    end_minutes = sh * 60 + sm + duration
    end_h, end_m = divmod(end_minutes, 60)
    end_time = f'{end_h:02d}:{end_m:02d}'

    # Check no existing booking at this time
    existing = _db.th_bookings.find_one({
        'therapist_id': tid,
        'date': date_str,
        'start_time': start_time,
        'status': {'$in': ['pending', 'confirmed']},
    })
    if existing:
        return jsonify({'error': 'This time slot is already booked'}), 409

    # Check user doesn't have a conflicting booking
    user_conflict = _db.th_bookings.find_one({
        'patient_username': username,
        'date': date_str,
        'start_time': start_time,
        'status': {'$in': ['pending', 'confirmed']},
    })
    if user_conflict:
        return jsonify({'error': 'You already have a booking at this time'}), 409

    booking_id = f'HS-{uuid.uuid4().hex[:8].upper()}'
    meeting_link = f'https://meet.healthsphere.app/{booking_id}' if session_type == 'online' else ''

    booking = {
        'booking_id': booking_id,
        'therapist_id': tid,
        'therapist_name': therapist['full_name'],
        'therapist_title': therapist.get('title', ''),
        'patient_username': username,
        'patient_name': patient_name,
        'session_type': session_type,
        'date': date_str,
        'start_time': start_time,
        'end_time': end_time,
        'duration': duration,
        'price': therapist.get('price_per_session', 0),
        'currency': therapist.get('currency', 'INR'),
        'status': 'confirmed',
        'notes': notes,
        'meeting_link': meeting_link,
        'clinic_address': therapist.get('location', {}).get('address', '') if session_type == 'clinic' else '',
        'created_at': datetime.utcnow(),
        'updated_at': datetime.utcnow(),
    }

    _db.th_bookings.insert_one(booking)

    return jsonify({
        'message': 'Session booked successfully!',
        'booking': _booking_to_dict(booking),
    }), 201


@therapist_bp.route('/api/therapists/bookings/<username>', methods=['GET'])
def get_user_bookings(username):
    """Get all bookings for a user (patient)."""
    username = _sanitize(username)
    status = request.args.get('status', '')

    query = {'patient_username': username}
    if status and status in VALID_BOOKING_STATUS:
        query['status'] = status

    bookings = list(_db.th_bookings.find(query).sort('date', -1).limit(100))
    return jsonify({
        'bookings': [_booking_to_dict(b) for b in bookings],
    })


@therapist_bp.route('/api/therapists/bookings/therapist/<therapist_id>', methods=['GET'])
def get_therapist_bookings(therapist_id):
    """Get all bookings for a therapist."""
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    status = request.args.get('status', '')
    query = {'therapist_id': tid}
    if status and status in VALID_BOOKING_STATUS:
        query['status'] = status

    bookings = list(_db.th_bookings.find(query).sort('date', -1).limit(200))
    return jsonify({
        'bookings': [_booking_to_dict(b) for b in bookings],
    })


@therapist_bp.route('/api/therapists/bookings/<booking_id>/cancel', methods=['PUT'])
def cancel_booking(booking_id):
    """Cancel a booking (by patient or therapist)."""
    data = request.get_json(silent=True) or {}
    username = _sanitize(data.get('username', ''))
    reason = _sanitize(data.get('reason', ''))[:300]

    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    if booking['status'] in ('cancelled', 'completed'):
        return jsonify({'error': f'Booking is already {booking["status"]}'}), 400

    _db.th_bookings.update_one(
        {'booking_id': booking_id},
        {'$set': {
            'status': 'cancelled',
            'cancel_reason': reason,
            'cancelled_by': username,
            'updated_at': datetime.utcnow(),
        }}
    )

    return jsonify({'message': 'Booking cancelled successfully'})


@therapist_bp.route('/api/therapists/bookings/<booking_id>/status', methods=['PUT'])
def update_booking_status(booking_id):
    """Update booking status (therapist action: confirm, complete, no_show)."""
    data = request.get_json(silent=True) or {}
    new_status = data.get('status', '')

    if new_status not in VALID_BOOKING_STATUS:
        return jsonify({'error': 'Invalid status'}), 400

    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    _db.th_bookings.update_one(
        {'booking_id': booking_id},
        {'$set': {
            'status': new_status,
            'updated_at': datetime.utcnow(),
        }}
    )

    # Increment total_sessions on completion
    if new_status == 'completed':
        _db.th_therapists.update_one(
            {'_id': booking['therapist_id']},
            {'$inc': {'total_sessions': 1}}
        )

    return jsonify({'message': f'Booking status updated to {new_status}'})


# ══════════════════════════════════════════════════════════════════════════════
# ROUTES — REVIEWS
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/therapists/<therapist_id>/reviews', methods=['POST'])
def submit_review(therapist_id):
    """
    Submit a review for a therapist.
    Body: { username, rating (1-5), title, content, is_anonymous }
    Users can only review a therapist once.
    """
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    data = request.get_json(silent=True) or {}
    username = _sanitize(data.get('username', ''))
    rating = data.get('rating', 0)
    title = _sanitize(data.get('title', ''))[:100]
    content = _sanitize(data.get('content', ''))[:MAX_REVIEW_LEN]
    is_anonymous = bool(data.get('is_anonymous', False))

    if not username:
        return jsonify({'error': 'Username is required'}), 400
    if not isinstance(rating, (int, float)) or rating < 1 or rating > 5:
        return jsonify({'error': 'Rating must be between 1 and 5'}), 400
    if not content:
        return jsonify({'error': 'Review content is required'}), 400

    # Rate limit
    if not _check_rate_limit(f'review:{username}', max_calls=3, window=300):
        return jsonify({'error': 'Too many review submissions. Please wait.'}), 429

    # Check therapist exists
    therapist = _db.th_therapists.find_one({'_id': tid})
    if not therapist:
        return jsonify({'error': 'Therapist not found'}), 404

    # Check user had a completed session with this therapist
    had_session = _db.th_bookings.find_one({
        'therapist_id': tid,
        'patient_username': username,
        'status': 'completed',
    })
    if not had_session:
        return jsonify({'error': 'You can only review therapists after a completed session'}), 403

    # Check duplicate review
    existing = _db.th_reviews.find_one({
        'therapist_id': tid,
        'reviewer_username': username,
    })
    if existing:
        return jsonify({'error': 'You have already reviewed this therapist'}), 409

    review = {
        'therapist_id': tid,
        'reviewer_username': username,
        'rating': round(rating, 1),
        'title': title,
        'content': content,
        'is_anonymous': is_anonymous,
        'is_flagged': False,
        'helpful_count': 0,
        'created_at': datetime.utcnow(),
    }

    _db.th_reviews.insert_one(review)

    # Recalculate average rating
    all_reviews = list(_db.th_reviews.find({'therapist_id': tid}))
    if all_reviews:
        avg = sum(r['rating'] for r in all_reviews) / len(all_reviews)
        _db.th_therapists.update_one({'_id': tid}, {'$set': {
            'avg_rating': round(avg, 2),
            'total_reviews': len(all_reviews),
        }})

    return jsonify({'message': 'Review submitted successfully'}), 201


@therapist_bp.route('/api/therapists/<therapist_id>/reviews', methods=['GET'])
def get_reviews(therapist_id):
    """Get all reviews for a therapist."""
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    page = max(1, request.args.get('page', 1, type=int))
    limit = min(50, max(1, request.args.get('limit', 20, type=int)))
    skip = (page - 1) * limit

    sort_by = request.args.get('sort', 'recent')
    sort_order = [('created_at', -1)] if sort_by == 'recent' else [('rating', -1)]

    total = _db.th_reviews.count_documents({'therapist_id': tid, 'is_flagged': False})
    reviews = list(_db.th_reviews.find(
        {'therapist_id': tid, 'is_flagged': False}
    ).sort(sort_order).skip(skip).limit(limit))

    result = []
    for r in reviews:
        result.append({
            'id': str(r['_id']),
            'reviewer': 'Anonymous' if r.get('is_anonymous') else r.get('reviewer_username', ''),
            'rating': r.get('rating', 0),
            'title': r.get('title', ''),
            'content': r.get('content', ''),
            'helpful_count': r.get('helpful_count', 0),
            'created_at': r.get('created_at', datetime.utcnow()).isoformat(),
        })

    # Rating distribution
    pipeline = [
        {'$match': {'therapist_id': tid, 'is_flagged': False}},
        {'$group': {'_id': {'$floor': '$rating'}, 'count': {'$sum': 1}}},
    ]
    dist_raw = list(_db.th_reviews.aggregate(pipeline))
    distribution = {int(d['_id']): d['count'] for d in dist_raw}

    return jsonify({
        'reviews': result,
        'total': total,
        'page': page,
        'pages': math.ceil(total / limit) if total > 0 else 1,
        'distribution': distribution,
    })


@therapist_bp.route('/api/therapists/<therapist_id>/reviews/<review_id>/helpful', methods=['POST'])
def mark_review_helpful(therapist_id, review_id):
    """Mark a review as helpful."""
    try:
        rid = ObjectId(review_id)
    except Exception:
        return jsonify({'error': 'Invalid review ID'}), 400

    _db.th_reviews.update_one({'_id': rid}, {'$inc': {'helpful_count': 1}})
    return jsonify({'message': 'Marked as helpful'})


# ══════════════════════════════════════════════════════════════════════════════
# ROUTES — ADMIN
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/therapists/<therapist_id>/verify', methods=['PUT'])
def verify_therapist(therapist_id):
    """Admin: verify a therapist's credentials."""
    if not _check_admin():
        return jsonify({'error': 'Admin access required'}), 403

    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    _db.th_therapists.update_one({'_id': tid}, {'$set': {
        'is_verified': True,
        'verified_at': datetime.utcnow(),
        'updated_at': datetime.utcnow(),
    }})

    return jsonify({'message': 'Therapist verified successfully'})


@therapist_bp.route('/api/therapists/<therapist_id>/deactivate', methods=['PUT'])
def deactivate_therapist(therapist_id):
    """Admin: deactivate a therapist profile."""
    if not _check_admin():
        return jsonify({'error': 'Admin access required'}), 403

    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    _db.th_therapists.update_one({'_id': tid}, {'$set': {
        'is_active': False,
        'updated_at': datetime.utcnow(),
    }})

    return jsonify({'message': 'Therapist deactivated'})


@therapist_bp.route('/api/admin/login', methods=['POST'])
def admin_login():
    """Authenticate admin user."""
    data = request.get_json(silent=True) or {}
    username = data.get('username', '').strip()
    password = data.get('password', '')

    if not username or not password:
        return jsonify({'error': 'Username and password required'}), 400

    if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
        return jsonify({
            'message': 'Admin login successful',
            'admin': {
                'username': ADMIN_USERNAME,
                'role': 'admin',
            }
        })
    return jsonify({'error': 'Invalid admin credentials'}), 401


@therapist_bp.route('/api/admin/dashboard', methods=['GET'])
def admin_dashboard():
    """Admin dashboard with key metrics."""
    if not _check_admin():
        return jsonify({'error': 'Admin access required'}), 403

    total = _db.th_therapists.count_documents({'is_active': True})
    pending = _db.th_therapists.count_documents({'is_active': True, 'is_verified': False})
    verified = _db.th_therapists.count_documents({'is_active': True, 'is_verified': True})
    rejected = _db.th_therapists.count_documents({'is_active': False})
    total_bookings = _db.th_bookings.count_documents({})
    completed_sessions = _db.th_bookings.count_documents({'status': 'completed'})
    total_reviews = _db.th_reviews.count_documents({'is_flagged': False})
    flagged_reviews = _db.th_reviews.count_documents({'is_flagged': True})

    # Revenue
    revenue_pipeline = [
        {'$match': {'status': 'completed'}},
        {'$group': {'_id': None, 'total': {'$sum': '$price'}}},
    ]
    rev_result = list(_db.th_bookings.aggregate(revenue_pipeline))
    total_revenue = rev_result[0]['total'] if rev_result else 0

    # Recent signups (last 7 days)
    from datetime import timedelta
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_signups = _db.th_therapists.count_documents({
        'created_at': {'$gte': week_ago}
    })

    return jsonify({
        'total_therapists': total,
        'pending_approval': pending,
        'verified_therapists': verified,
        'rejected_therapists': rejected,
        'total_bookings': total_bookings,
        'completed_sessions': completed_sessions,
        'total_reviews': total_reviews,
        'flagged_reviews': flagged_reviews,
        'total_revenue': total_revenue,
        'recent_signups': recent_signups,
    })


@therapist_bp.route('/api/admin/pending-therapists', methods=['GET'])
def admin_pending_therapists():
    """List therapists awaiting admin approval."""
    if not _check_admin():
        return jsonify({'error': 'Admin access required'}), 403

    pending = list(_db.th_therapists.find(
        {'is_active': True, 'is_verified': False}
    ).sort('created_at', -1))

    therapists = []
    for t in pending:
        td = _therapist_to_dict(t)
        td['created_at'] = t.get('created_at', datetime.utcnow()).isoformat()
        therapists.append(td)

    return jsonify({'therapists': therapists, 'count': len(therapists)})


@therapist_bp.route('/api/admin/all-therapists', methods=['GET'])
def admin_all_therapists():
    """List all therapists with optional status filter."""
    if not _check_admin():
        return jsonify({'error': 'Admin access required'}), 403

    status_filter = request.args.get('status', '').strip()
    query = {}
    if status_filter == 'pending':
        query = {'is_active': True, 'is_verified': False}
    elif status_filter == 'verified':
        query = {'is_active': True, 'is_verified': True}
    elif status_filter == 'rejected':
        query = {'is_active': False}

    page = max(1, request.args.get('page', 1, type=int))
    limit = min(50, max(1, request.args.get('limit', 20, type=int)))
    skip = (page - 1) * limit

    total = _db.th_therapists.count_documents(query)
    raw = list(_db.th_therapists.find(query).sort('created_at', -1).skip(skip).limit(limit))

    therapists = []
    for t in raw:
        td = _therapist_to_dict(t)
        td['created_at'] = t.get('created_at', datetime.utcnow()).isoformat()
        td['verified_at'] = t.get('verified_at', '').isoformat() if t.get('verified_at') else ''
        td['total_sessions'] = t.get('total_sessions', 0)
        td['total_reviews'] = t.get('total_reviews', 0)
        therapists.append(td)

    return jsonify({
        'therapists': therapists,
        'total': total,
        'page': page,
        'pages': max(1, -(-total // limit)),
    })


@therapist_bp.route('/api/admin/therapists/<therapist_id>/approve', methods=['PUT'])
def admin_approve_therapist(therapist_id):
    """Admin: approve a pending therapist."""
    if not _check_admin():
        return jsonify({'error': 'Admin access required'}), 403

    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    therapist = _db.th_therapists.find_one({'_id': tid})
    if not therapist:
        return jsonify({'error': 'Therapist not found'}), 404

    if therapist.get('is_verified'):
        return jsonify({'message': 'Therapist is already verified'}), 200

    _db.th_therapists.update_one({'_id': tid}, {'$set': {
        'is_verified': True,
        'is_active': True,
        'verified_at': datetime.utcnow(),
        'updated_at': datetime.utcnow(),
    }})

    return jsonify({
        'message': f"Therapist {therapist['full_name']} approved successfully",
        'therapist_id': str(tid),
    })


@therapist_bp.route('/api/admin/therapists/<therapist_id>/reject', methods=['PUT'])
def admin_reject_therapist(therapist_id):
    """Admin: reject a pending therapist."""
    if not _check_admin():
        return jsonify({'error': 'Admin access required'}), 403

    data = request.get_json(silent=True) or {}
    reason = _sanitize(data.get('reason', ''))[:500]

    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    therapist = _db.th_therapists.find_one({'_id': tid})
    if not therapist:
        return jsonify({'error': 'Therapist not found'}), 404

    _db.th_therapists.update_one({'_id': tid}, {'$set': {
        'is_active': False,
        'is_verified': False,
        'rejection_reason': reason,
        'rejected_at': datetime.utcnow(),
        'updated_at': datetime.utcnow(),
    }})

    return jsonify({
        'message': f"Therapist {therapist['full_name']} rejected",
        'therapist_id': str(tid),
    })


@therapist_bp.route('/api/admin/therapists/<therapist_id>/reactivate', methods=['PUT'])
def admin_reactivate_therapist(therapist_id):
    """Admin: reactivate a deactivated/rejected therapist."""
    if not _check_admin():
        return jsonify({'error': 'Admin access required'}), 403

    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    _db.th_therapists.update_one({'_id': tid}, {'$set': {
        'is_active': True,
        'is_verified': True,
        'verified_at': datetime.utcnow(),
        'updated_at': datetime.utcnow(),
    }, '$unset': {'rejection_reason': '', 'rejected_at': ''}})

    return jsonify({'message': 'Therapist reactivated and verified'})


@therapist_bp.route('/api/therapists/reviews/<review_id>/flag', methods=['PUT'])
def flag_review(review_id):
    """Flag a review for admin review."""
    data = request.get_json(silent=True) or {}
    reason = _sanitize(data.get('reason', ''))[:300]

    try:
        rid = ObjectId(review_id)
    except Exception:
        return jsonify({'error': 'Invalid review ID'}), 400

    _db.th_reviews.update_one({'_id': rid}, {'$set': {'is_flagged': True}})

    _db.th_reports.insert_one({
        'type': 'review',
        'review_id': rid,
        'reason': reason,
        'reported_by': _sanitize(data.get('username', '')),
        'created_at': datetime.utcnow(),
    })

    return jsonify({'message': 'Review flagged for admin review'})


# ══════════════════════════════════════════════════════════════════════════════
# ROUTES — STATS
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/therapists/stats', methods=['GET'])
def platform_stats():
    """Public stats for the therapist platform."""
    total_therapists = _db.th_therapists.count_documents({'is_active': True})
    verified = _db.th_therapists.count_documents({'is_active': True, 'is_verified': True})
    total_bookings = _db.th_bookings.count_documents({'status': 'completed'})
    total_reviews = _db.th_reviews.count_documents({'is_flagged': False})

    # Specialty distribution
    pipeline = [
        {'$match': {'is_active': True}},
        {'$unwind': '$specialties'},
        {'$group': {'_id': '$specialties', 'count': {'$sum': 1}}},
        {'$sort': {'count': -1}},
        {'$limit': 10},
    ]
    specialty_dist = {d['_id']: d['count'] for d in _db.th_therapists.aggregate(pipeline)}

    return jsonify({
        'total_therapists': total_therapists,
        'verified_therapists': verified,
        'total_sessions_completed': total_bookings,
        'total_reviews': total_reviews,
        'top_specialties': specialty_dist,
    })


# ══════════════════════════════════════════════════════════════════════════════
# SESSION SYSTEM
# ══════════════════════════════════════════════════════════════════════════════
#
# Collections:
#   th_sessions         — session lifecycle (scheduled → active → completed)
#   th_session_messages — real-time chat messages within a session
#   th_session_notes    — therapist's PRIVATE notes (never visible to patient)
#   th_session_reports  — AI-generated + therapist-approved session reports
#
# Workflow:
#   1. Therapist starts session → status = 'active', room_id generated
#   2. Patient joins session → validated against booking
#   3. Both exchange messages (stored in th_session_messages)
#   4. Therapist writes private notes during session
#   5. Therapist ends session → status = 'completed'
#   6. Ollama generates AI report → stored as 'pending_review'
#   7. Therapist reviews, edits, and approves report
#   8. Patient can ONLY see report AFTER therapist approves it
#
# Security:
#   - Therapist: start, end, edit report, approve report, view all reports
#   - Patient:   join, chat, view ONLY approved reports
#   - Ownership validated on every request


# ══════════════════════════════════════════════════════════════════════════════
# SESSION HELPERS
# ══════════════════════════════════════════════════════════════════════════════

def _session_to_dict(s):
    """Convert session document to JSON-safe dict."""
    if not s:
        return None
    return {
        'id': str(s['_id']),
        'booking_id': s.get('booking_id', ''),
        'therapist_id': str(s.get('therapist_id', '')),
        'therapist_name': s.get('therapist_name', ''),
        'patient_username': s.get('patient_username', ''),
        'patient_name': s.get('patient_name', ''),
        'status': s.get('status', 'scheduled'),
        'room_id': s.get('room_id', ''),
        'session_type': s.get('session_type', 'online'),
        'started_at': s['started_at'].isoformat() if s.get('started_at') else None,
        'ended_at': s['ended_at'].isoformat() if s.get('ended_at') else None,
        'duration_seconds': s.get('duration_seconds', 0),
        'created_at': s['created_at'].isoformat() if s.get('created_at') else None,
    }


def _validate_therapist_owns_booking(booking, therapist_username):
    """Check if the therapist username matches the booking's therapist."""
    if not booking:
        return False
    # Match by therapist_id → look up therapist document
    therapist = _db.th_therapists.find_one({'username': therapist_username})
    if therapist is None:
        return False
    return booking.get('therapist_id') == therapist['_id']


def _validate_patient_owns_booking(booking, patient_username):
    """Check if the patient username matches the booking's patient."""
    if not booking:
        return False
    return booking.get('patient_username') == patient_username


def _get_therapist_id_for_username(username):
    """Resolve therapist username → ObjectId."""
    t = _db.th_therapists.find_one({'username': username})
    return t['_id'] if t else None


# ══════════════════════════════════════════════════════════════════════════════
# OLLAMA REPORT GENERATION
# ══════════════════════════════════════════════════════════════════════════════

def generate_session_report(messages):
    """
    Analyze therapy session chat using Ollama and return structured report.
    Sends the full transcript to the local LLM and parses the JSON response.
    Returns a dict with: summary, detected_emotions, risk_level, recommendations.
    Falls back to a default report if Ollama is unavailable.
    """
    # Build transcript from messages
    transcript_lines = []
    for m in messages:
        sender = m.get('sender_name') or m.get('sender', 'Unknown')
        content = m.get('content', '')
        msg_type = m.get('type', 'text')
        if msg_type == 'system':
            continue
        transcript_lines.append(f"{sender}: {content}")

    transcript = "\n".join(transcript_lines)

    if not transcript.strip():
        return {
            'summary': 'No conversation content was exchanged during this session.',
            'detected_emotions': [],
            'risk_level': 'none',
            'recommendations': ['Schedule a follow-up session to establish rapport.'],
        }

    prompt = f"""You are a clinical psychologist assistant analyzing a therapy session transcript.

Analyze the following therapy session conversation and return a JSON object with EXACTLY these fields:
- "summary": A 2-3 sentence clinical summary of the session
- "detected_emotions": An array of emotions detected (e.g. ["anxiety", "sadness", "hopefulness"])
- "risk_level": One of "none", "low", "moderate", "high", "critical"
- "recommendations": An array of 2-4 specific therapeutic recommendations

Return ONLY valid JSON, no markdown, no explanation, no backticks.

TRANSCRIPT:
{transcript}

JSON:"""

    try:
        resp = _requests.post(
            OLLAMA_API_URL,
            json={
                'model': OLLAMA_MODEL,
                'prompt': prompt,
                'stream': False,
                'options': {'temperature': 0.3, 'num_predict': 800},
            },
            timeout=60,
        )

        if resp.status_code == 200:
            raw = resp.json().get('response', '').strip()
            # Clean markdown fences if present
            raw = raw.replace('```json', '').replace('```', '').strip()
            # Try to extract JSON from the response
            try:
                report = _json.loads(raw)
                # Validate expected fields
                return {
                    'summary': str(report.get('summary', 'Session analysis completed.')),
                    'detected_emotions': list(report.get('detected_emotions', [])),
                    'risk_level': str(report.get('risk_level', 'low')),
                    'recommendations': list(report.get('recommendations', [])),
                }
            except (_json.JSONDecodeError, TypeError, ValueError):
                # Try to find JSON within the response
                import re
                json_match = re.search(r'\{.*\}', raw, re.DOTALL)
                if json_match:
                    try:
                        report = _json.loads(json_match.group())
                        return {
                            'summary': str(report.get('summary', 'Session analysis completed.')),
                            'detected_emotions': list(report.get('detected_emotions', [])),
                            'risk_level': str(report.get('risk_level', 'low')),
                            'recommendations': list(report.get('recommendations', [])),
                        }
                    except Exception:
                        pass
                print(f'[therapist] ⚠️  Could not parse Ollama response: {raw[:200]}')

    except _requests.exceptions.ConnectionError:
        print('[therapist] ⚠️  Ollama not reachable — using fallback report')
    except _requests.exceptions.Timeout:
        print('[therapist] ⚠️  Ollama timeout — using fallback report')
    except Exception as e:
        print(f'[therapist] ⚠️  Ollama error: {e}')

    # Fallback — basic keyword analysis
    text_lower = transcript.lower()
    emotions = []
    if any(w in text_lower for w in ['anxious', 'anxiety', 'worried', 'nervous']):
        emotions.append('anxiety')
    if any(w in text_lower for w in ['sad', 'depressed', 'hopeless', 'crying']):
        emotions.append('sadness')
    if any(w in text_lower for w in ['angry', 'frustrated', 'furious']):
        emotions.append('anger')
    if any(w in text_lower for w in ['happy', 'hopeful', 'grateful', 'better']):
        emotions.append('hopefulness')
    if any(w in text_lower for w in ['stressed', 'overwhelmed', 'burnt out']):
        emotions.append('stress')
    if not emotions:
        emotions = ['undetermined']

    risk = 'low'
    if any(w in text_lower for w in ['suicidal', 'kill myself', 'end my life', 'want to die']):
        risk = 'critical'
    elif any(w in text_lower for w in ['self-harm', 'cutting', 'hurting myself']):
        risk = 'high'
    elif any(w in text_lower for w in ['hopeless', 'worthless', 'cant go on']):
        risk = 'moderate'

    return {
        'summary': f'Session covered topics related to {", ".join(emotions)}. Further analysis by therapist recommended.',
        'detected_emotions': emotions,
        'risk_level': risk,
        'recommendations': [
            'Review session transcript for detailed assessment.',
            'Consider follow-up session within the next week.',
            'Update treatment plan based on session findings.',
        ],
    }


# ══════════════════════════════════════════════════════════════════════════════
# SESSION ROUTES
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/sessions/start', methods=['POST'])
def start_session():
    """
    START SESSION — Therapist only.
    Creates session room for a confirmed booking.
    Body: { booking_id, username }
    """
    data = request.get_json(silent=True) or {}
    booking_id = _sanitize(data.get('booking_id', ''))
    username = _sanitize(data.get('username', ''))

    if not booking_id or not username:
        return jsonify({'error': 'booking_id and username are required'}), 400

    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    if booking['status'] != 'confirmed':
        return jsonify({'error': f'Cannot start — booking is {booking["status"]}'}), 400

    # Verify therapist ownership
    if not _validate_therapist_owns_booking(booking, username):
        return jsonify({'error': 'Only the assigned therapist can start this session'}), 403

    # Check if session already exists
    existing = _db.th_sessions.find_one({'booking_id': booking_id})
    if existing and existing.get('status') == 'active':
        return jsonify({
            'message': 'Session already active',
            'session': _session_to_dict(existing),
        })

    room_id = f'HS-ROOM-{uuid.uuid4().hex[:10].upper()}'
    therapist_id = _get_therapist_id_for_username(username)
    now = datetime.utcnow()

    session_doc = {
        'booking_id': booking_id,
        'therapist_id': therapist_id,
        'therapist_name': booking.get('therapist_name', ''),
        'patient_username': booking.get('patient_username', ''),
        'patient_name': booking.get('patient_name', ''),
        'session_type': booking.get('session_type', 'online'),
        'room_id': room_id,
        'status': 'active',
        'started_at': now,
        'ended_at': None,
        'duration_seconds': 0,
        'created_at': now,
    }

    if existing:
        _db.th_sessions.update_one(
            {'booking_id': booking_id},
            {'$set': {
                'status': 'active',
                'room_id': room_id,
                'started_at': now,
                'ended_at': None,
            }}
        )
        session_doc = _db.th_sessions.find_one({'booking_id': booking_id})
    else:
        _db.th_sessions.insert_one(session_doc)

    # System message
    _db.th_session_messages.insert_one({
        'booking_id': booking_id, 'sender': 'system', 'sender_name': '',
        'type': 'system', 'content': f'Session started by {booking.get("therapist_name", username)}',
        'timestamp': now,
    })

    return jsonify({
        'message': 'Session started',
        'session': _session_to_dict(session_doc) if isinstance(session_doc, dict) and '_id' not in session_doc else _session_to_dict(_db.th_sessions.find_one({'booking_id': booking_id})),
    }), 201


@therapist_bp.route('/api/sessions/join', methods=['POST'])
def join_session():
    """
    JOIN SESSION — Patient or Therapist.
    Validates user is part of the booking and session is active.
    Body: { booking_id, username }
    """
    data = request.get_json(silent=True) or {}
    booking_id = _sanitize(data.get('booking_id', ''))
    username = _sanitize(data.get('username', ''))

    if not booking_id or not username:
        return jsonify({'error': 'booking_id and username are required'}), 400

    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    session = _db.th_sessions.find_one({'booking_id': booking_id})
    if not session:
        return jsonify({'error': 'Session not started yet. Ask your therapist to start it.'}), 404

    if session.get('status') != 'active':
        return jsonify({'error': f'Session is {session.get("status")} — cannot join'}), 400

    # Validate this user is part of the booking
    is_patient = _validate_patient_owns_booking(booking, username)
    is_therapist = _validate_therapist_owns_booking(booking, username)

    if not is_patient and not is_therapist:
        return jsonify({'error': 'You are not authorized for this session'}), 403

    # System message
    _db.th_session_messages.insert_one({
        'booking_id': booking_id, 'sender': 'system', 'sender_name': '',
        'type': 'system', 'content': f'{username} joined the session',
        'timestamp': datetime.utcnow(),
    })

    return jsonify({
        'message': 'Joined session',
        'session': _session_to_dict(session),
        'room_id': session.get('room_id', ''),
    })


@therapist_bp.route('/api/sessions/end', methods=['POST'])
def end_session():
    """
    END SESSION — Therapist only.
    Ends session, calculates duration, generates AI report, marks booking completed.
    Body: { booking_id, username }
    """
    data = request.get_json(silent=True) or {}
    booking_id = _sanitize(data.get('booking_id', ''))
    username = _sanitize(data.get('username', ''))

    if not booking_id or not username:
        return jsonify({'error': 'booking_id and username are required'}), 400

    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    # Verify therapist ownership
    if not _validate_therapist_owns_booking(booking, username):
        return jsonify({'error': 'Only the therapist can end this session'}), 403

    session = _db.th_sessions.find_one({'booking_id': booking_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    if session.get('status') == 'completed':
        return jsonify({'error': 'Session already completed'}), 400

    now = datetime.utcnow()
    started = session.get('started_at')
    duration = int((now - started).total_seconds()) if started else 0

    # Update session → completed
    _db.th_sessions.update_one(
        {'booking_id': booking_id},
        {'$set': {
            'status': 'completed',
            'ended_at': now,
            'duration_seconds': duration,
        }}
    )

    # Mark booking as completed
    _db.th_bookings.update_one(
        {'booking_id': booking_id},
        {'$set': {'status': 'completed', 'updated_at': now}}
    )

    # Increment therapist session count
    _db.th_therapists.update_one(
        {'_id': session.get('therapist_id')},
        {'$inc': {'total_sessions': 1}}
    )

    # System message
    _db.th_session_messages.insert_one({
        'booking_id': booking_id, 'sender': 'system', 'sender_name': '',
        'type': 'system',
        'content': f'Session ended. Duration: {duration // 60} minutes {duration % 60} seconds.',
        'timestamp': now,
    })

    # ── Generate AI report via Ollama ──
    messages = list(_db.th_session_messages.find(
        {'booking_id': booking_id}
    ).sort('timestamp', 1))

    ai_report = generate_session_report(messages)

    # Store report — pending therapist review
    therapist_id = _get_therapist_id_for_username(username)
    report_doc = {
        'booking_id': booking_id,
        'therapist_id': therapist_id,
        'patient_username': booking.get('patient_username', ''),
        'ai_generated': {
            'summary': ai_report.get('summary', ''),
            'detected_emotions': ai_report.get('detected_emotions', []),
            'risk_level': ai_report.get('risk_level', 'low'),
            'recommendations': ai_report.get('recommendations', []),
        },
        'therapist_final': {
            'summary': ai_report.get('summary', ''),
            'detected_emotions': ai_report.get('detected_emotions', []),
            'risk_level': ai_report.get('risk_level', 'low'),
            'recommendations': ai_report.get('recommendations', []),
        },
        'status': 'pending_review',
        'created_at': now,
        'approved_at': None,
    }

    # Upsert in case one exists
    _db.th_session_reports.update_one(
        {'booking_id': booking_id},
        {'$set': report_doc},
        upsert=True
    )

    return jsonify({
        'message': 'Session ended and report generated',
        'duration_seconds': duration,
        'duration_display': f'{duration // 60}m {duration % 60}s',
        'report_status': 'pending_review',
    })


@therapist_bp.route('/api/sessions/state/<booking_id>', methods=['GET'])
def get_session_state(booking_id):
    """Poll current session state."""
    session = _db.th_sessions.find_one({'booking_id': booking_id})
    if not session:
        return jsonify({'session': None})
    return jsonify({'session': _session_to_dict(session)})


@therapist_bp.route('/api/sessions/messages/<booking_id>', methods=['GET'])
def get_session_messages(booking_id):
    """
    Get chat messages for a session.
    Query param: after (ISO timestamp) — only return messages after this time.
    """
    session = _db.th_sessions.find_one({'booking_id': booking_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    after = request.args.get('after', '')
    query = {'booking_id': booking_id}
    if after:
        try:
            after_dt = datetime.fromisoformat(after.replace('Z', '+00:00'))
            query['timestamp'] = {'$gt': after_dt}
        except (ValueError, TypeError):
            pass

    messages = list(
        _db.th_session_messages.find(query)
        .sort('timestamp', 1)
        .limit(500)
    )

    return jsonify({
        'messages': [{
            'id': str(m['_id']),
            'sender': m.get('sender', ''),
            'sender_name': m.get('sender_name', ''),
            'type': m.get('type', 'text'),
            'content': m.get('content', ''),
            'timestamp': m.get('timestamp', datetime.utcnow()).isoformat(),
        } for m in messages]
    })


@therapist_bp.route('/api/sessions/messages/<booking_id>', methods=['POST'])
def send_session_message(booking_id):
    """
    Send a chat message in a live session.
    Body: { username, sender_name, content, type ('text'|'system') }
    """
    session = _db.th_sessions.find_one({'booking_id': booking_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404
    if session.get('status') == 'completed':
        return jsonify({'error': 'Session has ended — cannot send messages'}), 400

    data = request.get_json(silent=True) or {}
    username = _sanitize(data.get('username', ''))
    sender_name = _sanitize(data.get('sender_name', username))
    content = _sanitize(data.get('content', ''))
    msg_type = data.get('type', 'text')

    if not content:
        return jsonify({'error': 'Message content is required'}), 400
    if len(content) > 2000:
        return jsonify({'error': 'Message too long (max 2000 chars)'}), 400

    # Rate limit: 30 messages per minute per user
    if not _check_rate_limit(f'session_msg:{username}', max_calls=30, window=60):
        return jsonify({'error': 'Slow down — too many messages'}), 429

    # Validate user belongs to session
    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    if booking:
        is_patient = _validate_patient_owns_booking(booking, username)
        is_therapist = _validate_therapist_owns_booking(booking, username)
        if not is_patient and not is_therapist:
            return jsonify({'error': 'You are not part of this session'}), 403

    msg = {
        'booking_id': booking_id,
        'sender': username,
        'sender_name': sender_name,
        'type': msg_type,
        'content': content,
        'timestamp': datetime.utcnow(),
    }
    result = _db.th_session_messages.insert_one(msg)

    return jsonify({
        'message': {
            'id': str(result.inserted_id),
            'sender': username,
            'sender_name': sender_name,
            'type': msg_type,
            'content': content,
            'timestamp': msg['timestamp'].isoformat(),
        }
    }), 201


# ══════════════════════════════════════════════════════════════════════════════
# SESSION NOTES — Therapist private (NEVER visible to patient)
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/sessions/notes', methods=['POST'])
def save_session_note():
    """
    Save a therapist's private note during or after session.
    Body: { booking_id, username, note, tags (optional) }
    """
    data = request.get_json(silent=True) or {}
    booking_id = _sanitize(data.get('booking_id', ''))
    username = _sanitize(data.get('username', ''))
    note = _sanitize(data.get('note', ''))
    tags = data.get('tags', [])

    if not booking_id or not username or not note:
        return jsonify({'error': 'booking_id, username, and note are required'}), 400

    if len(note) > 5000:
        return jsonify({'error': 'Note too long (max 5000 chars)'}), 400

    # Verify therapist ownership
    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404
    if not _validate_therapist_owns_booking(booking, username):
        return jsonify({'error': 'Only the therapist can save notes'}), 403

    therapist_id = _get_therapist_id_for_username(username)

    note_doc = {
        'booking_id': booking_id,
        'therapist_id': therapist_id,
        'note': note,
        'tags': [_sanitize(t) for t in tags if isinstance(t, str)][:10],
        'timestamp': datetime.utcnow(),
    }
    result = _db.th_session_notes.insert_one(note_doc)

    return jsonify({
        'message': 'Note saved',
        'note_id': str(result.inserted_id),
    }), 201


@therapist_bp.route('/api/sessions/notes/<booking_id>', methods=['GET'])
def get_session_notes(booking_id):
    """
    Get all private notes for a session — Therapist only.
    Query: ?username=
    """
    username = request.args.get('username', '').strip()
    if not username:
        return jsonify({'error': 'username query param required'}), 400

    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    if not _validate_therapist_owns_booking(booking, username):
        return jsonify({'error': 'Only the therapist can view session notes'}), 403

    notes = list(_db.th_session_notes.find(
        {'booking_id': booking_id}
    ).sort('timestamp', 1))

    return jsonify({
        'notes': [{
            'id': str(n['_id']),
            'note': n.get('note', ''),
            'tags': n.get('tags', []),
            'timestamp': n.get('timestamp', datetime.utcnow()).isoformat(),
        } for n in notes]
    })


# ══════════════════════════════════════════════════════════════════════════════
# SESSION REPORTS — AI Generated + Therapist Approval Workflow
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/sessions/report/<booking_id>', methods=['GET'])
def get_session_report(booking_id):
    """
    GET REPORT — Role-based access.
    - Therapist: sees BOTH ai_generated and therapist_final (any status)
    - Patient: sees ONLY therapist_final and ONLY if status == 'approved'
    Query: ?username=&role=therapist|patient
    """
    username = request.args.get('username', '').strip()
    role = request.args.get('role', 'patient').strip()

    if not username:
        return jsonify({'error': 'username is required'}), 400

    report = _db.th_session_reports.find_one({'booking_id': booking_id})
    if not report:
        return jsonify({'error': 'Report not found'}), 404

    booking = _db.th_bookings.find_one({'booking_id': booking_id})

    if role == 'therapist':
        # Verify therapist ownership
        if booking and not _validate_therapist_owns_booking(booking, username):
            return jsonify({'error': 'Unauthorized — not your session'}), 403

        return jsonify({
            'report': {
                'booking_id': booking_id,
                'patient_username': report.get('patient_username', ''),
                'status': report.get('status', 'pending_review'),
                'ai_generated': report.get('ai_generated', {}),
                'therapist_final': report.get('therapist_final', {}),
                'created_at': report['created_at'].isoformat() if report.get('created_at') else None,
                'approved_at': report['approved_at'].isoformat() if report.get('approved_at') else None,
            }
        })
    else:
        # Patient — can only see approved reports
        if booking and not _validate_patient_owns_booking(booking, username):
            return jsonify({'error': 'Unauthorized — not your session'}), 403

        if report.get('status') != 'approved':
            return jsonify({'error': 'Report is not yet available. Your therapist is still reviewing it.'}), 403

        return jsonify({
            'report': {
                'booking_id': booking_id,
                'status': 'approved',
                'report': report.get('therapist_final', {}),
                'approved_at': report['approved_at'].isoformat() if report.get('approved_at') else None,
            }
        })


@therapist_bp.route('/api/sessions/report/<booking_id>', methods=['PUT'])
def edit_session_report(booking_id):
    """
    EDIT REPORT — Therapist only.
    Therapist can modify the final report before approving.
    Body: { username, summary, detected_emotions, risk_level, recommendations }
    """
    data = request.get_json(silent=True) or {}
    username = _sanitize(data.get('username', ''))

    if not username:
        return jsonify({'error': 'username is required'}), 400

    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    if not _validate_therapist_owns_booking(booking, username):
        return jsonify({'error': 'Only the therapist can edit this report'}), 403

    report = _db.th_session_reports.find_one({'booking_id': booking_id})
    if not report:
        return jsonify({'error': 'Report not found'}), 404

    # Build update for therapist_final
    update_fields = {}
    if 'summary' in data:
        update_fields['therapist_final.summary'] = _sanitize(data['summary'])[:3000]
    if 'detected_emotions' in data:
        update_fields['therapist_final.detected_emotions'] = [
            _sanitize(e) for e in data['detected_emotions'] if isinstance(e, str)
        ][:20]
    if 'risk_level' in data:
        rl = data['risk_level']
        if rl in ('none', 'low', 'moderate', 'high', 'critical'):
            update_fields['therapist_final.risk_level'] = rl
    if 'recommendations' in data:
        update_fields['therapist_final.recommendations'] = [
            _sanitize(r) for r in data['recommendations'] if isinstance(r, str)
        ][:10]

    if not update_fields:
        return jsonify({'error': 'No valid fields to update'}), 400

    update_fields['updated_at'] = datetime.utcnow()

    _db.th_session_reports.update_one(
        {'booking_id': booking_id},
        {'$set': update_fields}
    )

    updated = _db.th_session_reports.find_one({'booking_id': booking_id})
    return jsonify({
        'message': 'Report updated',
        'therapist_final': updated.get('therapist_final', {}),
    })


@therapist_bp.route('/api/sessions/report/<booking_id>/approve', methods=['POST'])
def approve_session_report(booking_id):
    """
    APPROVE REPORT — Therapist only.
    After approval, the report becomes visible to the patient.
    Body: { username }
    """
    data = request.get_json(silent=True) or {}
    username = _sanitize(data.get('username', ''))

    if not username:
        return jsonify({'error': 'username is required'}), 400

    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    if not _validate_therapist_owns_booking(booking, username):
        return jsonify({'error': 'Only the therapist can approve this report'}), 403

    report = _db.th_session_reports.find_one({'booking_id': booking_id})
    if not report:
        return jsonify({'error': 'Report not found'}), 404

    if report.get('status') == 'approved':
        return jsonify({'error': 'Report already approved'}), 400

    _db.th_session_reports.update_one(
        {'booking_id': booking_id},
        {'$set': {
            'status': 'approved',
            'approved_at': datetime.utcnow(),
        }}
    )

    return jsonify({'message': 'Report approved — now visible to patient'})


# ══════════════════════════════════════════════════════════════════════════════
# SESSION HISTORY
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/sessions/history/user/<username>', methods=['GET'])
def get_user_session_history(username):
    """
    All completed sessions for a patient.
    Returns: therapist name, date, duration, report (ONLY if approved).
    """
    username = _sanitize(username)

    sessions = list(_db.th_sessions.find(
        {'patient_username': username, 'status': 'completed'}
    ).sort('ended_at', -1).limit(100))

    result = []
    for s in sessions:
        bid = s.get('booking_id', '')
        booking = _db.th_bookings.find_one({'booking_id': bid})

        # Only include report if approved
        report = _db.th_session_reports.find_one({
            'booking_id': bid, 'status': 'approved'
        })

        entry = {
            'booking_id': bid,
            'therapist_name': s.get('therapist_name', ''),
            'session_type': s.get('session_type', 'online'),
            'date': booking.get('date', '') if booking else '',
            'started_at': s['started_at'].isoformat() if s.get('started_at') else None,
            'ended_at': s['ended_at'].isoformat() if s.get('ended_at') else None,
            'duration_seconds': s.get('duration_seconds', 0),
            'duration_display': f'{s.get("duration_seconds", 0) // 60}m',
            'price': booking.get('price', 0) if booking else 0,
            'has_report': report is not None,
            'report': report.get('therapist_final', {}) if report else None,
        }
        result.append(entry)

    return jsonify({'sessions': result, 'total': len(result)})


@therapist_bp.route('/api/sessions/history/therapist/<therapist_id>', methods=['GET'])
def get_therapist_session_history(therapist_id):
    """
    All sessions handled by a therapist.
    Returns: patient info, date, report status, full report (therapist sees all).
    """
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    sessions = list(_db.th_sessions.find(
        {'therapist_id': tid}
    ).sort('created_at', -1).limit(200))

    result = []
    for s in sessions:
        bid = s.get('booking_id', '')
        booking = _db.th_bookings.find_one({'booking_id': bid})
        report = _db.th_session_reports.find_one({'booking_id': bid})

        msg_count = _db.th_session_messages.count_documents({
            'booking_id': bid, 'type': {'$ne': 'system'}
        })

        notes_count = _db.th_session_notes.count_documents({'booking_id': bid})

        entry = {
            'booking_id': bid,
            'patient_username': s.get('patient_username', ''),
            'patient_name': s.get('patient_name', ''),
            'session_type': s.get('session_type', 'online'),
            'status': s.get('status', 'scheduled'),
            'date': booking.get('date', '') if booking else '',
            'started_at': s['started_at'].isoformat() if s.get('started_at') else None,
            'ended_at': s['ended_at'].isoformat() if s.get('ended_at') else None,
            'duration_seconds': s.get('duration_seconds', 0),
            'duration_display': f'{s.get("duration_seconds", 0) // 60}m',
            'messages_count': msg_count,
            'notes_count': notes_count,
            'price': booking.get('price', 0) if booking else 0,
            'report_status': report.get('status', 'none') if report else 'none',
            'report': {
                'ai_generated': report.get('ai_generated', {}),
                'therapist_final': report.get('therapist_final', {}),
                'status': report.get('status', ''),
                'approved_at': report['approved_at'].isoformat() if report and report.get('approved_at') else None,
            } if report else None,
        }
        result.append(entry)

    return jsonify({'sessions': result, 'total': len(result)})


# ══════════════════════════════════════════════════════════════════════════════
# SESSION SUMMARY (backward compat)
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/sessions/summary/<booking_id>', methods=['GET'])
def get_session_summary(booking_id):
    """Get post-session summary data."""
    session = _db.th_sessions.find_one({'booking_id': booking_id})
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    booking = _db.th_bookings.find_one({'booking_id': booking_id})
    report = _db.th_session_reports.find_one({'booking_id': booking_id})

    msg_count = _db.th_session_messages.count_documents({
        'booking_id': booking_id, 'type': {'$ne': 'system'}
    })

    return jsonify({
        'summary': {
            'booking_id': booking_id,
            'therapist_name': session.get('therapist_name', ''),
            'patient_name': session.get('patient_name', ''),
            'session_type': session.get('session_type', 'online'),
            'status': session.get('status', ''),
            'started_at': session['started_at'].isoformat() if session.get('started_at') else None,
            'ended_at': session['ended_at'].isoformat() if session.get('ended_at') else None,
            'duration_seconds': session.get('duration_seconds', 0),
            'messages_exchanged': msg_count,
            'price': booking.get('price', 0) if booking else 0,
            'currency': booking.get('currency', 'INR') if booking else 'INR',
            'report_status': report.get('status', 'none') if report else 'none',
        }
    })


# ══════════════════════════════════════════════════════════════════════════════
# SOCKET.IO EVENTS (Registration helper)
# ══════════════════════════════════════════════════════════════════════════════
#
# Call register_session_socketio(socketio) from main.py after creating the
# SocketIO instance. Example:
#
#   from flask_socketio import SocketIO
#   socketio = SocketIO(app, cors_allowed_origins="*")
#   from therapist_routes import register_session_socketio
#   register_session_socketio(socketio)
#   socketio.run(app)

_socketio = None


def register_session_socketio(socketio_instance):
    """Register Socket.IO event handlers for real-time session chat."""
    global _socketio
    _socketio = socketio_instance

    from flask_socketio import emit, join_room, leave_room

    @socketio_instance.on('join_room')
    def handle_join_room(data):
        room = data.get('room_id', '')
        username = data.get('username', '')
        if room:
            join_room(room)
            emit('user_joined', {'username': username}, to=room)

    @socketio_instance.on('leave_room')
    def handle_leave_room(data):
        room = data.get('room_id', '')
        username = data.get('username', '')
        if room:
            leave_room(room)
            emit('user_left', {'username': username}, to=room)

    @socketio_instance.on('send_message')
    def handle_send_message(data):
        room = data.get('room_id', '')
        booking_id = data.get('booking_id', '')
        username = data.get('username', '')
        sender_name = data.get('sender_name', username)
        content = data.get('content', '')

        if not room or not content or not booking_id:
            return

        # Sanitize
        content = _sanitize(content)[:2000]
        sender_name = _sanitize(sender_name)

        # Store in DB
        msg = {
            'booking_id': booking_id,
            'sender': username,
            'sender_name': sender_name,
            'type': 'text',
            'content': content,
            'timestamp': datetime.utcnow(),
        }

        if _db is not None:
            result = _db.th_session_messages.insert_one(msg)
            msg_id = str(result.inserted_id)
        else:
            msg_id = str(uuid.uuid4())

        # Broadcast to room
        emit('receive_message', {
            'id': msg_id,
            'sender': username,
            'sender_name': sender_name,
            'content': content,
            'type': 'text',
            'timestamp': msg['timestamp'].isoformat(),
        }, to=room)

    @socketio_instance.on('session_ended')
    def handle_session_ended(data):
        room = data.get('room_id', '')
        if room:
            emit('session_ended', data, to=room)

    print('[therapist] ✅ Socket.IO session events registered')



# ══════════════════════════════════════════════════════════════════════════════
# ROUTES — THERAPIST PORTAL (Dashboard, Patients, Schedule)
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/therapists/<therapist_id>/dashboard-stats', methods=['GET'])
def therapist_dashboard_stats(therapist_id):
    """
    Aggregated stats for the therapist's own dashboard.
    Returns: total patients, upcoming bookings, completed sessions, today's schedule.
    """
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    today = datetime.utcnow().strftime('%Y-%m-%d')

    # Total unique patients
    pipeline_patients = [
        {'$match': {'therapist_id': tid}},
        {'$group': {'_id': '$patient_username'}},
        {'$count': 'total'},
    ]
    patient_count_result = list(_db.th_bookings.aggregate(pipeline_patients))
    total_patients = patient_count_result[0]['total'] if patient_count_result else 0

    # Upcoming confirmed bookings (today or future)
    upcoming = list(_db.th_bookings.find({
        'therapist_id': tid,
        'status': 'confirmed',
        'date': {'$gte': today},
    }).sort('date', 1).sort('start_time', 1).limit(20))

    # Completed sessions count
    completed_count = _db.th_bookings.count_documents({
        'therapist_id': tid, 'status': 'completed',
    })

    # Today's schedule — all bookings for today
    todays_bookings = list(_db.th_bookings.find({
        'therapist_id': tid,
        'date': today,
        'status': {'$in': ['confirmed', 'completed', 'pending']},
    }).sort('start_time', 1))

    # Total revenue
    pipeline_revenue = [
        {'$match': {'therapist_id': tid, 'status': 'completed'}},
        {'$group': {'_id': None, 'total': {'$sum': '$price'}}},
    ]
    revenue_result = list(_db.th_bookings.aggregate(pipeline_revenue))
    total_revenue = revenue_result[0]['total'] if revenue_result else 0

    # Pending bookings needing attention
    pending_count = _db.th_bookings.count_documents({
        'therapist_id': tid, 'status': 'pending',
    })

    # This week's bookings count
    from_date = datetime.utcnow().strftime('%Y-%m-%d')
    to_date = (datetime.utcnow() + timedelta(days=7)).strftime('%Y-%m-%d')
    week_count = _db.th_bookings.count_documents({
        'therapist_id': tid, 'status': 'confirmed',
        'date': {'$gte': from_date, '$lte': to_date},
    })

    return jsonify({
        'total_patients': total_patients,
        'completed_sessions': completed_count,
        'upcoming_count': len(upcoming),
        'week_count': week_count,
        'pending_count': pending_count,
        'total_revenue': total_revenue,
        'upcoming_bookings': [_booking_to_dict(b) for b in upcoming],
        'todays_schedule': [_booking_to_dict(b) for b in todays_bookings],
    })


@therapist_bp.route('/api/therapists/<therapist_id>/my-patients', methods=['GET'])
def get_my_patients(therapist_id):
    """
    Get all unique patients who have booked with this therapist,
    with their booking history summary.
    """
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    # Aggregate unique patients with session counts
    pipeline = [
        {'$match': {'therapist_id': tid}},
        {'$sort': {'date': -1}},
        {'$group': {
            '_id': '$patient_username',
            'patient_name': {'$first': '$patient_name'},
            'total_bookings': {'$sum': 1},
            'completed_sessions': {
                '$sum': {'$cond': [{'$eq': ['$status', 'completed']}, 1, 0]}
            },
            'upcoming_sessions': {
                '$sum': {'$cond': [{'$eq': ['$status', 'confirmed']}, 1, 0]}
            },
            'cancelled_sessions': {
                '$sum': {'$cond': [{'$eq': ['$status', 'cancelled']}, 1, 0]}
            },
            'last_session_date': {'$first': '$date'},
            'first_session_date': {'$last': '$date'},
            'total_spent': {
                '$sum': {'$cond': [{'$eq': ['$status', 'completed']}, '$price', 0]}
            },
        }},
        {'$sort': {'last_session_date': -1}},
    ]

    patients = list(_db.th_bookings.aggregate(pipeline))

    return jsonify({
        'patients': [{
            'username': p['_id'],
            'name': p.get('patient_name', p['_id']),
            'total_bookings': p.get('total_bookings', 0),
            'completed_sessions': p.get('completed_sessions', 0),
            'upcoming_sessions': p.get('upcoming_sessions', 0),
            'cancelled_sessions': p.get('cancelled_sessions', 0),
            'last_session': p.get('last_session_date', ''),
            'first_session': p.get('first_session_date', ''),
            'total_spent': p.get('total_spent', 0),
        } for p in patients],
        'total': len(patients),
    })


@therapist_bp.route('/api/therapists/<therapist_id>/schedule-day', methods=['GET'])
def get_schedule_day(therapist_id):
    """
    Get full day schedule: all time slots with booked/available status.
    Query: ?date=YYYY-MM-DD
    Returns slot-by-slot view showing which are booked (with patient info) and which are free.
    """
    try:
        tid = ObjectId(therapist_id)
    except Exception:
        return jsonify({'error': 'Invalid therapist ID'}), 400

    date_str = request.args.get('date', datetime.utcnow().strftime('%Y-%m-%d'))

    therapist = _db.th_therapists.find_one({'_id': tid})
    if therapist is None:
        return jsonify({'error': 'Therapist not found'}), 404

    avail = _db.th_availability.find_one({'therapist_id': tid})
    if avail is None:
        return jsonify({'slots': [], 'date': date_str})

    try:
        date_obj = datetime.strptime(date_str, '%Y-%m-%d')
    except ValueError:
        return jsonify({'error': 'Invalid date'}), 400

    day_name = date_obj.strftime('%A').lower()
    duration = therapist.get('session_duration', 50)

    # Get time ranges for this day
    overrides = avail.get('date_overrides', {})
    if date_str in overrides:
        day_ranges = overrides[date_str]
    else:
        day_ranges = avail.get('weekly_slots', {}).get(day_name, [])

    # Generate all possible slots
    all_slots = []
    for r in day_ranges:
        all_slots.extend(_generate_time_slots(r['start'], r['end'], duration))

    # Get existing bookings for this date
    bookings = list(_db.th_bookings.find({
        'therapist_id': tid,
        'date': date_str,
        'status': {'$in': ['pending', 'confirmed', 'completed']},
    }))
    booked_map = {b['start_time']: _booking_to_dict(b) for b in bookings}

    # Build slot-by-slot schedule
    schedule = []
    for slot in all_slots:
        if slot['start'] in booked_map:
            bk = booked_map[slot['start']]
            schedule.append({
                'start': slot['start'],
                'end': slot['end'],
                'status': 'booked',
                'booking': bk,
            })
        else:
            schedule.append({
                'start': slot['start'],
                'end': slot['end'],
                'status': 'available',
                'booking': None,
            })

    return jsonify({
        'date': date_str,
        'day': day_name,
        'slots': schedule,
        'total_slots': len(all_slots),
        'booked_count': len(booked_map),
        'available_count': len(all_slots) - len(booked_map),
    })


# ══════════════════════════════════════════════════════════════════════════════
# FEATURE 2: Session Status Polling (for user-side notifications)
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/sessions/status', methods=['GET'])
def poll_session_status():
    """
    Lightweight poll endpoint for users to check if their session started.
    Query: ?booking_id=XYZ
    Returns: status, room_id (if active)
    """
    booking_id = request.args.get('booking_id', '').strip()
    if not booking_id:
        return jsonify({'error': 'booking_id required'}), 400

    session = _db.th_sessions.find_one({'booking_id': booking_id})
    if not session:
        return jsonify({'status': 'not_started', 'room_id': None})

    return jsonify({
        'status': session.get('status', 'scheduled'),
        'room_id': session.get('room_id', ''),
        'started_at': session['started_at'].isoformat() if session.get('started_at') else None,
    })


# ══════════════════════════════════════════════════════════════════════════════
# FEATURE 3: Upcoming Bookings + 5-Minute Reminder
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/bookings/upcoming', methods=['GET'])
def get_upcoming_bookings():
    """
    Returns bookings within the next 10 minutes for a user.
    Marks reminder_sent=true for bookings within 5 minutes.
    Query: ?username=XYZ
    """
    username = request.args.get('username', '').strip()
    if not username:
        return jsonify({'error': 'username required'}), 400

    now = datetime.utcnow()
    today = now.strftime('%Y-%m-%d')
    now_minutes = now.hour * 60 + now.minute

    # Get today's confirmed bookings for this user
    bookings = list(_db.th_bookings.find({
        'patient_username': username,
        'date': today,
        'status': 'confirmed',
    }))

    upcoming = []
    for b in bookings:
        start_time = b.get('start_time', '')
        if not start_time or ':' not in start_time:
            continue
        sh, sm = map(int, start_time.split(':'))
        booking_minutes = sh * 60 + sm
        diff = booking_minutes - now_minutes

        if 0 <= diff <= 10:
            is_reminder = diff <= 5
            # Mark reminder sent (idempotent)
            if is_reminder and not b.get('reminder_sent'):
                _db.th_bookings.update_one(
                    {'_id': b['_id']},
                    {'$set': {'reminder_sent': True}}
                )

            upcoming.append({
                'booking_id': b.get('booking_id', ''),
                'therapist_name': b.get('therapist_name', ''),
                'therapist_title': b.get('therapist_title', ''),
                'date': b.get('date', ''),
                'start_time': start_time,
                'end_time': b.get('end_time', ''),
                'session_type': b.get('session_type', 'online'),
                'minutes_until': diff,
                'is_reminder': is_reminder,
                'reminder_sent': b.get('reminder_sent', False),
            })

    return jsonify({'upcoming': upcoming})


# ══════════════════════════════════════════════════════════════════════════════
# FEATURE 4: Enhanced Session History (with notes + reports joined)
# ══════════════════════════════════════════════════════════════════════════════

@therapist_bp.route('/api/bookings/history', methods=['GET'])
def get_booking_history():
    """
    Full session history for a patient, optionally filtered by therapist.
    Joins booking + session + notes + report data.
    Query: ?patient_username=X&therapist_id=Y (optional)
    """
    patient = request.args.get('patient_username', '').strip()
    therapist_id_str = request.args.get('therapist_id', '').strip()

    if not patient:
        return jsonify({'error': 'patient_username required'}), 400

    query = {'patient_username': patient}
    if therapist_id_str:
        try:
            query['therapist_id'] = ObjectId(therapist_id_str)
        except Exception:
            pass

    bookings = list(_db.th_bookings.find(query).sort('date', -1).limit(100))

    result = []
    for b in bookings:
        bid = b.get('booking_id', '')

        # Join session data
        session = _db.th_sessions.find_one({'booking_id': bid})
        duration = session.get('duration_seconds', 0) if session else 0
        session_status = session.get('status', 'scheduled') if session else 'scheduled'

        # Join notes (count only — notes are private)
        notes_count = _db.th_session_notes.count_documents({'booking_id': bid})

        # Join report (only if approved for patient view)
        report = _db.th_session_reports.find_one({'booking_id': bid})
        report_data = None
        if report and report.get('status') == 'approved':
            report_data = {
                'summary': report.get('therapist_final', {}).get('summary', ''),
                'detected_emotions': report.get('therapist_final', {}).get('detected_emotions', []),
                'risk_level': report.get('therapist_final', {}).get('risk_level', ''),
                'recommendations': report.get('therapist_final', {}).get('recommendations', []),
            }

        result.append({
            'booking_id': bid,
            'therapist_name': b.get('therapist_name', ''),
            'therapist_title': b.get('therapist_title', ''),
            'therapist_id': str(b.get('therapist_id', '')),
            'patient_name': b.get('patient_name', ''),
            'date': b.get('date', ''),
            'start_time': b.get('start_time', ''),
            'end_time': b.get('end_time', ''),
            'status': b.get('status', ''),
            'session_type': b.get('session_type', ''),
            'session_status': session_status,
            'duration_seconds': duration,
            'duration_display': f'{duration // 60}m' if duration else '',
            'notes_count': notes_count,
            'has_report': report_data is not None,
            'report': report_data,
            'price': b.get('price', 0),
            'currency': b.get('currency', 'INR'),
        })

    return jsonify({'history': result, 'total': len(result)})


@therapist_bp.route('/api/therapist/patient-history', methods=['GET'])
def get_therapist_patient_history():
    """
    All sessions between a specific therapist and patient.
    Includes private notes (therapist can see) + full reports.
    Query: ?therapist_id=X&patient_username=Y
    """
    therapist_id_str = request.args.get('therapist_id', '').strip()
    patient = request.args.get('patient_username', '').strip()

    if not therapist_id_str or not patient:
        return jsonify({'error': 'therapist_id and patient_username required'}), 400

    try:
        tid = ObjectId(therapist_id_str)
    except Exception:
        return jsonify({'error': 'Invalid therapist_id'}), 400

    bookings = list(_db.th_bookings.find({
        'therapist_id': tid,
        'patient_username': patient,
    }).sort('date', -1).limit(100))

    result = []
    for b in bookings:
        bid = b.get('booking_id', '')
        session = _db.th_sessions.find_one({'booking_id': bid})
        duration = session.get('duration_seconds', 0) if session else 0

        # Therapist can see full notes
        notes = list(_db.th_session_notes.find({'booking_id': bid}).sort('timestamp', 1))
        notes_list = [{
            'note': n.get('note', ''),
            'tags': n.get('tags', []),
            'timestamp': n['timestamp'].isoformat() if n.get('timestamp') else '',
        } for n in notes]

        # Therapist can see full report (both AI and final)
        report = _db.th_session_reports.find_one({'booking_id': bid})
        report_data = None
        if report:
            report_data = {
                'status': report.get('status', ''),
                'ai_generated': report.get('ai_generated', {}),
                'therapist_final': report.get('therapist_final', {}),
                'approved_at': report['approved_at'].isoformat() if report.get('approved_at') else None,
            }

        # Message count
        msg_count = _db.th_session_messages.count_documents({
            'booking_id': bid, 'type': {'$ne': 'system'}
        })

        result.append({
            'booking_id': bid,
            'patient_name': b.get('patient_name', ''),
            'date': b.get('date', ''),
            'start_time': b.get('start_time', ''),
            'end_time': b.get('end_time', ''),
            'status': b.get('status', ''),
            'session_type': b.get('session_type', ''),
            'duration_seconds': duration,
            'duration_display': f'{duration // 60}m' if duration else '',
            'messages_count': msg_count,
            'notes': notes_list,
            'report': report_data,
            'price': b.get('price', 0),
        })

    return jsonify({'sessions': result, 'total': len(result)})


@therapist_bp.route('/api/therapist/bookings', methods=['GET'])
def get_therapist_bookings_list():
    """
    Therapist's own bookings list with session status.
    Query: ?username=X
    Returns bookings with active session check for "Start Now" button logic.
    """
    username = request.args.get('username', '').strip()
    if not username:
        return jsonify({'error': 'username required'}), 400

    therapist = _db.th_therapists.find_one({'username': username})
    if therapist is None:
        return jsonify({'error': 'Therapist not found'}), 404

    tid = therapist['_id']
    bookings = list(_db.th_bookings.find({
        'therapist_id': tid,
    }).sort([('date', -1), ('start_time', -1)]).limit(100))

    result = []
    for b in bookings:
        bid = b.get('booking_id', '')
        # Check if session exists and its status
        session = _db.th_sessions.find_one({'booking_id': bid})
        session_active = session.get('status') == 'active' if session else False
        session_completed = session.get('status') == 'completed' if session else False

        result.append({
            'booking_id': bid,
            'patient_name': b.get('patient_name', ''),
            'patient_username': b.get('patient_username', ''),
            'date': b.get('date', ''),
            'start_time': b.get('start_time', ''),
            'end_time': b.get('end_time', ''),
            'status': b.get('status', ''),
            'session_type': b.get('session_type', ''),
            'price': b.get('price', 0),
            'notes': b.get('notes', ''),
            'session_active': session_active,
            'session_completed': session_completed,
            'can_start': b.get('status') == 'confirmed' and not session_active and not session_completed,
        })

    return jsonify({'bookings': result})