"""
OTP Service for HealthSphere
Handles OTP generation, verification, and email sending
"""

import random
import string
from datetime import datetime, timedelta
from flask_mail import Message
from config import mail, db, OTP_EXPIRY_MINUTES, OTP_LENGTH


def generate_otp(length=6):
    """Generate a random numeric OTP"""
    return ''.join(random.choices(string.digits, k=length))


def send_otp_email(email, otp, username):
    """Send OTP to user's email"""
    try:
        subject = "🔐 HealthSphere - Verify Your Email"
        
        html_body = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f7fa; margin: 0; padding: 20px; }}
                .container {{ max-width: 500px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }}
                .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; }}
                .header h1 {{ color: white; margin: 0; font-size: 28px; }}
                .header p {{ color: rgba(255,255,255,0.9); margin: 10px 0 0; }}
                .content {{ padding: 40px 30px; text-align: center; }}
                .otp-box {{ background: linear-gradient(135deg, #f5f7fa 0%, #e4e9f2 100%); border-radius: 12px; padding: 25px; margin: 25px 0; }}
                .otp-code {{ font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #667eea; font-family: 'Courier New', monospace; }}
                .message {{ color: #64748b; font-size: 15px; line-height: 1.6; }}
                .warning {{ background: #fef3c7; border-radius: 8px; padding: 12px; margin-top: 20px; color: #92400e; font-size: 13px; }}
                .footer {{ background: #f8fafc; padding: 20px; text-align: center; color: #94a3b8; font-size: 12px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🧠 HealthSphere</h1>
                    <p>Email Verification</p>
                </div>
                <div class="content">
                    <p class="message">Hi <strong>{username}</strong>,</p>
                    <p class="message">Please use the verification code below to complete your registration:</p>
                    <div class="otp-box">
                        <div class="otp-code">{otp}</div>
                    </div>
                    <p class="message">This code will expire in <strong>{OTP_EXPIRY_MINUTES} minutes</strong>.</p>
                    <div class="warning">⚠️ If you didn't request this code, please ignore this email.</div>
                </div>
                <div class="footer">
                    <p>© 2024 HealthSphere - Your Mental Wellness Companion</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        text_body = f"HealthSphere - Email Verification\n\nHi {username},\n\nYour verification code is: {otp}\n\nThis code will expire in {OTP_EXPIRY_MINUTES} minutes.\n\n- HealthSphere Team"
        
        msg = Message(subject=subject, recipients=[email], body=text_body, html=html_body)
        mail.send(msg)
        return True, "OTP sent successfully"
    except Exception as e:
        print(f"Email sending error: {e}")
        return False, str(e)


def verify_stored_otp(email, otp):
    """Verify OTP from database"""
    try:
        otp_record = db.otp_verifications.find_one({
            'email': email.lower(), 'otp': otp, 'verified': False,
            'expires_at': {'$gt': datetime.utcnow()}
        })
        
        if not otp_record:
            expired = db.otp_verifications.find_one({'email': email.lower(), 'otp': otp, 'verified': False})
            if expired:
                return False, "OTP has expired. Please request a new one."
            return False, "Invalid OTP. Please check and try again."
        
        db.otp_verifications.update_one(
            {'_id': otp_record['_id']},
            {'$set': {'verified': True, 'verified_at': datetime.utcnow()}}
        )
        return True, "Email verified successfully"
    except Exception as e:
        print(f"OTP verification error: {e}")
        return False, str(e)
