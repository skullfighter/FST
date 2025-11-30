/**
 * Admin Panel JavaScript
 */

const API_BASE_URL = '/api';
let token = localStorage.getItem('admin_token');
let currentUser = null;
let allOrders = [];
let allDishes = [];

// ============================================
// AUTHENTICATION
// ============================================

document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        if (!response.ok) {
            throw new Error('Invalid credentials');
        }
        
        const data = await response.json();
        
        if (data.user.role !== 'admin') {
            showToast('Access denied. Admin account required.', 'error');
            return;
        }
        
        token = data.access_token;
        currentUser = data.user;
        localStorage.setItem('admin_token', token);
        localStorage.setItem('admin_user', JSON.stringify(currentUser));
        
        showDashboard();
    } catch (error) {
        showToast('Login failed: ' + error.message, 'error');
    }
});

function logout() {
    token = null;
    currentUser = null;
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('adminDashboard').style.display = 'none';
}

function showDashboard() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
    document.getElementById('adminName').textContent = currentUser.full_name;
    loadDashboardData();
}

// ============================================
// API CALLS WITH AUTH
// ============================================

async function apiCall(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers
    });
    
    if (response.status === 401) {
        logout();
        throw new Error('Session expired');
    }
    
    return response;
}

// ============================================
// TAB SWITCHING
// ============================================

function switchTab(tabName) {
    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    
    // Update tab content
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById(tabName + 'Tab').classList.add('active');
    
    // Load tab data
    if (tabName === 'dashboard') {
        loadDashboardData();
    } else if (tabName === 'menu') {
        loadMenuData();
    } else if (tabName === 'orders') {
        loadOrdersData();
    }
}

// ============================================
// DASHBOARD
// ============================================

async function loadDashboardData() {
    try {
        const [ordersResponse, dishesResponse] = await Promise.all([
            apiCall('/admin/orders'),
            apiCall('/products')
        ]);
        
        allOrders = await ordersResponse.json();
        allDishes = await dishesResponse.json();
        
        // Calculate stats
        const pendingCount = allOrders.filter(o => o.status === 'Pending').length;
        const totalRevenue = allOrders
            .filter(o => o.status !== 'Cancelled')
            .reduce((sum, o) => sum + o.total_amount, 0);
        
        document.getElementById('totalOrders').textContent = allOrders.length;
        document.getElementById('totalDishes').textContent = allDishes.length;
        document.getElementById('pendingOrders').textContent = pendingCount;
        document.getElementById('totalRevenue').textContent = `$${totalRevenue.toFixed(2)}`;
        
        // Show recent orders
        const recentOrders = allOrders.slice(0, 5);
        renderRecentOrders(recentOrders);
    } catch (error) {
        showToast('Failed to load dashboard data', 'error');
    }
}

function renderRecentOrders(orders) {
    const container = document.getElementById('recentOrdersList');
    
    if (orders.length === 0) {
        container.innerHTML = '<p>No orders yet</p>';
        return;
    }
    
    container.innerHTML = orders.map(order => `
        <div class="order-card">
            <div class="order-header">
                <div class="order-number">#${order.order_number}</div>
                <div class="status-badge ${order.status.toLowerCase().replace(/\s/g, '-')}">${order.status}</div>
            </div>
            <div class="order-details">
                <div class="order-detail">
                    <strong>Customer</strong>
                    ${order.customer_name}
                </div>
                <div class="order-detail">
                    <strong>Phone</strong>
                    ${order.customer_phone}
                </div>
                <div class="order-detail">
                    <strong>Total</strong>
                    $${order.total_amount.toFixed(2)}
                </div>
                <div class="order-detail">
                    <strong>Time</strong>
                    ${new Date(order.created_at).toLocaleString()}
                </div>
            </div>
            <div class="order-actions">
                <select class="btn btn-small btn-primary" onchange="updateOrderStatus('${order.id}', this.value)">
                    <option value="" selected>Change Status</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Preparing">Preparing</option>
                    <option value="Out for Delivery">Out for Delivery</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                </select>
            </div>
        </div>
    `).join('');
}

// ============================================
// MENU MANAGEMENT
// ============================================

async function loadMenuData() {
    try {
        const response = await apiCall('/products');
        allDishes = await response.json();
        renderMenuList(allDishes);
    } catch (error) {
        showToast('Failed to load menu', 'error');
    }
}

function renderMenuList(dishes) {
    const container = document.getElementById('menuList');
    
    if (dishes.length === 0) {
        container.innerHTML = '<p>No dishes in menu</p>';
        return;
    }
    
    container.innerHTML = dishes.map(dish => `
        <div class="menu-card">
            <div class="menu-card-header" style="${getGradientForCategory(dish.category)}">
                ${getEmojiForCategory(dish.category)}
            </div>
            <div class="menu-card-body">
                <h3>${dish.name}</h3>
                <p>${dish.description}</p>
                <div class="menu-card-meta">
                    <span class="menu-badge ${dish.is_veg ? 'veg' : 'non-veg'}">
                        ${dish.is_veg ? 'Veg' : 'Non-Veg'}
                    </span>
                    <span class="menu-badge category">${dish.category}</span>
                    <span class="menu-badge">${dish.prep_time} min</span>
                </div>
                <div class="menu-card-footer">
                    <div class="price">$${dish.price.toFixed(2)}</div>
                    <div class="menu-actions">
                        <button class="btn btn-small btn-info" onclick='editDish(${JSON.stringify(dish).replace(/'/g, "&apos;")})'>Edit</button>
                        <button class="btn btn-small btn-danger" onclick="deleteDish('${dish.id}')">Delete</button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function getEmojiForCategory(category) {
    const map = {
        'Pizza': '🍕', 'Burgers': '🍔', 'Starters': '🥗',
        'Main Course': '🍛', 'Pasta': '🍝', 'Salads': '🥗',
        'Desserts': '🍰', 'Beverages': '🥤'
    };
    return map[category] || '🍽️';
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

// ============================================
// DISH MODAL
// ============================================

function showAddDishModal() {
    document.getElementById('dishModalTitle').textContent = 'Add New Dish';
    document.getElementById('dishForm').reset();
    document.getElementById('dishId').value = '';
    document.getElementById('dishIsAvailable').checked = true;
    document.getElementById('dishModal').classList.add('show');
}

function editDish(dish) {
    document.getElementById('dishModalTitle').textContent = 'Edit Dish';
    document.getElementById('dishId').value = dish.id;
    document.getElementById('dishName').value = dish.name;
    document.getElementById('dishPrice').value = dish.price;
    document.getElementById('dishDescription').value = dish.description;
    document.getElementById('dishCategory').value = dish.category;
    document.getElementById('dishPrepTime').value = dish.prep_time;
    document.getElementById('dishSpiceLevel').value = dish.spice_level;
    document.getElementById('dishColor').value = dish.color;
    document.getElementById('dishShape').value = dish.shape;
    document.getElementById('dishModelUrl').value = dish.model_url || '';
    document.getElementById('dishIsVeg').checked = dish.is_veg;
    document.getElementById('dishIsAvailable').checked = dish.is_available;
    document.getElementById('dishModal').classList.add('show');
}

function closeDishModal() {
    document.getElementById('dishModal').classList.remove('show');
}

document.getElementById('dishForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const dishId = document.getElementById('dishId').value;
    const dishData = {
        name: document.getElementById('dishName').value,
        price: parseFloat(document.getElementById('dishPrice').value),
        description: document.getElementById('dishDescription').value,
        category: document.getElementById('dishCategory').value,
        prep_time: parseInt(document.getElementById('dishPrepTime').value),
        spice_level: document.getElementById('dishSpiceLevel').value,
        color: document.getElementById('dishColor').value || '#3498db',
        shape: document.getElementById('dishShape').value,
        model_url: document.getElementById('dishModelUrl').value || null,
        is_veg: document.getElementById('dishIsVeg').checked,
        is_available: document.getElementById('dishIsAvailable').checked
    };
    
    try {
        if (dishId) {
            // Update existing dish
            await apiCall(`/admin/products/${dishId}`, {
                method: 'PUT',
                body: JSON.stringify(dishData)
            });
            showToast('Dish updated successfully', 'success');
        } else {
            // Create new dish
            await apiCall('/admin/products', {
                method: 'POST',
                body: JSON.stringify(dishData)
            });
            showToast('Dish created successfully', 'success');
        }
        
        closeDishModal();
        loadMenuData();
    } catch (error) {
        showToast('Failed to save dish', 'error');
    }
});

async function deleteDish(dishId) {
    if (!confirm('Are you sure you want to delete this dish?')) {
        return;
    }
    
    try {
        await apiCall(`/admin/products/${dishId}`, {
            method: 'DELETE'
        });
        showToast('Dish deleted successfully', 'success');
        loadMenuData();
    } catch (error) {
        showToast('Failed to delete dish', 'error');
    }
}

// ============================================
// ORDERS MANAGEMENT
// ============================================

async function loadOrdersData() {
    try {
        const response = await apiCall('/admin/orders');
        allOrders = await response.json();
        renderOrdersList(allOrders);
    } catch (error) {
        showToast('Failed to load orders', 'error');
    }
}

function filterOrders() {
    const status = document.getElementById('orderStatusFilter').value;
    const filtered = status ? allOrders.filter(o => o.status === status) : allOrders;
    renderOrdersList(filtered);
}

function renderOrdersList(orders) {
    const container = document.getElementById('ordersList');
    
    if (orders.length === 0) {
        container.innerHTML = '<p>No orders found</p>';
        return;
    }
    
    container.innerHTML = orders.map(order => `
        <div class="order-card">
            <div class="order-header">
                <div class="order-number">#${order.order_number}</div>
                <div class="status-badge ${order.status.toLowerCase().replace(/\s/g, '-')}">${order.status}</div>
            </div>
            <div class="order-details">
                <div class="order-detail">
                    <strong>Customer</strong>
                    ${order.customer_name}
                </div>
                <div class="order-detail">
                    <strong>Phone</strong>
                    ${order.customer_phone}
                </div>
                <div class="order-detail">
                    <strong>Address</strong>
                    ${order.delivery_address}
                </div>
                <div class="order-detail">
                    <strong>Total</strong>
                    $${order.total_amount.toFixed(2)}
                </div>
                <div class="order-detail">
                    <strong>Time</strong>
                    ${new Date(order.created_at).toLocaleString()}
                </div>
            </div>
            <div class="order-items">
                <strong>Items:</strong>
                ${order.items.map(item => `
                    <div class="order-item">
                        <span>${item.dish_name} x ${item.quantity}</span>
                        <span>$${item.subtotal.toFixed(2)}</span>
                    </div>
                `).join('')}
            </div>
            ${order.special_instructions ? `<p><strong>Instructions:</strong> ${order.special_instructions}</p>` : ''}
            <div class="order-actions">
                <select class="btn btn-small btn-primary" onchange="updateOrderStatus('${order.id}', this.value)">
                    <option value="" selected>Change Status</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Preparing">Preparing</option>
                    <option value="Out for Delivery">Out for Delivery</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                </select>
            </div>
        </div>
    `).join('');
}

async function updateOrderStatus(orderId, newStatus) {
    if (!newStatus) return;
    
    try {
        await apiCall(`/admin/orders/${orderId}/status?status=${encodeURIComponent(newStatus)}`, {
            method: 'PUT'
        });
        showToast('Order status updated', 'success');
        loadDashboardData();
        loadOrdersData();
    } catch (error) {
        showToast('Failed to update order status', 'error');
    }
}

// ============================================
// UTILITIES
// ============================================

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Check if already logged in
    const savedToken = localStorage.getItem('admin_token');
    const savedUser = localStorage.getItem('admin_user');
    
    if (savedToken && savedUser) {
        token = savedToken;
        currentUser = JSON.parse(savedUser);
        showDashboard();
    }
});
