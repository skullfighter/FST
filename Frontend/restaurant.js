/**
 * 3D Restaurant Ordering Platform - Frontend
 * ===========================================
 */

const API_BASE_URL = '/api';
const SESSION_ID = 'user_' + Math.random().toString(36).substr(2, 9);
const DELIVERY_FEE = 2.99;

// State
let selectedDishId = null;
let cart = { items: [], total_items: 0, total_amount: 0.0 };
let dishes = [];

// Three.js variables
let scene, camera, renderer, controls, currentMesh, autoRotate = false, isLoadingModel = false, gltfLoader;

// ============================================
// THREE.JS SETUP
// ============================================

function initThreeJS() {
    console.log('Initializing Three.js...');
    const container = document.getElementById('threejs-container');
    if (!container) {
        console.error('threejs-container not found!');
        return;
    }
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 400;
    console.log('Container dimensions:', width, 'x', height);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a15);

    camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.set(3, 3, 3);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);
    console.log('Renderer added to container');

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    gltfLoader = new THREE.GLTFLoader();

    addLights();
    const gridHelper = new THREE.GridHelper(10, 10, 0x2a3f5f, 0x1a1a2e);
    scene.add(gridHelper);
    createPlaceholderObject();

    window.addEventListener('resize', onWindowResize);
    animate();
}

function addLights() {
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1);
    mainLight.position.set(5, 10, 5);
    mainLight.castShadow = true;
    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0xff6b35, 0.5);
    fillLight.position.set(-5, 5, -5);
    scene.add(fillLight);
}

function createPlaceholderObject() {
    const geometry = new THREE.IcosahedronGeometry(1, 0);
    const material = new THREE.MeshPhongMaterial({
        color: 0xff6b35,
        wireframe: true,
        transparent: true,
        opacity: 0.5
    });
    currentMesh = new THREE.Mesh(geometry, material);
    currentMesh.position.y = 1;
    scene.add(currentMesh);
}

function createDishMesh(dish) {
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

    if (dish.shape === 'model' && dish.model_url) {
        loadGLTFModel(dish.model_url, dish.color);
        return;
    }

    let geometry;
    switch (dish.shape) {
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

    const material = new THREE.MeshPhongMaterial({
        color: new THREE.Color(dish.color),
        shininess: 100,
        specular: 0x444444
    });

    currentMesh = new THREE.Mesh(geometry, material);
    currentMesh.position.y = 1;
    currentMesh.castShadow = true;
    currentMesh.receiveShadow = true;
    
    scene.add(currentMesh);
    resetCamera();
}

function loadGLTFModel(url, color) {
    if (currentMesh) {
        scene.remove(currentMesh);
        currentMesh = null;
    }
    
    isLoadingModel = true;
    const dishInfo = document.getElementById('dishInfo');
    const originalContent = dishInfo.innerHTML;
    dishInfo.innerHTML = '<p style="color: var(--warning);">Loading 3D model...</p>';

    gltfLoader.load(
        url,
        function (gltf) {
            currentMesh = gltf.scene;
            
            const box = new THREE.Box3().setFromObject(currentMesh);
            const center = box.getCenter(new THREE.Vector3());
            currentMesh.position.x = -center.x;
            currentMesh.position.y = -box.min.y;
            currentMesh.position.z = -center.z;
            
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z);
            const scale = 2 / maxDim;
            currentMesh.scale.multiplyScalar(scale);
            
            if (color) {
                currentMesh.traverse((child) => {
                    if (child.isMesh) {
                        child.material = child.material.clone();
                        child.material.color = new THREE.Color(color);
                    }
                });
            }
            
            currentMesh.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            
            scene.add(currentMesh);
            resetCamera();
            isLoadingModel = false;
            dishInfo.innerHTML = originalContent;
        },
        function (xhr) {
            const percentComplete = (xhr.loaded / xhr.total) * 100;
            dishInfo.innerHTML = `<p style="color: var(--warning);">Loading... ${Math.round(percentComplete)}%</p>`;
        },
        function (error) {
            console.error('Error loading model:', error);
            isLoadingModel = false;
            dishInfo.innerHTML = originalContent;
            showToast('Failed to load 3D model', 'error');
            createPlaceholderObject();
        }
    );
}

function animate() {
    requestAnimationFrame(animate);
    if (autoRotate && currentMesh && !isLoadingModel) {
        currentMesh.rotation.y += 0.01;
    }
    controls.update();
    renderer.render(scene, camera);
}

function resetCamera() {
    camera.position.set(3, 3, 3);
    controls.target.set(0, 1, 0);
    controls.update();
}

function onWindowResize() {
    const container = document.getElementById('threejs-container');
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

// ============================================
// API FUNCTIONS
// ============================================

async function fetchDishes(category = '', vegOnly = false) {
    try {
        let url = `${API_BASE_URL}/products`;
        const params = new URLSearchParams();
        if (category) params.append('category', category);
        if (params.toString()) url += '?' + params.toString();
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch dishes');
        let data = await response.json();
        
        if (vegOnly) {
            data = data.filter(dish => dish.is_veg);
        }
        
        return data;
    } catch (error) {
        console.error('Error:', error);
        showToast('Failed to load menu. Is the server running?', 'error');
        return [];
    }
}

async function fetchCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/categories`);
        if (!response.ok) throw new Error('Failed to fetch categories');
        const data = await response.json();
        return data.categories;
    } catch (error) {
        console.error('Error:', error);
        return [];
    }
}

async function fetchCart() {
    try {
        const response = await fetch(`${API_BASE_URL}/cart/${SESSION_ID}`);
        if (!response.ok) throw new Error('Failed to fetch cart');
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        return { items: [], total_items: 0, total_amount: 0.0 };
    }
}

async function addToCart(dishId, quantity = 1) {
    try {
        const response = await fetch(`${API_BASE_URL}/cart/${SESSION_ID}/add?dish_id=${dishId}&quantity=${quantity}`, {
            method: 'POST'
        });
        if (!response.ok) throw new Error('Failed to add to cart');
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
}

async function updateCartItem(dishId, quantity) {
    try {
        const response = await fetch(`${API_BASE_URL}/cart/${SESSION_ID}/update?dish_id=${dishId}&quantity=${quantity}`, {
            method: 'PUT'
        });
        if (!response.ok) throw new Error('Failed to update cart');
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
}

async function removeFromCart(dishId) {
    try {
        const response = await fetch(`${API_BASE_URL}/cart/${SESSION_ID}/remove/${dishId}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to remove from cart');
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
}

async function clearCart() {
    try {
        await fetch(`${API_BASE_URL}/cart/${SESSION_ID}`, {
            method: 'DELETE'
        });
        cart = { items: [], total_items: 0, total_amount: 0.0 };
        renderCart();
    } catch (error) {
        console.error('Error:', error);
    }
}

async function createOrder(orderData) {
    try {
        const response = await fetch(`${API_BASE_URL}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to create order');
        }
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
}

async function seedDatabase() {
    try {
        const response = await fetch(`${API_BASE_URL}/seed`, {
            method: 'POST'
        });
        if (!response.ok) throw new Error('Failed to seed database');
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
}

// ============================================
// UI FUNCTIONS
// ============================================

function renderDishes(dishList) {
    const container = document.getElementById('menuGrid');
    dishes = dishList;
    
    if (dishList.length === 0) {
        container.innerHTML = `
            <div class="loading-state">
                <p>No dishes found</p>
                <p class="text-muted">Click "Load Menu" to see available dishes</p>
            </div>
        `;
        return;
    }

    container.innerHTML = dishList.map(dish => {
        const emoji = getEmojiForCategory(dish.category);
        return `
        <div class="dish-card" data-id="${dish.id}">
            <div class="dish-image" style="${getGradientForCategory(dish.category)}">
                ${emoji}
                <button class="view-3d-btn" onclick="event.stopPropagation(); view3D('${dish.id}')">
                    View 3D
                </button>
            </div>
            <div class="dish-content">
                <div class="dish-header">
                    <h3>${escapeHtml(dish.name)}</h3>
                </div>
                <div class="dish-badges">
                    <span class="badge ${dish.is_veg ? 'veg' : 'non-veg'}">
                        ${dish.is_veg ? '●' : '▲'} ${dish.is_veg ? 'Veg' : 'Non-Veg'}
                    </span>
                    ${dish.spice_level > 0 ? `<span class="badge spice">${'🌶️'.repeat(dish.spice_level)}</span>` : ''}
                    <span class="badge category">${escapeHtml(dish.category)}</span>
                </div>
                <p class="dish-description">${escapeHtml(dish.description)}</p>
                <div class="dish-footer">
                    <div>
                        <div class="dish-price">$${dish.price.toFixed(2)}</div>
                        <div class="dish-meta-info">${dish.prep_time} min</div>
                    </div>
                    <button class="add-btn" ${!dish.is_available ? 'disabled' : ''} 
                            onclick="handleAddToCart('${dish.id}')">
                        ${!dish.is_available ? 'Unavailable' : 'ADD'}
                    </button>
                </div>
            </div>
        </div>
    `}).join('');
}

function getEmojiForCategory(category) {
    const categoryMap = {
        'Pizza': '🍕',
        'Burgers': '🍔',
        'Starters': '🥗',
        'Main Course': '🍛',
        'Pasta': '🍝',
        'Salads': '🥗',
        'Desserts': '🍰',
        'Beverages': '🥤'
    };
    return categoryMap[category] || '🍽️';
}

function getGradientForCategory(category) {
    const gradients = {
        'Pizza': 'background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        'Burgers': 'background: linear-gradient(135deg, #ffa751 0%, #ffe259 100%)',
        'Starters': 'background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        'Main Course': 'background: linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        'Pasta': 'background: linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
        'Salads': 'background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
        'Desserts': 'background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
        'Beverages': 'background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    };
    return gradients[category] || 'background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
}

function renderCart() {
    const cartItems = document.getElementById('cartItems');
    const cartSummary = document.getElementById('cartSummary');
    const cartCount = document.getElementById('cartCount');
    
    cartCount.textContent = cart.total_items;
    
    if (cart.items.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <p>🛒 Your cart is empty</p>
                <p class="text-muted">Add items from the menu</p>
            </div>
        `;
        cartSummary.style.display = 'none';
        return;
    }
    
    cartItems.innerHTML = cart.items.map(item => `
        <div class="cart-item">
            <div class="cart-item-header">
                <h4>${escapeHtml(item.dish_name)}</h4>
                <span class="item-price">$${item.price.toFixed(2)}</span>
            </div>
            <div class="cart-item-controls">
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="changeQuantity('${item.dish_id}', ${item.quantity - 1})">-</button>
                    <span class="quantity">${item.quantity}</span>
                    <button class="quantity-btn" onclick="changeQuantity('${item.dish_id}', ${item.quantity + 1})">+</button>
                </div>
                <div>
                    <span style="font-weight: bold;">$${item.subtotal.toFixed(2)}</span>
                    <button class="remove-item" onclick="handleRemoveFromCart('${item.dish_id}')">Remove</button>
                </div>
            </div>
        </div>
    `).join('');
    
    document.getElementById('subtotal').textContent = `$${cart.total_amount.toFixed(2)}`;
    document.getElementById('deliveryFee').textContent = `$${DELIVERY_FEE.toFixed(2)}`;
    document.getElementById('total').textContent = `$${(cart.total_amount + DELIVERY_FEE).toFixed(2)}`;
    cartSummary.style.display = 'block';
}

async function selectDish(dishId) {
    selectedDishId = dishId;
    
    const dish = dishes.find(d => d.id === dishId);
    if (!dish) return;
    
    createDishMesh(dish);
}

function view3D(dishId) {
    console.log('view3D called with dishId:', dishId);
    console.log('Current dishes array:', dishes);
    
    const dish = dishes.find(d => d.id === dishId);
    if (!dish) {
        console.error('Dish not found:', dishId);
        console.error('Available dish IDs:', dishes.map(d => d.id));
        showToast('Dish not found', 'error');
        return;
    }
    
    console.log('Creating mesh for dish:', dish.name);
    selectedDishId = dishId;
    
    try {
        createDishMesh(dish);
    } catch (error) {
        console.error('Error creating mesh:', error);
    }
    
    // Show modal with dish info
    const dishInfoElement = document.getElementById('dishInfo');
    if (dishInfoElement) {
        dishInfoElement.innerHTML = `
            <h4>${escapeHtml(dish.name)}</h4>
            <p>${escapeHtml(dish.description)}</p>
            <div style="display: flex; justify-content: space-between; margin-top: 1rem;">
                <strong>$${dish.price.toFixed(2)}</strong>
                <span>${dish.prep_time} min</span>
            </div>
        `;
    } else {
        console.error('dishInfo element not found');
    }
    
    const modal = document.getElementById('view3DModal');
    if (!modal) {
        console.error('view3DModal not found');
        return;
    }
    
    console.log('Opening modal');
    modal.classList.add('show');
    
    // Resize Three.js renderer after modal is shown
    setTimeout(() => {
        const container = document.getElementById('threejs-container');
        if (container && renderer) {
            const width = container.clientWidth;
            const height = container.clientHeight;
            console.log('Resizing renderer to:', width, 'x', height);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);
        } else {
            console.error('Container or renderer not found', {container, renderer});
        }
    }, 100);
}

function close3DModal() {
    document.getElementById('view3DModal').classList.remove('show');
}

async function handleAddToCart(dishId) {
    try {
        cart = await addToCart(dishId, 1);
        renderCart();
        showToast('Added to cart!', 'success');
    } catch (error) {
        showToast('Failed to add to cart', 'error');
    }
}

async function handleRemoveFromCart(dishId) {
    try {
        cart = await removeFromCart(dishId);
        renderCart();
        showToast('Removed from cart', 'success');
    } catch (error) {
        showToast('Failed to remove from cart', 'error');
    }
}

async function changeQuantity(dishId, newQuantity) {
    try {
        cart = await updateCartItem(dishId, newQuantity);
        renderCart();
    } catch (error) {
        showToast('Failed to update quantity', 'error');
    }
}

async function refreshData() {
    const vegOnly = document.getElementById('vegFilter')?.checked || false;
    
    const [dishList, cartData] = await Promise.all([
        fetchDishes('', vegOnly),
        fetchCart()
    ]);
    
    cart = cartData;
    dishes = dishList;
    renderDishes(dishList);
    renderCart();
}

async function handleSeed() {
    try {
        await seedDatabase();
        showToast('Menu loaded successfully!', 'success');
        await refreshData();
    } catch (error) {
        showToast('Failed to load menu', 'error');
    }
}

function openCheckout() {
    if (cart.items.length === 0) {
        showToast('Your cart is empty', 'error');
        return;
    }
    
    const summary = cart.items.map(item => `
        <div class="summary-row">
            <span>${item.dish_name} x ${item.quantity}</span>
            <span>$${item.subtotal.toFixed(2)}</span>
        </div>
    `).join('');
    
    document.getElementById('checkoutSummary').innerHTML = `
        ${summary}
        <div class="summary-row">
            <span>Delivery Fee:</span>
            <span>$${DELIVERY_FEE.toFixed(2)}</span>
        </div>
        <div class="summary-row total">
            <span>Total:</span>
            <span>$${(cart.total_amount + DELIVERY_FEE).toFixed(2)}</span>
        </div>
    `;
    
    document.getElementById('checkoutModal').classList.add('show');
}

function closeCheckout() {
    document.getElementById('checkoutModal').classList.remove('show');
    document.getElementById('checkoutForm').reset();
}

async function handleCheckout(e) {
    e.preventDefault();
    
    const orderData = {
        customer_name: document.getElementById('customerName').value,
        customer_phone: document.getElementById('customerPhone').value,
        delivery_address: document.getElementById('deliveryAddress').value,
        special_instructions: document.getElementById('specialInstructions').value || null,
        items: cart.items
    };
    
    try {
        const order = await createOrder(orderData);
        closeCheckout();
        await clearCart();
        showOrderConfirmation(order);
        showToast('Order placed successfully!', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function showOrderConfirmation(order) {
    document.getElementById('confirmOrderNumber').textContent = order.order_number;
    document.getElementById('confirmTotal').textContent = `$${order.total_amount.toFixed(2)}`;
    
    const deliveryTime = new Date(order.estimated_delivery);
    document.getElementById('confirmDelivery').textContent = deliveryTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    document.getElementById('confirmationModal').classList.add('show');
}

function closeConfirmation() {
    document.getElementById('confirmationModal').classList.remove('show');
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// EVENT LISTENERS
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Check if THREE.js is loaded
    if (typeof THREE === 'undefined') {
        console.error('THREE.js not loaded!');
        setTimeout(() => {
            if (typeof THREE !== 'undefined') {
                initThreeJS();
            }
        }, 1000);
    } else {
        initThreeJS();
    }
    
    refreshData();
    
    // Search functionality
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const filteredDishes = dishes.filter(dish => 
                dish.name.toLowerCase().includes(searchTerm) || 
                dish.description.toLowerCase().includes(searchTerm)
            );
            renderDishes(filteredDishes);
        });
    }
    
    // Category buttons
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const category = btn.dataset.category;
            const vegOnly = document.getElementById('vegFilter')?.checked || false;
            const dishList = await fetchDishes(category, vegOnly);
            renderDishes(dishList);
        });
    });
    
    // Filters
    const vegFilter = document.getElementById('vegFilter');
    if (vegFilter) {
        vegFilter.addEventListener('change', refreshData);
    }
    
    const availableFilter = document.getElementById('availableFilter');
    if (availableFilter) {
        availableFilter.addEventListener('change', () => {
            if (availableFilter.checked) {
                const availableDishes = dishes.filter(d => d.is_available);
                renderDishes(availableDishes);
            } else {
                renderDishes(dishes);
            }
        });
    }
    
    // Sort functionality
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            const sortedDishes = [...dishes];
            switch(e.target.value) {
                case 'price-low':
                    sortedDishes.sort((a, b) => a.price - b.price);
                    break;
                case 'price-high':
                    sortedDishes.sort((a, b) => b.price - a.price);
                    break;
                case 'name':
                    sortedDishes.sort((a, b) => a.name.localeCompare(b.name));
                    break;
            }
            renderDishes(sortedDishes);
        });
    }
    
    // Seed button
    const seedBtn = document.getElementById('seedBtn');
    if (seedBtn) {
        seedBtn.addEventListener('click', handleSeed);
    }
    
    // Cart buttons
    const viewCartBtn = document.getElementById('viewCartBtn');
    if (viewCartBtn) {
        viewCartBtn.addEventListener('click', () => {
            document.querySelector('.cart-sidebar').scrollIntoView({ behavior: 'smooth' });
        });
    }
    
    const clearCartBtn = document.getElementById('clearCartBtn');
    if (clearCartBtn) {
        clearCartBtn.addEventListener('click', () => {
            if (confirm('Clear all items from cart?')) clearCart();
        });
    }
    
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', openCheckout);
    }
    
    // Forms
    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', handleCheckout);
    }
    
    // 3D Controls
    const resetCameraBtn = document.getElementById('resetCameraBtn');
    if (resetCameraBtn) {
        resetCameraBtn.addEventListener('click', resetCamera);
    }
    
    const autoRotateBtn = document.getElementById('autoRotateBtn');
    if (autoRotateBtn) {
        autoRotateBtn.addEventListener('click', () => {
            autoRotate = !autoRotate;
            autoRotateBtn.classList.toggle('btn-primary', autoRotate);
        });
    }
});

// Global functions
window.selectDish = selectDish;
window.view3D = view3D;
window.close3DModal = close3DModal;
window.handleAddToCart = handleAddToCart;
window.handleRemoveFromCart = handleRemoveFromCart;
window.changeQuantity = changeQuantity;
window.closeCheckout = closeCheckout;
window.closeConfirmation = closeConfirmation;
