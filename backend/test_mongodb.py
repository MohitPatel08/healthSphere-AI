from dotenv import load_dotenv
import os
from pymongo import MongoClient

# Load environment variables
load_dotenv()

MONGODB_URI = os.getenv('MONGODB_URI')

print("=" * 60)
print("🔍 MongoDB Connection Diagnostics")
print("=" * 60)

if not MONGODB_URI:
    print("❌ MONGODB_URI not found in .env file")
    exit(1)

print(f"📋 URI (partial): {MONGODB_URI[:50]}...")

try:
    # Try to connect
    client = MongoClient(MONGODB_URI)
    
    # Test ping
    client.admin.command('ping')
    print("✅ Connection successful!")
    
    # Get database name from URI
    db_name = MONGODB_URI.split('/')[-1].split('?')[0]
    print(f"📦 Database name from URI: '{db_name}'")
    
    if not db_name or db_name == MONGODB_URI.split('/')[-2]:
        print("❌ ERROR: No database name found in URI!")
        print("   Your URI should end with: .../DATABASE_NAME")
        print("   Example: mongodb+srv://user:pass@cluster.net/healthsphere")
    else:
        db = client[db_name]
        print(f"✅ Database object created: {db.name}")
        
        # Try a test write
        print("\n🧪 Testing write operation...")
        test_collection = db.test_connection
        result = test_collection.insert_one({"test": "hello", "timestamp": "now"})
        print(f"✅ Write successful! ID: {result.inserted_id}")
        
        # Clean up test
        test_collection.delete_one({"_id": result.inserted_id})
        print("✅ Cleanup successful!")
        
        print("\n🎉 Everything looks good! Your MongoDB is working.")

except Exception as e:
    print(f"❌ Error: {e}")
    print(f"\n💡 Common fixes:")
    print("   1. Check your URI format: mongodb+srv://user:pass@cluster.net/DATABASE_NAME")
    print("   2. Make sure password has no special characters or is URL-encoded")
    print("   3. Verify cluster is accessible (check MongoDB Atlas whitelist)")

print("=" * 60)