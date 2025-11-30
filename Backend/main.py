"""
3D Restaurant Food Ordering Platform - FastAPI Backend
========================================================
A complete food ordering system with 3D dish visualization,
cart management, and order processing.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, status, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from bson import ObjectId
from datetime import datetime, timedelta
from pathlib import Path
import jwt
import hashlib
import secrets

# ============================================
# CONFIGURATION
# ============================================

# MongoDB connection string - update with your credentials
MONGODB_URL = "mongodb://localhost:27017"
DATABASE_NAME = "restaurant_db"

# JWT Configuration
SECRET_KEY = "your-secret-key-change-in-production-" + secrets.token_hex(16)
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

# ============================================
# DATABASE CONNECTION
# ============================================

# MongoDB client (will be initialized on startup)
client: AsyncIOMotorClient = None
db = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for startup and shutdown events"""
    # Startup: Connect to MongoDB
    global client, db
    try:
        client = AsyncIOMotorClient(MONGODB_URL)
        db = client[DATABASE_NAME]
        # Test the connection
        await client.admin.command('ping')
        print("✅ Successfully connected to MongoDB!")
    except Exception as e:
        print(f"❌ Failed to connect to MongoDB: {e}")
        print("💡 Make sure MongoDB is running on localhost:27017")
    
    yield  # Application runs here
    
    # Shutdown: Close MongoDB connection
    if client:
        client.close()
        print("MongoDB connection closed.")


# Initialize FastAPI app with lifespan
app = FastAPI(
    title="3D Restaurant API",
    description="A food ordering platform with 3D dish visualization and cart management",
    version="1.0.0",
    lifespan=lifespan
)

# Get the path to Frontend directory
FRONTEND_DIR = Path(__file__).parent.parent / "Frontend"

# Mount static files (CSS, JS)
app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")

# Enable CORS so frontend can communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================
# PYDANTIC MODELS (Data Validation)
# ============================================

class PyObjectId(ObjectId):
    """Custom ObjectId type for Pydantic"""
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v, handler):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, core_schema, handler):
        return {"type": "string"}


class ProductBase(BaseModel):
    """Base model for dish/menu item"""
    name: str = Field(..., min_length=1, max_length=100, description="Dish name")
    description: str = Field(..., max_length=500, description="Dish description")
    price: float = Field(..., gt=0, description="Dish price")
    category: str = Field(..., description="Dish category (Starters, Main Course, Desserts, etc.)")
    color: str = Field(default="#3498db", description="Dish color (hex) for 3D display")
    shape: str = Field(default="box", description="3D shape: box, sphere, cylinder, torus, model")
    model_url: Optional[str] = Field(None, description="URL to 3D model file (.glb or .gltf)")
    is_veg: bool = Field(default=True, description="Is vegetarian")
    is_available: bool = Field(default=True, description="Is currently available")
    prep_time: int = Field(default=20, description="Preparation time in minutes")
    spice_level: str = Field(default="Medium", description="Spice level: Mild, Medium, Hot, Extra Hot")
    
    class Config:
        json_schema_extra = {
            "example": {
                "name": "Margherita Pizza",
                "description": "Classic Italian pizza with fresh mozzarella and basil",
                "price": 12.99,
                "category": "Main Course",
                "color": "#e74c3c",
                "shape": "cylinder",
                "model_url": None,
                "is_veg": True,
                "is_available": True,
                "prep_time": 15,
                "spice_level": "Mild"
            }
        }


class ProductCreate(ProductBase):
    """Model for creating a new product"""
    pass


class ProductUpdate(BaseModel):
    """Model for updating a dish (all fields optional)"""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    price: Optional[float] = Field(None, gt=0)
    category: Optional[str] = None
    color: Optional[str] = None
    shape: Optional[str] = None
    model_url: Optional[str] = None
    is_veg: Optional[bool] = None
    is_available: Optional[bool] = None
    prep_time: Optional[int] = None
    spice_level: Optional[str] = None


class ProductResponse(ProductBase):
    """Model for dish response (includes id and timestamps)"""
    id: str = Field(..., description="Dish ID")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
    model_url: Optional[str] = None
    is_veg: bool = True
    is_available: bool = True
    prep_time: int = 20
    spice_level: str = "Medium"

    class Config:
        populate_by_name = True


# ============================================
# CART MODELS
# ============================================

class CartItem(BaseModel):
    """Individual item in cart"""
    dish_id: str = Field(..., description="Dish ID")
    dish_name: str = Field(..., description="Dish name")
    price: float = Field(..., description="Price per item")
    quantity: int = Field(..., ge=1, description="Quantity")
    subtotal: float = Field(..., description="Subtotal (price * quantity)")


class CartResponse(BaseModel):
    """Cart response"""
    items: List[CartItem] = Field(default=[], description="Items in cart")
    total_items: int = Field(default=0, description="Total number of items")
    total_amount: float = Field(default=0.0, description="Total cart amount")


# ============================================
# ORDER MODELS
# ============================================

class OrderItem(BaseModel):
    """Item in an order"""
    dish_id: str
    dish_name: str
    price: float
    quantity: int
    subtotal: float


class OrderCreate(BaseModel):
    """Create new order"""
    customer_name: str = Field(..., min_length=1, max_length=100)
    customer_phone: str = Field(..., pattern=r"^\+?[\d\s\-()]+$")
    delivery_address: str = Field(..., min_length=10, max_length=500)
    items: List[OrderItem] = Field(..., min_items=1)
    special_instructions: Optional[str] = Field(None, max_length=500)


class OrderResponse(BaseModel):
    """Order response"""
    id: str
    order_number: str
    customer_name: str
    customer_phone: str
    delivery_address: str
    items: List[OrderItem]
    total_amount: float
    status: str = "Pending"  # Pending, Confirmed, Preparing, Out for Delivery, Delivered, Cancelled
    special_instructions: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    estimated_delivery: Optional[datetime] = None

    class Config:
        populate_by_name = True


# ============================================
# AUTHENTICATION MODELS
# ============================================

class UserBase(BaseModel):
    """Base user model"""
    email: EmailStr
    full_name: str = Field(..., min_length=1, max_length=100)
    role: str = Field(default="user", description="user or admin")


class UserCreate(UserBase):
    """Create new user"""
    password: str = Field(..., min_length=6)


class UserLogin(BaseModel):
    """Login credentials"""
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    """User response"""
    id: str
    email: str
    full_name: str
    role: str
    created_at: datetime


class Token(BaseModel):
    """JWT token response"""
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ============================================
# AUTHENTICATION HELPERS
# ============================================

security = HTTPBearer()


def hash_password(password: str) -> str:
    """Hash password using SHA-256"""
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password"""
    return hash_password(plain_password) == hashed_password


def create_access_token(data: dict) -> str:
    """Create JWT token"""
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> dict:
    """Decode JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current authenticated user"""
    token = credentials.credentials
    payload = decode_token(token)
    user_id = payload.get("user_id")
    
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid authentication")
    
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user


async def get_admin_user(user: dict = Depends(get_current_user)):
    """Verify user is admin"""
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ============================================
# HELPER FUNCTIONS
# ============================================

def product_helper(product: dict) -> dict:
    """Convert MongoDB document to response format"""
    return {
        "id": str(product["_id"]),
        "name": product["name"],
        "description": product["description"],
        "price": product["price"],
        "category": product["category"],
        "color": product.get("color", "#3498db"),
        "shape": product.get("shape", "box"),
        "model_url": product.get("model_url"),
        "is_veg": product.get("is_veg", True),
        "is_available": product.get("is_available", True),
        "prep_time": product.get("prep_time", 20),
        "spice_level": product.get("spice_level", "Medium"),
        "created_at": product.get("created_at", datetime.utcnow()),
        "updated_at": product.get("updated_at", datetime.utcnow())
    }


def order_helper(order: dict) -> dict:
    """Convert MongoDB order document to response format"""
    return {
        "id": str(order["_id"]),
        "order_number": order["order_number"],
        "customer_name": order["customer_name"],
        "customer_phone": order["customer_phone"],
        "delivery_address": order["delivery_address"],
        "items": order["items"],
        "total_amount": order["total_amount"],
        "status": order.get("status", "Pending"),
        "special_instructions": order.get("special_instructions"),
        "created_at": order.get("created_at", datetime.utcnow()),
        "updated_at": order.get("updated_at", datetime.utcnow()),
        "estimated_delivery": order.get("estimated_delivery")
    }


# ============================================
# API ROUTES
# ============================================
# ============================================
# FRONTEND ROUTES (HTML Pages)
# ============================================

@app.get("/", response_class=HTMLResponse, tags=["Frontend"])
async def home():
    """Serve customer homepage"""
    file_path = FRONTEND_DIR / "restaurant.html"
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Homepage not found")
    return FileResponse(file_path)


@app.get("/admin", response_class=HTMLResponse, tags=["Frontend"])
async def admin_page():
    """Serve admin panel"""
    file_path = FRONTEND_DIR / "admin.html"
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Admin page not found")
    return FileResponse(file_path)


# ============================================
# API ROUTES
# ============================================

@app.get("/api", tags=["Root"])
async def api_root():
    """API welcome endpoint"""
    return {
        "message": "Welcome to 3D Restaurant Ordering Platform API! 🍕🚀",
        "docs": "/docs",
        "endpoints": {
            "home": "/",
            "admin": "/admin",
            "menu": "/api/products",
            "categories": "/api/categories",
            "cart": "/api/cart",
            "orders": "/api/orders",
            "auth": "/api/auth"
        }
    }


# ----- PRODUCT CRUD OPERATIONS -----

@app.post("/api/products", response_model=ProductResponse, status_code=status.HTTP_201_CREATED, tags=["Products"])
async def create_product(product: ProductCreate):
    """
    Create a new product
    
    - **name**: Product name (required)
    - **description**: Product description (required)
    - **price**: Product price in dollars (required, must be > 0)
    - **category**: Product category (required)
    - **color**: Hex color code for 3D display (optional, default: #3498db)
    - **shape**: 3D shape type (optional, default: box)
    """
    product_dict = product.model_dump()
    product_dict["created_at"] = datetime.utcnow()
    product_dict["updated_at"] = datetime.utcnow()
    
    result = await db.products.insert_one(product_dict)
    created_product = await db.products.find_one({"_id": result.inserted_id})
    
    return product_helper(created_product)


@app.get("/api/products", response_model=List[ProductResponse], tags=["Products"])
async def get_all_products(
    category: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    skip: int = 0,
    limit: int = 100
):
    """
    Get all products with optional filtering
    
    - **category**: Filter by category
    - **min_price**: Filter by minimum price
    - **max_price**: Filter by maximum price
    - **skip**: Number of products to skip (pagination)
    - **limit**: Maximum number of products to return
    """
    query = {}
    
    if category:
        query["category"] = category
    
    if min_price is not None or max_price is not None:
        query["price"] = {}
        if min_price is not None:
            query["price"]["$gte"] = min_price
        if max_price is not None:
            query["price"]["$lte"] = max_price
    
    products = await db.products.find(query).skip(skip).limit(limit).to_list(limit)
    return [product_helper(product) for product in products]


@app.get("/api/products/{product_id}", response_model=ProductResponse, tags=["Products"])
async def get_product(product_id: str):
    """Get a single product by ID"""
    if not ObjectId.is_valid(product_id):
        raise HTTPException(status_code=400, detail="Invalid product ID format")
    
    product = await db.products.find_one({"_id": ObjectId(product_id)})
    
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    return product_helper(product)


# ============================================
# AUTHENTICATION ROUTES
# ============================================

@app.post("/api/auth/register", response_model=Token, tags=["Authentication"])
async def register(user_data: UserCreate):
    """Register new user"""
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user document
    user_dict = {
        "email": user_data.email,
        "full_name": user_data.full_name,
        "password": hash_password(user_data.password),
        "role": user_data.role,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await db.users.insert_one(user_dict)
    user_dict["_id"] = result.inserted_id
    
    # Create token
    token = create_access_token({"user_id": str(result.inserted_id), "role": user_data.role})
    
    user_response = UserResponse(
        id=str(result.inserted_id),
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role,
        created_at=user_dict["created_at"]
    )
    
    return Token(access_token=token, user=user_response)


@app.post("/api/auth/login", response_model=Token, tags=["Authentication"])
async def login(credentials: UserLogin):
    """Login user"""
    user = await db.users.find_one({"email": credentials.email})
    
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Create token
    token = create_access_token({"user_id": str(user["_id"]), "role": user["role"]})
    
    user_response = UserResponse(
        id=str(user["_id"]),
        email=user["email"],
        full_name=user["full_name"],
        role=user["role"],
        created_at=user["created_at"]
    )
    
    return Token(access_token=token, user=user_response)


@app.get("/api/auth/me", response_model=UserResponse, tags=["Authentication"])
async def get_current_user_info(user: dict = Depends(get_current_user)):
    """Get current user info"""
    return UserResponse(
        id=str(user["_id"]),
        email=user["email"],
        full_name=user["full_name"],
        role=user["role"],
        created_at=user["created_at"]
    )


# ============================================
# ADMIN ROUTES (Protected)
# ============================================

@app.get("/api/admin/orders", response_model=List[OrderResponse], tags=["Admin"])
async def admin_get_all_orders(admin: dict = Depends(get_admin_user)):
    """Admin: Get all orders"""
    orders = []
    async for order in db.orders.find().sort("created_at", -1):
        orders.append(order_helper(order))
    return orders


@app.put("/api/admin/orders/{order_id}/status", tags=["Admin"])
async def admin_update_order_status(
    order_id: str, 
    new_status: str,
    admin: dict = Depends(get_admin_user)
):
    """Admin: Update order status"""
    valid_statuses = ["Pending", "Confirmed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"]
    if new_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    if not ObjectId.is_valid(order_id):
        raise HTTPException(status_code=400, detail="Invalid order ID")
    
    result = await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"status": new_status, "updated_at": datetime.utcnow()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    
    order = await db.orders.find_one({"_id": ObjectId(order_id)})
    return order_helper(order)


@app.post("/api/admin/products", response_model=ProductResponse, status_code=status.HTTP_201_CREATED, tags=["Admin"])
async def admin_create_product(product: ProductCreate, admin: dict = Depends(get_admin_user)):
    """Admin: Create a new product"""
    product_dict = product.model_dump()
    product_dict["created_at"] = datetime.utcnow()
    product_dict["updated_at"] = datetime.utcnow()
    
    result = await db.products.insert_one(product_dict)
    product_dict["_id"] = result.inserted_id
    
    return product_helper(product_dict)


@app.put("/api/admin/products/{product_id}", response_model=ProductResponse, tags=["Admin"])
async def admin_update_product(
    product_id: str, 
    product: ProductUpdate,
    admin: dict = Depends(get_admin_user)
):
    """Admin: Update a product by ID"""
    if not ObjectId.is_valid(product_id):
        raise HTTPException(status_code=400, detail="Invalid product ID format")
    
    update_data = {k: v for k, v in product.model_dump().items() if v is not None}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    update_data["updated_at"] = datetime.utcnow()
    
    result = await db.products.update_one(
        {"_id": ObjectId(product_id)},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    updated_product = await db.products.find_one({"_id": ObjectId(product_id)})
    return product_helper(updated_product)


@app.delete("/api/admin/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["Admin"])
async def admin_delete_product(product_id: str, admin: dict = Depends(get_admin_user)):
    """Admin: Delete a product by ID"""
    if not ObjectId.is_valid(product_id):
        raise HTTPException(status_code=400, detail="Invalid product ID format")
    
    result = await db.products.delete_one({"_id": ObjectId(product_id)})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    return None


@app.put("/api/products/{product_id}", response_model=ProductResponse, tags=["Products"])
async def update_product(product_id: str, product: ProductUpdate):
    """Update a product by ID"""
    if not ObjectId.is_valid(product_id):
        raise HTTPException(status_code=400, detail="Invalid product ID format")
    
    # Only include fields that were provided
    update_data = {k: v for k, v in product.model_dump().items() if v is not None}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    update_data["updated_at"] = datetime.utcnow()
    
    result = await db.products.update_one(
        {"_id": ObjectId(product_id)},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    updated_product = await db.products.find_one({"_id": ObjectId(product_id)})
    return product_helper(updated_product)


@app.delete("/api/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["Products"])
async def delete_product(product_id: str):
    """Delete a product by ID"""
    if not ObjectId.is_valid(product_id):
        raise HTTPException(status_code=400, detail="Invalid product ID format")
    
    result = await db.products.delete_one({"_id": ObjectId(product_id)})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    return None


# ----- CATEGORY ROUTES -----

@app.get("/api/categories", tags=["Categories"])
async def get_categories():
    """Get all unique product categories"""
    categories = await db.products.distinct("category")
    return {"categories": categories}


# ----- STATISTICS -----

@app.get("/api/stats", tags=["Statistics"])
async def get_statistics():
    """Get product statistics"""
    pipeline = [
        {
            "$group": {
                "_id": None,
                "total_products": {"$sum": 1},
                "average_price": {"$avg": "$price"},
                "min_price": {"$min": "$price"},
                "max_price": {"$max": "$price"}
            }
        }
    ]
    
    result = await db.products.aggregate(pipeline).to_list(1)
    
    if not result:
        return {
            "total_products": 0,
            "average_price": 0,
            "min_price": 0,
            "max_price": 0
        }
    
    stats = result[0]
    del stats["_id"]
    return stats


# ============================================
# CART ROUTES
# ============================================

# In-memory cart storage (for simplicity - use database in production)
carts = {}

@app.get("/api/cart/{session_id}", response_model=CartResponse, tags=["Cart"])
async def get_cart(session_id: str):
    """Get cart for a session"""
    cart = carts.get(session_id, {"items": [], "total_items": 0, "total_amount": 0.0})
    return cart


@app.post("/api/cart/{session_id}/add", response_model=CartResponse, tags=["Cart"])
async def add_to_cart(session_id: str, dish_id: str, quantity: int = 1):
    """Add item to cart"""
    # Fetch dish details
    if not ObjectId.is_valid(dish_id):
        raise HTTPException(status_code=400, detail="Invalid dish ID")
    
    dish = await db.products.find_one({"_id": ObjectId(dish_id)})
    if not dish:
        raise HTTPException(status_code=404, detail="Dish not found")
    
    if not dish.get("is_available", True):
        raise HTTPException(status_code=400, detail="Dish is not available")
    
    # Initialize cart if needed
    if session_id not in carts:
        carts[session_id] = {"items": [], "total_items": 0, "total_amount": 0.0}
    
    cart = carts[session_id]
    
    # Check if item already in cart
    existing_item = next((item for item in cart["items"] if item["dish_id"] == dish_id), None)
    
    if existing_item:
        existing_item["quantity"] += quantity
        existing_item["subtotal"] = existing_item["quantity"] * existing_item["price"]
    else:
        cart["items"].append({
            "dish_id": dish_id,
            "dish_name": dish["name"],
            "price": dish["price"],
            "quantity": quantity,
            "subtotal": dish["price"] * quantity
        })
    
    # Recalculate totals
    cart["total_items"] = sum(item["quantity"] for item in cart["items"])
    cart["total_amount"] = sum(item["subtotal"] for item in cart["items"])
    
    return cart


@app.put("/api/cart/{session_id}/update", response_model=CartResponse, tags=["Cart"])
async def update_cart_item(session_id: str, dish_id: str, quantity: int):
    """Update item quantity in cart"""
    if session_id not in carts:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    cart = carts[session_id]
    item = next((item for item in cart["items"] if item["dish_id"] == dish_id), None)
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found in cart")
    
    if quantity <= 0:
        cart["items"].remove(item)
    else:
        item["quantity"] = quantity
        item["subtotal"] = item["price"] * quantity
    
    # Recalculate totals
    cart["total_items"] = sum(item["quantity"] for item in cart["items"])
    cart["total_amount"] = sum(item["subtotal"] for item in cart["items"])
    
    return cart


@app.delete("/api/cart/{session_id}/remove/{dish_id}", response_model=CartResponse, tags=["Cart"])
async def remove_from_cart(session_id: str, dish_id: str):
    """Remove item from cart"""
    if session_id not in carts:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    cart = carts[session_id]
    item = next((item for item in cart["items"] if item["dish_id"] == dish_id), None)
    
    if item:
        cart["items"].remove(item)
    
    # Recalculate totals
    cart["total_items"] = sum(item["quantity"] for item in cart["items"])
    cart["total_amount"] = sum(item["subtotal"] for item in cart["items"])
    
    return cart


@app.delete("/api/cart/{session_id}", tags=["Cart"])
async def clear_cart(session_id: str):
    """Clear entire cart"""
    if session_id in carts:
        del carts[session_id]
    return {"message": "Cart cleared"}


# ============================================
# ORDER ROUTES
# ============================================

@app.post("/api/orders", response_model=OrderResponse, status_code=status.HTTP_201_CREATED, tags=["Orders"])
async def create_order(order: OrderCreate):
    """Create a new order"""
    import random
    
    # Generate order number
    order_number = f"ORD{random.randint(10000, 99999)}"
    
    # Calculate total
    total_amount = sum(item.subtotal for item in order.items)
    
    # Calculate estimated delivery (prep time + 30 min delivery)
    max_prep_time = 0
    for item in order.items:
        dish = await db.products.find_one({"_id": ObjectId(item.dish_id)})
        if dish:
            max_prep_time = max(max_prep_time, dish.get("prep_time", 20))
    
    from datetime import timedelta
    estimated_delivery = datetime.utcnow() + timedelta(minutes=max_prep_time + 30)
    
    order_dict = {
        "order_number": order_number,
        "customer_name": order.customer_name,
        "customer_phone": order.customer_phone,
        "delivery_address": order.delivery_address,
        "items": [item.model_dump() for item in order.items],
        "total_amount": total_amount,
        "status": "Pending",
        "special_instructions": order.special_instructions,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "estimated_delivery": estimated_delivery
    }
    
    result = await db.orders.insert_one(order_dict)
    created_order = await db.orders.find_one({"_id": result.inserted_id})
    
    return order_helper(created_order)


@app.get("/api/orders", response_model=List[OrderResponse], tags=["Orders"])
async def get_all_orders(
    status_filter: Optional[str] = None,
    skip: int = 0,
    limit: int = 50
):
    """Get all orders with optional status filter"""
    query = {}
    if status_filter:
        query["status"] = status_filter
    
    orders = await db.orders.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [order_helper(order) for order in orders]


@app.get("/api/orders/{order_id}", response_model=OrderResponse, tags=["Orders"])
async def get_order(order_id: str):
    """Get a single order by ID"""
    if not ObjectId.is_valid(order_id):
        raise HTTPException(status_code=400, detail="Invalid order ID")
    
    order = await db.orders.find_one({"_id": ObjectId(order_id)})
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    return order_helper(order)


@app.get("/api/orders/number/{order_number}", response_model=OrderResponse, tags=["Orders"])
async def get_order_by_number(order_number: str):
    """Get order by order number"""
    order = await db.orders.find_one({"order_number": order_number})
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    return order_helper(order)


@app.put("/api/orders/{order_id}/status", response_model=OrderResponse, tags=["Orders"])
async def update_order_status(order_id: str, new_status: str):
    """Update order status"""
    valid_statuses = ["Pending", "Confirmed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"]
    
    if new_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    if not ObjectId.is_valid(order_id):
        raise HTTPException(status_code=400, detail="Invalid order ID")
    
    result = await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"status": new_status, "updated_at": datetime.utcnow()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    
    updated_order = await db.orders.find_one({"_id": ObjectId(order_id)})
    return order_helper(updated_order)


# ============================================
# SEED DATA (for testing)
# ============================================

@app.post("/api/seed", tags=["Development"])
async def seed_database():
    """
    Seed the database with sample restaurant dishes
    WARNING: This will clear existing dishes!
    """
    # Clear existing products
    await db.products.delete_many({})
    
    # Sample restaurant dishes
    sample_products = [
        {
            "name": "Margherita Pizza",
            "description": "Classic Italian pizza with fresh tomato sauce, mozzarella, and basil",
            "price": 12.99,
            "category": "Pizza",
            "color": "#e74c3c",
            "shape": "model",
            "model_url": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Avocado/glTF-Binary/Avocado.glb",
            "is_veg": True,
            "is_available": True,
            "prep_time": 15,
            "spice_level": "Mild",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Chicken Burger",
            "description": "Juicy grilled chicken burger with lettuce, tomato, and special sauce",
            "price": 9.99,
            "category": "Burgers",
            "color": "#f39c12",
            "shape": "model",
            "model_url": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/BoomBox/glTF-Binary/BoomBox.glb",
            "is_veg": False,
            "is_available": True,
            "prep_time": 12,
            "spice_level": "Mild",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Veg Spring Rolls",
            "description": "Crispy vegetable spring rolls served with sweet chili sauce",
            "price": 6.99,
            "category": "Starters",
            "color": "#f1c40f",
            "shape": "cylinder",
            "is_veg": True,
            "is_available": True,
            "prep_time": 10,
            "spice_level": "Mild",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Spicy Chicken Wings",
            "description": "Crispy chicken wings tossed in spicy buffalo sauce",
            "price": 11.99,
            "category": "Starters",
            "color": "#e74c3c",
            "shape": "box",
            "is_veg": False,
            "is_available": True,
            "prep_time": 18,
            "spice_level": "Hot",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Butter Chicken",
            "description": "Tender chicken in rich tomato and cream sauce with aromatic spices",
            "price": 15.99,
            "category": "Main Course",
            "color": "#e67e22",
            "shape": "model",
            "model_url": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Duck/glTF-Binary/Duck.glb",
            "is_veg": False,
            "is_available": True,
            "prep_time": 25,
            "spice_level": "Medium",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Paneer Tikka Masala",
            "description": "Cottage cheese cubes in creamy tomato gravy with Indian spices",
            "price": 13.99,
            "category": "Main Course",
            "color": "#e74c3c",
            "shape": "box",
            "is_veg": True,
            "is_available": True,
            "prep_time": 20,
            "spice_level": "Medium",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Pasta Carbonara",
            "description": "Creamy pasta with bacon, eggs, parmesan, and black pepper",
            "price": 14.99,
            "category": "Pasta",
            "color": "#f39c12",
            "shape": "model",
            "model_url": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Lantern/glTF-Binary/Lantern.glb",
            "is_veg": False,
            "is_available": True,
            "prep_time": 15,
            "spice_level": "Mild",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Caesar Salad",
            "description": "Fresh romaine lettuce with Caesar dressing, croutons, and parmesan",
            "price": 8.99,
            "category": "Salads",
            "color": "#2ecc71",
            "shape": "sphere",
            "is_veg": True,
            "is_available": True,
            "prep_time": 8,
            "spice_level": "Mild",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Chocolate Lava Cake",
            "description": "Warm chocolate cake with molten center, served with vanilla ice cream",
            "price": 7.99,
            "category": "Desserts",
            "color": "#8B4513",
            "shape": "model",
            "model_url": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/WaterBottle/glTF-Binary/WaterBottle.glb",
            "is_veg": True,
            "is_available": True,
            "prep_time": 12,
            "spice_level": "Mild",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Tiramisu",
            "description": "Classic Italian dessert with coffee-soaked ladyfingers and mascarpone",
            "price": 8.99,
            "category": "Desserts",
            "color": "#d4a574",
            "shape": "box",
            "is_veg": True,
            "is_available": True,
            "prep_time": 10,
            "spice_level": "Mild",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Fresh Mango Smoothie",
            "description": "Refreshing mango smoothie made with fresh mangoes and yogurt",
            "price": 5.99,
            "category": "Beverages",
            "color": "#f1c40f",
            "shape": "cylinder",
            "is_veg": True,
            "is_available": True,
            "prep_time": 5,
            "spice_level": "Mild",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "name": "Iced Coffee",
            "description": "Chilled coffee with milk and ice cubes",
            "price": 4.99,
            "category": "Beverages",
            "color": "#8B4513",
            "shape": "cylinder",
            "is_veg": True,
            "is_available": True,
            "prep_time": 3,
            "spice_level": "Mild",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
    ]
    
    await db.products.insert_many(sample_products)
    
    return {"message": f"Database seeded with {len(sample_products)} delicious dishes! 🍕"}


# ============================================
# RUN THE APP
# ============================================

if __name__ == "__main__":
    import uvicorn
    print("🍕 Starting 3D Restaurant Ordering Platform...")
    print("📚 API Documentation: http://localhost:8000/docs")
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
