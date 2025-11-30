# 🍕 3D Restaurant Food Ordering Platform

A complete restaurant food ordering system with **3D dish visualization**, shopping cart, and order management - built with MongoDB, FastAPI, and Three.js!

## ✨ Features

### For Customers
- 🎨 **3D Dish Visualization** - View every dish in interactive 3D before ordering
- 🛒 **Shopping Cart** - Add/remove items, adjust quantities
- 🍽️ **Smart Filters** - Filter by category, vegetarian options
- 📋 **Order Tracking** - Real-time order status updates
- 💳 **Easy Checkout** - Simple checkout process with delivery details

### For Restaurant
- 📊 **Order Management** - Track all orders with status updates
- 🍲 **Menu Management** - Add/edit/remove dishes
- 🎯 **Categories** - Organize dishes (Pizza, Burgers, Desserts, etc.)
- ⏱️ **Prep Time Tracking** - Automatic delivery time estimation
- 📈 **Statistics** - View menu and order analytics

## 🚀 Quick Start

### 1. Start MongoDB
```bash
# Make sure MongoDB is running on localhost:27017
```

### 2. Start Backend
```bash
cd Backend
python main.py
```
API runs at: **http://localhost:8000**
API Docs: **http://localhost:8000/docs**

### 3. Start Frontend
```bash
cd Frontend
python -m http.server 5500
```
Open: **http://localhost:5500/restaurant.html**

### 4. Load Sample Menu
Click the **"🌱 Load Menu"** button to populate with sample dishes!

## 📱 How to Use

### For Customers:

1. **Browse Menu**
   - View all dishes with 3D models
   - Filter by category or vegetarian
   - Click any dish to see 3D preview

2. **Add to Cart**
   - Click "+ Add to Cart" on any dish
   - Adjust quantities with +/- buttons
   - View cart total in real-time

3. **Checkout**
   - Click "Proceed to Checkout"
   - Fill in delivery details
   - Review order and place it
   - Get order confirmation with delivery time!

### For Restaurant Admin:

**View Orders:**
```bash
# Get all orders
GET http://localhost:8000/api/orders

# Update order status
PUT http://localhost:8000/api/orders/{order_id}/status?new_status=Preparing
```

**Order Statuses:**
- Pending
- Confirmed
- Preparing
- Out for Delivery
- Delivered
- Cancelled

## 🍽️ Sample Menu Included

The seed data includes:
- **Pizza** - Margherita Pizza
- **Burgers** - Chicken Burger
- **Starters** - Spring Rolls, Chicken Wings
- **Main Course** - Butter Chicken, Paneer Tikka
- **Pasta** - Carbonara
- **Salads** - Caesar Salad
- **Desserts** - Chocolate Lava Cake, Tiramisu
- **Beverages** - Mango Smoothie, Iced Coffee

## 🔌 API Endpoints

### Menu/Dishes
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | Get all dishes |
| POST | `/api/products` | Add new dish |
| PUT | `/api/products/{id}` | Update dish |
| DELETE | `/api/products/{id}` | Delete dish |
| GET | `/api/categories` | Get categories |

### Cart
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/cart/{session_id}` | Get cart |
| POST | `/api/cart/{session_id}/add` | Add to cart |
| PUT | `/api/cart/{session_id}/update` | Update quantity |
| DELETE | `/api/cart/{session_id}/remove/{dish_id}` | Remove item |
| DELETE | `/api/cart/{session_id}` | Clear cart |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders` | Create order |
| GET | `/api/orders` | Get all orders |
| GET | `/api/orders/{id}` | Get order by ID |
| GET | `/api/orders/number/{order_number}` | Get by order number |
| PUT | `/api/orders/{id}/status` | Update status |

## 🎨 Adding Your Restaurant's Dishes

### Method 1: Via API (Recommended)
```bash
curl -X POST http://localhost:8000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Special Biryani",
    "description": "Aromatic rice with spices and chicken",
    "price": 14.99,
    "category": "Main Course",
    "is_veg": false,
    "prep_time": 30,
    "spice_level": "Hot",
    "color": "#f39c12",
    "shape": "sphere"
  }'
```

### Method 2: With 3D Models
Upload `.glb` 3D food models:
```json
{
  "name": "3D Burger Model",
  "shape": "model",
  "model_url": "https://example.com/burger.glb"
}
```

## 📊 Database Collections

### `products` (Dishes)
```javascript
{
  name: String,
  description: String,
  price: Float,
  category: String,
  is_veg: Boolean,
  is_available: Boolean,
  prep_time: Integer,
  spice_level: String,
  color: String,
  shape: String,
  model_url: String (optional)
}
```

### `orders`
```javascript
{
  order_number: String,
  customer_name: String,
  customer_phone: String,
  delivery_address: String,
  items: Array,
  total_amount: Float,
  status: String,
  special_instructions: String,
  estimated_delivery: DateTime
}
```

## 🎯 Customization Ideas

### Easy Customizations:
1. **Change Restaurant Name** - Edit `restaurant.html` header
2. **Adjust Delivery Fee** - Modify `DELIVERY_FEE` in `restaurant.js`
3. **Add Dish Images** - Add `image_url` field to dishes
4. **Custom Colors** - Edit CSS variables in `restaurant.css`

### Advanced Features to Add:
- 💳 Payment gateway integration
- 🔐 User authentication & profiles
- ⭐ Ratings & reviews
- 🎁 Promo codes & discounts
- 📧 Email notifications
- 🗺️ Google Maps integration
- 📱 Mobile app (React Native)
- 🎤 Voice ordering

## 🛠️ Tech Stack

- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Frontend**: Vanilla JavaScript
- **3D Rendering**: Three.js
- **API Docs**: Swagger/OpenAPI

## 📄 License

Free to use for your restaurant! ⭐

## 🤝 Support

Need help setting up? Contact your developer or check:
- FastAPI Docs: https://fastapi.tiangolo.com/
- Three.js Docs: https://threejs.org/docs/
- MongoDB Docs: https://www.mongodb.com/docs/

---

**Built with ❤️ for restaurants who want to stand out!** 🍕🚀
