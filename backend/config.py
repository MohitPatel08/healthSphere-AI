"""
Configuration file for HealthSphere Mental Health Support System
Contains all app configuration, database setup, and environment variables
"""

import os
from flask import Flask
from flask_cors import CORS
from flask_pymongo import PyMongo
from flask_mail import Mail
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# ============================================================================
# MONGODB CONFIGURATION
# ============================================================================

MONGODB_URI = os.getenv('MONGODB_URI')

if not MONGODB_URI:
    print("❌ ERROR: MONGODB_URI not found in .env file!")
    exit(1)

app.config['MONGO_URI'] = MONGODB_URI
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'your-secret-key')

# Initialize MongoDB
mongo = PyMongo(app)
db = mongo.db

# ============================================================================
# EMAIL CONFIGURATION
# ============================================================================

app.config['MAIL_SERVER'] = os.getenv('MAIL_SERVER', 'smtp.gmail.com')
app.config['MAIL_PORT'] = int(os.getenv('MAIL_PORT', 587))
app.config['MAIL_USE_TLS'] = os.getenv('MAIL_USE_TLS', 'True').lower() == 'true'
app.config['MAIL_USE_SSL'] = os.getenv('MAIL_USE_SSL', 'False').lower() == 'true'
app.config['MAIL_USERNAME'] = os.getenv('MAIL_USERNAME')
app.config['MAIL_PASSWORD'] = os.getenv('MAIL_PASSWORD')
app.config['MAIL_DEFAULT_SENDER'] = os.getenv('MAIL_DEFAULT_SENDER', os.getenv('MAIL_USERNAME'))

# Initialize Mail
mail = Mail(app)

# ============================================================================
# OTP CONFIGURATION
# ============================================================================

OTP_EXPIRY_MINUTES = 10
OTP_LENGTH = 6

# ============================================================================
# OLLAMA CONFIGURATION
# ============================================================================

OLLAMA_API_URL = 'http://localhost:11434/api/generate'
OLLAMA_MODEL = os.getenv('OLLAMA_MODEL', 'llama3.2')
OLLAMA_BASE_URL = 'http://localhost:11434'
OLLAMA_CONNECTED = False