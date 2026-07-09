"""
HealthSphere Backend - Main Application File
Mental Health Support System with Modular Architecture
Version: 6.0 - Modular Edition
"""

from config import app, db
from services.chatbot_service import check_ollama_connection
from routes.auth_routes import auth_bp
from routes.journal_routes import journal_bp
from routes.chatbot_routes import chatbot_bp
from routes.report_routes import report_bp

# ============================================================================
# REGISTER BLUEPRINTS
# ============================================================================

app.register_blueprint(auth_bp)
app.register_blueprint(journal_bp)
app.register_blueprint(chatbot_bp)
app.register_blueprint(report_bp)

# ============================================================================
# DATABASE INDEXES
# ============================================================================

def create_indexes():
    """Create MongoDB indexes for optimal performance"""
    try:
        # OTP indexes
        db.otp_verifications.create_index([('email', 1)])
        db.otp_verifications.create_index([('expires_at', 1)], expireAfterSeconds=0)
        print("✅ OTP indexes created!")
        
        # Session indexes
        db.chat_sessions.create_index([('username', 1), ('end_time', -1)])
        db.chats.create_index([('session_id', 1), ('timestamp', 1)])
        print("✅ Session indexes created!")
        
        # Session summary indexes
        db.session_summaries.create_index([('session_id', 1)])
        db.session_summaries.create_index([('username', 1), ('timestamp', -1)])
        print("✅ Session summary indexes created!")
        
    except Exception as e:
        print(f"⚠️  Index creation warning: {e}")

# ============================================================================
# MAIN
# ============================================================================

if __name__ == '__main__':
    print("=" * 60)
    print("🧠 HealthSphere Backend v6.0 - Modular Architecture")
    print("=" * 60)
    print("✨ Features:")
    print("   - Personalized coping strategies")
    print("   - Mental health pattern analysis")
    print("   - Daily, Weekly, Monthly reports")
    print("   - Downloadable PDF reports")
    print("   - Condition detection (depression, anxiety, burnout)")
    print("   - AI Chat with Ollama")
    print("   - Email OTP Verification")
    print("   - Day-by-day therapist-friendly weekly reports")
    print("=" * 60)
    
    # Check email configuration
    if app.config['MAIL_USERNAME'] and app.config['MAIL_PASSWORD']:
        print("✅ Email configuration found!")
    else:
        print("⚠️  Email not configured! Add these to .env:")
        print("   MAIL_USERNAME=your-email@gmail.com")
        print("   MAIL_PASSWORD=your-app-password")
    
    # Create database indexes
    create_indexes()
    
    # Ollama Connection Check
    print("-" * 60)
    from config import OLLAMA_MODEL
    print(f"🤖 Checking Ollama connection (Model: {OLLAMA_MODEL})...")
    ollama_ok, ollama_msg = check_ollama_connection()
    if ollama_ok:
        print(f"✅ Ollama connected! {ollama_msg}")
    else:
        print(f"⚠️  Ollama not available: {ollama_msg}")
        print("   Chat will use fallback responses.")
        print("   To enable AI chat, start Ollama and ensure model is installed.")
        
    print("-" * 60)
    print("🚀 Server: http://localhost:5000")
    print("=" * 60)
    print("\n📁 Modular Structure:")
    print("   ├── config.py (Configuration)")
    print("   ├── models/ (Sentiment, Emotion, Topic detection)")
    print("   ├── services/ (Business logic)")
    print("   ├── routes/ (API endpoints)")
    print("   └── utils/ (Helpers & Constants)")
    print("\n🎉 All modules loaded successfully!")
    print("=" * 60)
    
    app.run(debug=True, port=5000, host='0.0.0.0')