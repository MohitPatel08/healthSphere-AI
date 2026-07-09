"""
Authentication Service for HealthSphere
Handles user registration and login
"""

from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from config import db


def create_user(username, password, email):
    """Create a new user account"""
    try:
        # Check if email is verified
        verification = db.otp_verifications.find_one({
            'email': email, 'username': username, 'verified': True
        })
        
        if not verification:
            return False, 'Email not verified. Please verify your email first.'
        
        if db.users.find_one({'username': username}):
            return False, 'Username already exists'
        
        if db.users.find_one({'email': email}):
            return False, 'Email already registered'
        
        hashed_password = generate_password_hash(password)
        
        db.users.insert_one({
            'username': username,
            'password': hashed_password,
            'email': email,
            'email_verified': True,
            'created_at': datetime.utcnow()
        })
        
        # Clean up OTP record
        db.otp_verifications.delete_many({'email': email})
        
        return True, 'Account created successfully'
    except Exception as e:
        return False, str(e)


def authenticate_user(username, password):
    """Authenticate user with username and password"""
    try:
        user = db.users.find_one({'username': username})
        if not user or not check_password_hash(user['password'], password):
            return False, 'Invalid credentials'
        
        return True, 'Login successful'
    except Exception as e:
        return False, str(e)


def get_user(username):
    """Get user by username"""
    return db.users.find_one({'username': username})
