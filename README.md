# 🛍️ 3D Product Showcase

A full-stack learning project using **MongoDB**, **FastAPI**, and **Three.js**!

![Tech Stack](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square&logo=fastapi)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248?style=flat-square&logo=mongodb)
![Three.js](https://img.shields.io/badge/3D-Three.js-000000?style=flat-square&logo=three.js)

## 📋 What You'll Learn

### Backend (FastAPI + MongoDB)
- ✅ Creating REST APIs with FastAPI
- ✅ Async MongoDB operations with Motor
- ✅ Pydantic data validation
- ✅ CRUD operations
- ✅ Query filtering and pagination
- ✅ Aggregation pipelines (statistics)

### Frontend (Three.js)
- ✅ Setting up a Three.js scene
- ✅ Creating 3D geometries (Box, Sphere, Cylinder, Torus)
- ✅ Lighting (Ambient, Directional, Fill, Rim)
- ✅ OrbitControls for camera interaction
- ✅ Dynamic object creation
- ✅ Animation loop

### Full Stack Integration
- ✅ Fetch API for HTTP requests
- ✅ CORS configuration
- ✅ Real-time UI updates

---

## 🚀 Getting Started

### Prerequisites

1. **Python 3.8+** - [Download Python](https://www.python.org/downloads/)
2. **MongoDB** - [Download MongoDB Community](https://www.mongodb.com/try/download/community)
   - Or use MongoDB Atlas (cloud): [MongoDB Atlas](https://www.mongodb.com/atlas)
3. **Node.js** (optional, for live server) - [Download Node.js](https://nodejs.org/)

### Step 1: Install MongoDB

**Option A: Local MongoDB**
1. Download and install MongoDB Community Server
2. Start MongoDB service:
   - Windows: MongoDB should start automatically as a service
   - Or run: `mongod`

**Option B: MongoDB Atlas (Cloud)**
1. Create a free account at MongoDB Atlas
2. Create a cluster
3. Get your connection string
4. Update `MONGODB_URL` in `Backend/main.py`

### Step 2: Set Up the Backend

```bash
# Navigate to Backend folder
cd Backend

# Create a virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run the server
python main.py
```

The API will be available at: **http://localhost:8000**
API Documentation: **http://localhost:8000/docs** (Swagger UI)

### Step 3: Run the Frontend

**Option A: Simple (using Python)**
```bash
cd Frontend
python -m http.server 5500
```
Open: **http://localhost:5500**

**Option B: Using VS Code Live Server**
1. Install "Live Server" extension in VS Code
2. Right-click on `Frontend/index.html`
3. Select "Open with Live Server"

**Option C: Using Node.js**
```bash
npx serve Frontend
```

---

## 📁 Project Structure

```
FST/
├── Backend/
│   ├── main.py              # FastAPI application
│   ├── requirements.txt     # Python dependencies
│   └── try.py              # (your experiments file)
│
├── Frontend/
│   ├── index.html           # Main HTML file
│   ├── styles.css           # Styling
│   └── app.js               # Three.js + API logic
│
└── models/
    └── README.md            # Guide for 3D models
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Welcome message |
| GET | `/api/products` | Get all products |
| GET | `/api/products/{id}` | Get single product |
| POST | `/api/products` | Create product |
| PUT | `/api/products/{id}` | Update product |
| DELETE | `/api/products/{id}` | Delete product |
| GET | `/api/categories` | Get all categories |
| GET | `/api/stats` | Get statistics |
| POST | `/api/seed` | Seed sample data |

### Query Parameters
- `category`: Filter by category
- `min_price`: Minimum price filter
- `max_price`: Maximum price filter
- `skip`: Pagination offset
- `limit`: Maximum results

### Example API Calls

```bash
# Get all products
curl http://localhost:8000/api/products

# Get products in a category
curl http://localhost:8000/api/products?category=Furniture

# Create a product
curl -X POST http://localhost:8000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","description":"A test product","price":99.99,"category":"Test"}'

# Seed sample data
curl -X POST http://localhost:8000/api/seed
```

---

## 🎮 Features

### 3D Viewer Controls
- **Left Click + Drag**: Rotate camera
- **Right Click + Drag**: Pan camera
- **Scroll**: Zoom in/out
- **Reset Camera**: Return to default view
- **Auto Rotate**: Toggle automatic rotation

### Product Management
- Create, edit, and delete products
- Filter by category
- View statistics
- Interactive 3D preview with different shapes and colors
- **Load custom 3D models** (.glb/.gltf files)

### 3D Model Support
- Upload and display your own 3D models
- Support for GLB and GLTF formats
- Auto-scaling and centering
- Color tinting for models
- Progress indicator during loading

---

## 🎨 Using 3D Models

### Where to Get Free Models
Check the `models/README.md` file for a complete guide!

Quick links to free 3D models:
- **Sketchfab**: https://sketchfab.com/ (filter by "Downloadable")
- **Three.js Samples**: Built-in examples (Robot, Horse, Flamingo)
- **Poly Haven**: https://polyhaven.com/models

### How to Add a 3D Model Product

1. Find a `.glb` or `.gltf` model file
2. Click "Add Product" in the app
3. Select "3D Model (.glb/.gltf)" from the Shape dropdown
4. Paste the URL to your model
5. Save!

**Example URLs to try:**
```
https://threejs.org/examples/models/gltf/RobotExpressive/RobotExpressive.glb
https://threejs.org/examples/models/gltf/Flamingo.glb
https://threejs.org/examples/models/gltf/Horse.glb
```

## 🧪 Learning Exercises

### Backend Exercises
1. **Add file upload**: Implement file upload for 3D models
2. **Add a new field**: Add a `stock` field to products
3. **Add sorting**: Implement sorting by price or name
4. **Add search**: Implement text search in product names
5. **Add authentication**: Implement JWT authentication

### Frontend Exercises
1. **Add more shapes**: Add cone, pyramid, or custom geometries
2. **Add textures**: Apply textures to 3D objects
3. **Add animations**: Make objects bounce or pulse
4. **Add shadows**: Enable ground shadows
5. **Add model inspector**: Show model stats (triangles, materials)

### Full Stack Exercises
1. **File upload system**: Upload models directly through the UI
2. **Add images**: Store and display product images
3. **Add reviews**: Implement a review system
4. **Add cart**: Implement a shopping cart
5. **Deploy**: Deploy to a cloud service

---

## 🛠️ Troubleshooting

### "Cannot connect to MongoDB"
- Make sure MongoDB is running
- Check if the connection string is correct
- For Atlas, ensure your IP is whitelisted

### "CORS Error"
- Make sure the backend is running on port 8000
- Check that CORS middleware is properly configured

### "Products not loading"
- Open browser DevTools (F12) → Console
- Check for error messages
- Ensure both backend and frontend are running

### "3D not rendering"
- Check browser console for WebGL errors
- Try a different browser (Chrome recommended)
- Make sure Three.js is loading from CDN

---

## 📚 Resources

### FastAPI
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Motor (Async MongoDB)](https://motor.readthedocs.io/)
- [Pydantic](https://docs.pydantic.dev/)

### MongoDB
- [MongoDB Manual](https://www.mongodb.com/docs/manual/)
- [MongoDB University](https://university.mongodb.com/)

### Three.js
- [Three.js Documentation](https://threejs.org/docs/)
- [Three.js Examples](https://threejs.org/examples/)
- [Three.js Fundamentals](https://threejs.org/manual/)

---

## 🎯 Next Steps

1. **Add User Authentication** - Implement login/register with JWT
2. **Add File Uploads** - Allow users to upload custom 3D models
3. **Add Real-time Updates** - Use WebSockets for live updates
4. **Deploy to Cloud** - Deploy to Render, Railway, or Vercel

---

Happy Learning! 🚀
