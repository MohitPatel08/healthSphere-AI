from pymongo import MongoClient
from werkzeug.security import generate_password_hash
from dotenv import load_dotenv
import os

load_dotenv()

MONGODB_URI = os.getenv('MONGODB_URI')
if not MONGODB_URI:
    print("ERROR: MONGODB_URI not found in .env file")
    exit(1)

client = MongoClient(MONGODB_URI)
db = client.get_default_database()

USERNAME = 'ptl66448'
NEW_PASSWORD = 'Demo@12345'

user = db.users.find_one({'username': USERNAME})
if not user:
    print(f"ERROR: User '{USERNAME}' not found in database!")
    all_users = [u['username'] for u in db.users.find({}, {'username': 1})]
    print(f"Users in DB: {all_users}")
else:
    new_hash = generate_password_hash(NEW_PASSWORD)
    result = db.users.update_one({'username': USERNAME}, {'$set': {'password': new_hash}})
    print(f"Matched: {result.matched_count} | Modified: {result.modified_count}")
    print(f"Password for '{USERNAME}' has been reset to: {NEW_PASSWORD}")
    print("You can now login!")

client.close()