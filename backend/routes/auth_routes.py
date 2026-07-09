"""
Authentication Routes for HealthSphere
"""

from flask import Blueprint, request, jsonify
import re
from datetime import datetime, timedelta
from services.auth_service import create_user, authenticate_user
from services.otp_service import generate_otp, send_otp_email, verify_stored_otp
from config import db, OTP_EXPIRY_MINUTES

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/', methods=['GET'])
def home():
    return jsonify({'message': '🧠 HealthSphere API v6.0 - With Email OTP Verification', 'status': 'healthy'})

@auth_bp.route('/api/send-otp', methods=['POST'])
def send_otp():
    """Send OTP to email for verification"""
    try:
        data = request.get_json()
        email = data.get('email', '').strip().lower()
        username = data.get('username', '').strip()
        
        if not email or not username:
            return jsonify({'error': 'Email and username are required'}), 400
        
        if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email):
            return jsonify({'error': 'Invalid email format'}), 400
        
        if db.users.find_one({'email': email}):
            return jsonify({'error': 'Email already registered'}), 400
        
        if db.users.find_one({'username': username}):
            return jsonify({'error': 'Username already taken'}), 400
        
        recent_otp = db.otp_verifications.find_one({
            'email': email, 'created_at': {'$gt': datetime.utcnow() - timedelta(minutes=1)}
        })
        if recent_otp:
            return jsonify({'error': 'Please wait before requesting another OTP', 'wait_seconds': 60}), 429
        
        otp = generate_otp()
        db.otp_verifications.delete_many({'email': email})
        
        db.otp_verifications.insert_one({
            'email': email, 'username': username, 'otp': otp, 'verified': False,
            'created_at': datetime.utcnow(), 'expires_at': datetime.utcnow() + timedelta(minutes=OTP_EXPIRY_MINUTES)
        })
        
        success, message = send_otp_email(email, otp, username)
        if success:
            return jsonify({'message': 'OTP sent successfully', 'email': email, 'expires_in_minutes': OTP_EXPIRY_MINUTES}), 200
        else:
            db.otp_verifications.delete_many({'email': email})
            return jsonify({'error': f'Failed to send OTP: {message}'}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/api/verify-otp', methods=['POST'])
def verify_otp():
    """Verify the OTP entered by user"""
    try:
        data = request.get_json()
        email = data.get('email', '').strip().lower()
        otp = data.get('otp', '').strip()
        
        if not email or not otp:
            return jsonify({'error': 'Email and OTP are required'}), 400
        
        success, message = verify_stored_otp(email, otp)
        if success:
            return jsonify({'verified': True, 'message': message, 'email': email}), 200
        else:
            return jsonify({'verified': False, 'error': message}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/api/resend-otp', methods=['POST'])
def resend_otp():
    """Resend OTP to email"""
    try:
        data = request.get_json()
        email = data.get('email', '').strip().lower()
        username = data.get('username', '').strip()
        
        if not email or not username:
            return jsonify({'error': 'Email and username are required'}), 400
        
        recent_otp = db.otp_verifications.find_one({
            'email': email, 'created_at': {'$gt': datetime.utcnow() - timedelta(seconds=30)}
        })
        if recent_otp:
            wait_time = 30 - int((datetime.utcnow() - recent_otp['created_at']).total_seconds())
            return jsonify({'error': f'Please wait {wait_time} seconds', 'wait_seconds': wait_time}), 429
        
        otp = generate_otp()
        db.otp_verifications.delete_many({'email': email})
        
        db.otp_verifications.insert_one({
            'email': email, 'username': username, 'otp': otp, 'verified': False,
            'created_at': datetime.utcnow(), 'expires_at': datetime.utcnow() + timedelta(minutes=OTP_EXPIRY_MINUTES)
        })
        
        success, message = send_otp_email(email, otp, username)
        if success:
            return jsonify({'message': 'OTP resent successfully', 'expires_in_minutes': OTP_EXPIRY_MINUTES}), 200
        else:
            return jsonify({'error': f'Failed to send OTP: {message}'}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/api/signup', methods=['POST'])
def signup():
    """Create new user account (requires verified email)"""
    try:
        data = request.get_json()
        username = data.get('username', '').strip()
        password = data.get('password', '')
        email = data.get('email', '').strip().lower()
        
        if not username or not password or not email:
            return jsonify({'error': 'Username, password, and email are required'}), 400
        
        if len(password) < 6:
            return jsonify({'error': 'Password must be at least 6 characters'}), 400
        
        success, message = create_user(username, password, email)
        if success:
            return jsonify({'message': message, 'username': username}), 201
        else:
            return jsonify({'error': message}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        username = data.get('username', '').strip()
        password = data.get('password', '')
        
        success, message = authenticate_user(username, password)
        if success:
            return jsonify({'message': message, 'username': username}), 200
        else:
            return jsonify({'error': message}), 401
    except Exception as e:
        return jsonify({'error': str(e)}), 500
