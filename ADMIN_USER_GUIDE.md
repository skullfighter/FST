# Admin & User Separation Guide

## 🎯 Overview

The restaurant platform now has **separate interfaces** for administrators and customers:

- **User Interface** (`restaurant.html`) - For customers to browse menu and place orders
- **Admin Panel** (`admin.html`) - For restaurant staff to manage menu, orders, and operations

---

## 👥 User Roles

### 1. **Customer (User)**
- Browse menu with 3D visualization
- Search and filter dishes
- Add items to cart
- Place orders
- No login required for browsing/ordering

### 2. **Administrator (Admin)**
- Full menu management (CRUD operations)
- View all orders and update status
- Dashboard with statistics
- Requires authentication

---

## 🔐 Admin Access

### Default Admin Credentials:
```
Email: admin@restaurant.com
Password: admin123
```

⚠️ **IMPORTANT**: Change the default password after first login!

### Creating Additional Admin Users:

You can create admin users in two ways:

#### Method 1: Using the script
```bash
cd Backend
python create_admin.py
```

#### Method 2: Manual registration via API
```bash
POST http://localhost:8000/api/auth/register
{
  "email": "newadmin@restaurant.com",
  "full_name": "New Admin",
  "password": "securepassword",
  "role": "admin"
}
```

---

## 🚀 Getting Started

### 1. Start MongoDB
```bash
# Make sure MongoDB is running on localhost:27017
mongod
```

### 2. Install Dependencies
```bash
cd Backend
pip install -r requirements.txt
```

### 3. Create Admin User
```bash
python create_admin.py
```

### 4. Start Backend Server
```bash
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 5. Open the Interfaces

- **Customer Site**: Open `Frontend/restaurant.html` in browser
- **Admin Panel**: Open `Frontend/admin.html` in browser

---

## 📊 Admin Panel Features

### Dashboard Tab
- **Total Orders** - Count of all orders
- **Menu Items** - Total dishes in menu
- **Pending Orders** - Orders awaiting action
- **Total Revenue** - Revenue from all orders
- **Recent Orders** - Last 5 orders with quick status update

### Menu Management Tab
- **Add New Dish** - Create new menu items with:
  - Name, description, price
  - Category, prep time, spice level
  - 3D shape or model URL
  - Vegetarian flag
  - Availability status
- **Edit Dish** - Modify existing menu items
- **Delete Dish** - Remove items from menu
- **Visual Cards** - Color-coded by category

### Orders Tab
- **View All Orders** - Complete order history
- **Filter by Status** - Pending, Confirmed, Preparing, Out for Delivery, Delivered, Cancelled
- **Update Order Status** - Change order status with dropdown
- **Order Details** - Customer info, items, total, special instructions

---

## 🔒 API Authentication

### Protected Routes (Require Admin Token)

All admin routes require JWT token in Authorization header:

```
Authorization: Bearer <token>
```

#### Admin Endpoints:
- `POST /api/admin/products` - Create dish
- `PUT /api/admin/products/{id}` - Update dish
- `DELETE /api/admin/products/{id}` - Delete dish
- `GET /api/admin/orders` - Get all orders
- `PUT /api/admin/orders/{id}/status` - Update order status

### Public Routes (No Auth Required)
- `GET /api/products` - Browse menu
- `GET /api/products/{id}` - Get single dish
- `POST /api/cart/add` - Add to cart
- `POST /api/orders` - Place order

### Authentication Endpoints:
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login (returns JWT token)
- `GET /api/auth/me` - Get current user info

---

## 🎨 UI Differences

### Customer Interface (restaurant.html)
- **Modern Food Delivery Design** - Inspired by Zomato/Swiggy
- **Grid Layout** - Card-based dish display
- **3D Preview** - Optional modal-based 3D visualization
- **No Login Required** - Frictionless ordering
- **Mobile Responsive** - Works on all devices

### Admin Panel (admin.html)
- **Dashboard Layout** - Professional admin interface
- **Login Required** - JWT-based authentication
- **Tab Navigation** - Dashboard, Menu, Orders
- **Management Tools** - Full CRUD for dishes and order updates
- **Statistics** - Real-time metrics and insights

---

## 💡 Usage Examples

### Customer Flow:
1. Open `restaurant.html`
2. Click "🌱 Load Sample Menu" (first time)
3. Browse dishes, search, filter
4. Click "View 3D" to see 3D model
5. Click "ADD" to add to cart
6. Click cart button, fill details, checkout

### Admin Flow:
1. Open `admin.html`
2. Login with admin credentials
3. **Dashboard**: View stats and recent orders
4. **Menu Tab**: Add/edit/delete dishes
5. **Orders Tab**: View all orders, update status

---

## 🛠️ Technical Details

### Backend (FastAPI):
- **JWT Authentication** using PyJWT
- **Password Hashing** with SHA-256
- **Role-Based Access Control** (admin/user)
- **Protected Routes** with dependency injection
- **Token Expiry** - 24 hours

### Frontend:
- **Separate Files**: `restaurant.js` (user), `admin.js` (admin)
- **Local Storage**: Stores admin token
- **API Integration**: Uses fetch with Authorization header
- **Session Management**: Auto-logout on token expiry

### Security:
- Passwords hashed before storage
- JWT tokens for stateless auth
- Role verification on protected routes
- HTTPS recommended for production

---

## 📝 API Documentation

### Interactive API Docs:
Once the backend is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

---

## 🔧 Troubleshooting

### Admin can't login?
1. Verify admin user exists: Run `create_admin.py`
2. Check email/password match
3. Ensure backend is running
4. Check browser console for errors

### Orders not showing in admin panel?
1. Verify admin token is valid
2. Check if orders exist in database
3. Try logging out and back in

### 3D models not loading?
1. Check internet connection (models load from CDN)
2. Verify model URLs are valid
3. Check browser console for CORS errors

---

## 🎯 Production Checklist

Before deploying to production:

1. ✅ Change default admin password
2. ✅ Update `SECRET_KEY` in `main.py`
3. ✅ Use strong passwords for all accounts
4. ✅ Enable HTTPS
5. ✅ Update CORS origins to specific domains
6. ✅ Set up proper MongoDB authentication
7. ✅ Use environment variables for sensitive data
8. ✅ Implement rate limiting
9. ✅ Add logging and monitoring
10. ✅ Regular database backups

---

## 📞 Support

For issues or questions:
1. Check API documentation at `/docs`
2. Review browser console for errors
3. Check backend logs
4. Verify MongoDB is running

---

## 🎉 Features Summary

### ✅ Implemented:
- Separate admin and user interfaces
- JWT-based authentication
- Role-based access control
- Admin dashboard with statistics
- Full menu management (CRUD)
- Order management and status updates
- 3D dish visualization
- Real-time cart management
- Search and filter functionality
- Mobile responsive design

### 🚀 Future Enhancements:
- Email notifications
- Payment gateway integration
- Customer accounts and order history
- Real-time order tracking
- Analytics and reports
- Multi-language support
- Dark mode
- Advanced filtering and sorting
