"""
Create default admin user
Run this script once to create an admin account
"""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import hashlib
from datetime import datetime

MONGODB_URL = "mongodb://localhost:27017"
DATABASE_NAME = "restaurant_db"

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

async def create_admin():
    client = AsyncIOMotorClient(MONGODB_URL)
    db = client[DATABASE_NAME]
    
    # Check if admin exists
    existing_admin = await db.users.find_one({"email": "admin@restaurant.com"})
    
    if existing_admin:
        print("❌ Admin user already exists")
        return
    
    # Create admin user
    admin_user = {
        "email": "admin@restaurant.com",
        "full_name": "Admin User",
        "password": hash_password("admin123"),  # Change this password!
        "role": "admin",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await db.users.insert_one(admin_user)
    print(f"✅ Admin user created successfully!")
    print(f"   Email: admin@restaurant.com")
    print(f"   Password: admin123")
    print(f"   ⚠️  Please change the password after first login!")
    
    # Also create a regular user for testing
    test_user = {
        "email": "user@restaurant.com",
        "full_name": "Test User",
        "password": hash_password("user123"),
        "role": "user",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    await db.users.insert_one(test_user)
    print(f"\n✅ Test user created successfully!")
    print(f"   Email: user@restaurant.com")
    print(f"   Password: user123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_admin())
