# 🗺️ Routing Guide

## URL Structure

Your restaurant platform now has a proper routing system served through FastAPI.

### Main Routes

| URL | Description | Access Level |
|-----|-------------|--------------|
| `http://localhost:8000/` | Customer homepage (restaurant ordering) | Public |
| `http://localhost:8000/admin` | Admin panel (management dashboard) | Admin only |
| `http://localhost:8000/docs` | API documentation (Swagger UI) | Public |
| `http://localhost:8000/redoc` | Alternative API docs (ReDoc) | Public |

### API Endpoints

All API endpoints are prefixed with `/api`:

#### Public APIs
- `GET /api/products` - Browse menu
- `GET /api/products/{id}` - Get single dish
- `GET /api/categories` - List categories
- `GET /api/cart/{session_id}` - View cart
- `POST /api/cart/{session_id}/add` - Add to cart
- `POST /api/orders` - Place order
- `GET /api/orders/{id}` - View order

#### Authentication APIs
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login (returns JWT token)
- `GET /api/auth/me` - Get current user

#### Admin APIs (Require JWT Token)
- `GET /api/admin/orders` - View all orders
- `PUT /api/admin/orders/{id}/status` - Update order status
- `POST /api/admin/products` - Add dish to menu
- `PUT /api/admin/products/{id}` - Update dish
- `DELETE /api/admin/products/{id}` - Remove dish

### Static Files

Static files (CSS, JS) are served from `/static/`:
- `/static/restaurant.css`
- `/static/restaurant.js`
- `/static/admin.css`
- `/static/admin.js`

## How It Works

### Backend (FastAPI)
- Serves HTML pages directly from the `Frontend/` directory
- Mounts static files at `/static/` endpoint
- API endpoints all under `/api/` prefix
- Proper separation of frontend and API routes

### Frontend
- Uses relative URLs (`/api/products` instead of `http://localhost:8000/api/products`)
- Works seamlessly when deployed to production
- No hardcoded localhost URLs

## Usage

### Starting the Application

1. **Start Backend:**
   ```bash
   cd Backend
   python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

2. **Access Application:**
   - Open browser to: `http://localhost:8000/`
   - For admin: `http://localhost:8000/admin`

### Navigation

**From Customer Site:**
- Click "🔐 Admin" link in header to go to admin panel

**From Admin Panel:**
- Click "← Back to Customer Site" to return to homepage

## Production Deployment

When deploying to production (e.g., `https://yourrestaurant.com`):

1. No code changes needed! Relative URLs work automatically
2. Your URLs become:
   - `https://yourrestaurant.com/` - Customer site
   - `https://yourrestaurant.com/admin` - Admin panel
   - `https://yourrestaurant.com/api/products` - API

3. Update CORS in `main.py`:
   ```python
   allow_origins=["https://yourrestaurant.com"]
   ```

4. Use environment variables for configuration:
   ```python
   import os
   SECRET_KEY = os.getenv("SECRET_KEY")
   MONGODB_URL = os.getenv("MONGODB_URL")
   ```

## Benefits

✅ **Clean URLs** - No more `.html` extensions  
✅ **Single Server** - Backend serves everything  
✅ **Production Ready** - Works with any domain  
✅ **SEO Friendly** - Proper URL structure  
✅ **Easy Navigation** - Simple links between pages  
✅ **API Organization** - All APIs under `/api/`  
✅ **Security** - Static files served safely  

## Testing

Test the routing:

```bash
# Customer homepage
curl http://localhost:8000/

# Admin panel
curl http://localhost:8000/admin

# API endpoint
curl http://localhost:8000/api/products

# Static file
curl http://localhost:8000/static/restaurant.css
```
