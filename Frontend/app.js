/**
 * 3D Product Showcase - Frontend Application
 * ==========================================
 * This is the main JavaScript file that handles:
 * 1. Three.js 3D rendering
 * 2. FastAPI backend communication
 * 3. UI interactions
 */

// ============================================
// CONFIGURATION
// ============================================

const API_BASE_URL = 'http://localhost:8000/api';

// ============================================
// THREE.JS SETUP
// ============================================

let scene, camera, renderer, controls;
let currentMesh = null;
let autoRotate = false;
let gltfLoader;
let isLoadingModel = false;

/**
 * Initialize the Three.js scene
 */
function initThreeJS() {
    const container = document.getElementById('threejs-container');
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Create Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a15);

    // Create Camera
    camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.set(3, 3, 3);

    // Create Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // Add OrbitControls for mouse interaction
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 2;
    controls.maxDistance = 10;

    // Initialize GLTF Loader
    gltfLoader = new THREE.GLTFLoader();

    // Add Lights
    addLights();

    // Add Grid Helper
    const gridHelper = new THREE.GridHelper(10, 10, 0x2a3f5f, 0x1a1a2e);
    scene.add(gridHelper);

    // Add default placeholder object
    createPlaceholderObject();

    // Handle window resize
    window.addEventListener('resize', onWindowResize);

    // Start animation loop
    animate();
}

/**
 * Add lights to the scene
 */
function addLights() {
    // Ambient light for overall illumination
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);

    // Main directional light
    const mainLight = new THREE.DirectionalLight(0xffffff, 1);
    mainLight.position.set(5, 10, 5);
    mainLight.castShadow = true;
    scene.add(mainLight);

    // Fill light
    const fillLight = new THREE.DirectionalLight(0x3498db, 0.5);
    fillLight.position.set(-5, 5, -5);
    scene.add(fillLight);

    // Rim light for edge highlighting
    const rimLight = new THREE.DirectionalLight(0xe74c3c, 0.3);
    rimLight.position.set(0, -5, 5);
    scene.add(rimLight);
}

/**
 * Create a placeholder object when no product is selected
 */
function createPlaceholderObject() {
    const geometry = new THREE.IcosahedronGeometry(1, 0);
    const material = new THREE.MeshPhongMaterial({
        color: 0x3498db,
        wireframe: true,
        transparent: true,
        opacity: 0.5
    });
    currentMesh = new THREE.Mesh(geometry, material);
    currentMesh.position.y = 1;
    scene.add(currentMesh);
}

/**
 * Create a 3D object based on product data
 */
function createProductMesh(product) {
    // Remove existing mesh and clean up
    if (currentMesh) {
        scene.remove(currentMesh);
        
        // Clean up geometry and materials recursively for complex models
        currentMesh.traverse((child) => {
            if (child.geometry) {
                child.geometry.dispose();
            }
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(mat => {
                        if (mat.map) mat.map.dispose();
                        if (mat.normalMap) mat.normalMap.dispose();
                        if (mat.roughnessMap) mat.roughnessMap.dispose();
                        if (mat.metalnessMap) mat.metalnessMap.dispose();
                        mat.dispose();
                    });
                } else {
                    if (child.material.map) child.material.map.dispose();
                    if (child.material.normalMap) child.material.normalMap.dispose();
                    if (child.material.roughnessMap) child.material.roughnessMap.dispose();
                    if (child.material.metalnessMap) child.material.metalnessMap.dispose();
                    child.material.dispose();
                }
            }
        });
        
        currentMesh = null;
    }

    // If shape is 'model' and model_url exists, load the 3D model
    if (product.shape === 'model' && product.model_url) {
        loadGLTFModel(product.model_url, product.color);
        return;
    }

    // Create geometry based on shape
    let geometry;
    switch (product.shape) {
        case 'sphere':
            geometry = new THREE.SphereGeometry(1, 32, 32);
            break;
        case 'cylinder':
            geometry = new THREE.CylinderGeometry(0.7, 0.7, 1.5, 32);
            break;
        case 'torus':
            geometry = new THREE.TorusGeometry(0.8, 0.3, 16, 100);
            break;
        case 'box':
        default:
            geometry = new THREE.BoxGeometry(1.5, 1, 1.5);
            break;
    }

    // Create material with product color
    const material = new THREE.MeshPhongMaterial({
        color: new THREE.Color(product.color),
        shininess: 100,
        specular: 0x444444
    });

    // Create mesh
    currentMesh = new THREE.Mesh(geometry, material);
    currentMesh.position.y = 1;
    currentMesh.castShadow = true;
    currentMesh.receiveShadow = true;
    
    scene.add(currentMesh);

    // Reset camera
    resetCamera();
}

/**
 * Load a GLTF/GLB 3D model
 */
function loadGLTFModel(url, color) {
    // Remove any existing mesh before loading new model
    if (currentMesh) {
        scene.remove(currentMesh);
        currentMesh.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(mat => mat.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });
        currentMesh = null;
    }
    
    isLoadingModel = true;
    const productInfo = document.getElementById('productInfo');
    const originalContent = productInfo.innerHTML;
    productInfo.innerHTML = '<p style="color: var(--warning-color);">Loading 3D model...</p>';

    gltfLoader.load(
        url,
        // onLoad callback
        function (gltf) {
            currentMesh = gltf.scene;
            
            // Center the model
            const box = new THREE.Box3().setFromObject(currentMesh);
            const center = box.getCenter(new THREE.Vector3());
            currentMesh.position.x = -center.x;
            currentMesh.position.y = -box.min.y;
            currentMesh.position.z = -center.z;
            
            // Scale model to reasonable size
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z);
            const scale = 2 / maxDim;
            currentMesh.scale.multiplyScalar(scale);
            
            // Apply color tint if provided
            if (color) {
                currentMesh.traverse((child) => {
                    if (child.isMesh) {
                        child.material = child.material.clone();
                        child.material.color = new THREE.Color(color);
                    }
                });
            }
            
            // Enable shadows
            currentMesh.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            
            scene.add(currentMesh);
            resetCamera();
            isLoadingModel = false;
            productInfo.innerHTML = originalContent;
        },
        // onProgress callback
        function (xhr) {
            const percentComplete = (xhr.loaded / xhr.total) * 100;
            productInfo.innerHTML = `<p style="color: var(--warning-color);">Loading 3D model... ${Math.round(percentComplete)}%</p>`;
        },
        // onError callback
        function (error) {
            console.error('Error loading 3D model:', error);
            isLoadingModel = false;
            productInfo.innerHTML = originalContent;
            showToast('Failed to load 3D model. Check the URL or try a different model.', 'error');
            // Fallback to a basic shape
            createPlaceholderObject();
        }
    );
}

/**
 * Animation loop
 */
function animate() {
    requestAnimationFrame(animate);

    // Auto rotation
    if (autoRotate && currentMesh && !isLoadingModel) {
        currentMesh.rotation.y += 0.01;
    }

    controls.update();
    renderer.render(scene, camera);
}

/**
 * Handle window resize
 */
function onWindowResize() {
    const container = document.getElementById('threejs-container');
    const width = container.clientWidth;
    const height = container.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

/**
 * Reset camera to default position
 */
function resetCamera() {
    camera.position.set(3, 3, 3);
    controls.target.set(0, 1, 0);
    controls.update();
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Fetch all products from the API
 */
async function fetchProducts(category = '') {
    try {
        let url = `${API_BASE_URL}/products`;
        if (category) {
            url += `?category=${encodeURIComponent(category)}`;
        }
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch products');
        return await response.json();
    } catch (error) {
        console.error('Error fetching products:', error);
        showToast('Failed to fetch products. Is the server running?', 'error');
        return [];
    }
}

/**
 * Fetch product categories
 */
async function fetchCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/categories`);
        if (!response.ok) throw new Error('Failed to fetch categories');
        const data = await response.json();
        return data.categories;
    } catch (error) {
        console.error('Error fetching categories:', error);
        return [];
    }
}

/**
 * Fetch statistics
 */
async function fetchStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/stats`);
        if (!response.ok) throw new Error('Failed to fetch stats');
        return await response.json();
    } catch (error) {
        console.error('Error fetching stats:', error);
        return null;
    }
}

/**
 * Create a new product
 */
async function createProduct(productData) {
    try {
        const response = await fetch(`${API_BASE_URL}/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData)
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to create product');
        }
        return await response.json();
    } catch (error) {
        console.error('Error creating product:', error);
        throw error;
    }
}

/**
 * Update an existing product
 */
async function updateProduct(id, productData) {
    try {
        const response = await fetch(`${API_BASE_URL}/products/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData)
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to update product');
        }
        return await response.json();
    } catch (error) {
        console.error('Error updating product:', error);
        throw error;
    }
}

/**
 * Delete a product
 */
async function deleteProduct(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/products/${id}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to delete product');
        return true;
    } catch (error) {
        console.error('Error deleting product:', error);
        throw error;
    }
}

/**
 * Seed the database with sample data
 */
async function seedDatabase() {
    try {
        const response = await fetch(`${API_BASE_URL}/seed`, {
            method: 'POST'
        });
        if (!response.ok) throw new Error('Failed to seed database');
        return await response.json();
    } catch (error) {
        console.error('Error seeding database:', error);
        throw error;
    }
}

// ============================================
// UI FUNCTIONS
// ============================================

let selectedProductId = null;

/**
 * Render the products list
 */
function renderProducts(products) {
    const container = document.getElementById('productsList');
    
    if (products.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No products found</h3>
                <p>Click "Seed Data" to add sample products or create your own!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = products.map(product => `
        <div class="product-card ${product.id === selectedProductId ? 'active' : ''}" 
             data-id="${product.id}" onclick="selectProduct('${product.id}')">
            <div class="product-card-header">
                <div>
                    <h3>${escapeHtml(product.name)}</h3>
                    <span class="category">${escapeHtml(product.category)}</span>
                </div>
                <div class="color-indicator" style="background-color: ${product.color}"></div>
            </div>
            <p class="price">$${product.price.toFixed(2)}</p>
            <p class="description">${escapeHtml(product.description)}</p>
            <div class="product-card-actions">
                <button class="btn btn-secondary btn-small" onclick="event.stopPropagation(); editProduct('${product.id}')">
                    ✏️ Edit
                </button>
                <button class="btn btn-danger btn-small" onclick="event.stopPropagation(); confirmDelete('${product.id}')">
                    🗑️ Delete
                </button>
            </div>
        </div>
    `).join('');
}

/**
 * Render category filter options
 */
function renderCategories(categories) {
    const select = document.getElementById('categoryFilter');
    select.innerHTML = '<option value="">All Categories</option>' +
        categories.map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join('');
}

/**
 * Render statistics
 */
function renderStats(stats) {
    const container = document.getElementById('statsContent');
    if (!stats) {
        container.innerHTML = '<p>Unable to load statistics</p>';
        return;
    }
    
    container.innerHTML = `
        <div class="stat-item">
            <span>Total Products:</span>
            <span class="value">${stats.total_products}</span>
        </div>
        <div class="stat-item">
            <span>Average Price:</span>
            <span class="value">$${(stats.average_price || 0).toFixed(2)}</span>
        </div>
        <div class="stat-item">
            <span>Price Range:</span>
            <span class="value">$${(stats.min_price || 0).toFixed(2)} - $${(stats.max_price || 0).toFixed(2)}</span>
        </div>
    `;
}

/**
 * Select a product and display in 3D viewer
 */
async function selectProduct(productId) {
    selectedProductId = productId;
    
    // Update active state in list
    document.querySelectorAll('.product-card').forEach(card => {
        card.classList.toggle('active', card.dataset.id === productId);
    });
    
    // Fetch product details
    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`);
        if (!response.ok) throw new Error('Failed to fetch product');
        const product = await response.json();
        
        // Update 3D viewer
        createProductMesh(product);
        
        // Update product info panel
        document.getElementById('productInfo').innerHTML = `
            <h3>${escapeHtml(product.name)}</h3>
            <p>${escapeHtml(product.description)}</p>
            <p class="price-display">$${product.price.toFixed(2)}</p>
            <p style="margin-top: 0.5rem;">
                <span class="category">${escapeHtml(product.category)}</span>
                <span style="margin-left: 0.5rem;">Shape: ${product.shape}</span>
            </p>
        `;
    } catch (error) {
        showToast('Failed to load product details', 'error');
    }
}

/**
 * Open form for editing a product
 */
async function editProduct(productId) {
    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`);
        if (!response.ok) throw new Error('Failed to fetch product');
        const product = await response.json();
        
        // Populate form
        document.getElementById('productId').value = product.id;
        document.getElementById('productName').value = product.name;
        document.getElementById('productDescription').value = product.description;
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productColor').value = product.color;
        document.getElementById('productShape').value = product.shape;
        document.getElementById('productModelUrl').value = product.model_url || '';
        
        // Toggle model URL field visibility
        toggleModelUrl();
        
        document.getElementById('formTitle').textContent = 'Edit Product';
        document.getElementById('formPanel').classList.add('active');
    } catch (error) {
        showToast('Failed to load product for editing', 'error');
    }
}

/**
 * Open form for creating a new product
 */
function openNewProductForm() {
    document.getElementById('productForm').reset();
    document.getElementById('productId').value = '';
    document.getElementById('productColor').value = '#3498db';
    document.getElementById('formTitle').textContent = 'Add New Product';
    document.getElementById('formPanel').classList.add('active');
}

/**
 * Close the form panel
 */
function closeForm() {
    document.getElementById('formPanel').classList.remove('active');
}

/**
 * Handle form submission
 */
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const productId = document.getElementById('productId').value;
    const shape = document.getElementById('productShape').value;
    const modelUrl = document.getElementById('productModelUrl').value;
    
    const productData = {
        name: document.getElementById('productName').value,
        description: document.getElementById('productDescription').value,
        price: parseFloat(document.getElementById('productPrice').value),
        category: document.getElementById('productCategory').value,
        color: document.getElementById('productColor').value,
        shape: shape
    };
    
    // Add model_url if shape is 'model'
    if (shape === 'model') {
        if (!modelUrl) {
            showToast('Please provide a 3D model URL', 'error');
            return;
        }
        productData.model_url = modelUrl;
    } else {
        productData.model_url = null;
    }

    try {
        if (productId) {
            await updateProduct(productId, productData);
            showToast('Product updated successfully!', 'success');
        } else {
            await createProduct(productData);
            showToast('Product created successfully!', 'success');
        }
        
        closeForm();
        await refreshData();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/**
 * Confirm and delete a product
 */
async function confirmDelete(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        try {
            await deleteProduct(productId);
            showToast('Product deleted successfully!', 'success');
            
            if (selectedProductId === productId) {
                selectedProductId = null;
                createPlaceholderObject();
                document.getElementById('productInfo').innerHTML = '<p>Select a product to view in 3D</p>';
            }
            
            await refreshData();
        } catch (error) {
            showToast('Failed to delete product', 'error');
        }
    }
}

/**
 * Refresh all data
 */
async function refreshData() {
    const category = document.getElementById('categoryFilter').value;
    
    const [products, categories, stats] = await Promise.all([
        fetchProducts(category),
        fetchCategories(),
        fetchStats()
    ]);
    
    renderProducts(products);
    renderCategories(categories);
    renderStats(stats);
}

/**
 * Handle seed button click
 */
async function handleSeed() {
    try {
        await seedDatabase();
        showToast('Database seeded with sample products!', 'success');
        await refreshData();
    } catch (error) {
        showToast('Failed to seed database. Is the server running?', 'error');
    }
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Toggle model URL field visibility based on shape selection
 */
function toggleModelUrl() {
    const shape = document.getElementById('productShape').value;
    const modelUrlGroup = document.getElementById('modelUrlGroup');
    
    if (shape === 'model') {
        modelUrlGroup.style.display = 'block';
    } else {
        modelUrlGroup.style.display = 'none';
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Three.js
    initThreeJS();
    
    // Load initial data
    refreshData();
    
    // Button event listeners
    document.getElementById('addProductBtn').addEventListener('click', openNewProductForm);
    document.getElementById('closeFormBtn').addEventListener('click', closeForm);
    document.getElementById('cancelBtn').addEventListener('click', closeForm);
    document.getElementById('seedBtn').addEventListener('click', handleSeed);
    
    document.getElementById('resetCameraBtn').addEventListener('click', resetCamera);
    document.getElementById('autoRotateBtn').addEventListener('click', () => {
        autoRotate = !autoRotate;
        document.getElementById('autoRotateBtn').classList.toggle('btn-primary', autoRotate);
        document.getElementById('autoRotateBtn').classList.toggle('btn-small', !autoRotate);
    });
    
    // Form submission
    document.getElementById('productForm').addEventListener('submit', handleFormSubmit);
    
    // Category filter
    document.getElementById('categoryFilter').addEventListener('change', refreshData);
});

// Make functions available globally for onclick handlers
window.selectProduct = selectProduct;
window.editProduct = editProduct;
window.confirmDelete = confirmDelete;
window.toggleModelUrl = toggleModelUrl;
