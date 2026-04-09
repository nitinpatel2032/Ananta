import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_URL,
    timeout: 10000,
});

// Add token to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Handle responses
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const requestUrl = error.config?.url || '';
        const isLoginRequest = requestUrl.includes('/auth/login');

        if (error.response?.status === 401 && !isLoginRequest) {
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export const authService = {
    login: (email, password) =>
        api.post('/auth/login', { email, password }),
    logout: () => api.post('/auth/logout'),
    getMe: () => api.get('/auth/me'),
};

export const configService = {
    getConfigs: () => api.get('/config'),
    getConfig: (key) => api.get(`/config/${key}`),
    updateConfig: (key, value) =>
        api.put(`/config/${key}`, { value }),
    createConfig: (data) => api.post('/config', data),
};

export const userService = {
    getUsers: (params) => api.get('/users', { params }),
    getUser: (id) => api.get(`/users/${id}`),
    createUser: (data) => api.post('/users', data),
    updateUser: (id, data) => api.put(`/users/${id}`, data),
    deleteUser: (id) => api.delete(`/users/${id}`),
};

export const roleService = {
    getRoles: () => api.get('/roles'),
    getPermissions: () => api.get('/roles/permissions'),
    createRole: (data) => api.post('/roles', data),
    updateRole: (id, data) => api.put(`/roles/${id}`, data),
    deleteRole: (id) => api.delete(`/roles/${id}`),
};

export const visitService = {
    getVisits: (params) => api.get('/visits', { params }),
    getVisit: (id) => api.get(`/visits/${id}`),
    updateVisit: (id, data) => api.put(`/visits/${id}`, data),
};

export const locationService = {
    getLocationHistory: (params) => api.get('/location/history', { params }),
};

export const orderService = {
    getOrders: (params) => api.get('/orders', { params }),
    getSalesReport: (params) => api.get('/reports/sales', { params }),
};

export const analyticsService = {
    getDashboardStats: (params) => api.get('/analytics/dashboard-stats', { params }),
    getSalesReport: (params) => api.get('/analytics/sales-report', { params }),
    getTopProducts: (params) => api.get('/analytics/top-products', { params }),
    getEmployeePerformance: (params) => api.get('/analytics/employee-performance', { params }),
    getVisitCompletion: (params) => api.get('/analytics/visit-completion', { params }),
};

export const productService = {
    getProducts: (params) => api.get('/products', { params }),
    getProduct: (id) => api.get(`/products/${id}`),
    createProduct: (data) => api.post('/products', data),
    updateProduct: (id, data) => api.put(`/products/${id}`, data),
    deleteProduct: (id) => api.delete(`/products/${id}`),
};

export const formService = {
    getForms: () => api.get('/forms'),
    getForm: (type) => api.get(`/forms/${type}`),
    createForm: (data) => api.post('/forms', data),
    updateForm: (id, data) => api.put(`/forms/${id}`, data),
    deleteForm: (id) => api.delete(`/forms/${id}`),
};

export const shopService = {
    getShops: (params) => api.get('/shops', { params }),
    createShop: (data) => api.post('/shops', data),
    updateShop: (id, data) => api.put(`/shops/${id}`, data),
    deleteShop: (id) => api.delete(`/shops/${id}`),
};

export default api;
