import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const resolveExpoHost = () => {
    const hostUri =
        Constants?.expoConfig?.hostUri ||
        Constants?.manifest2?.extra?.expoClient?.hostUri ||
        Constants?.manifest?.debuggerHost;

    if (!hostUri) return null;

    return hostUri.split(':')[0];
};

const expoHost = resolveExpoHost();

const API_URL =
    process.env.EXPO_PUBLIC_API_URL ||
    (expoHost ? `http://${expoHost}:5000/api` : null) ||
    (Platform.OS === 'android'
        ? 'http://10.0.2.2:5000/api'
        : 'http://localhost:5000/api');

if (__DEV__) {
    console.log('[API] Base URL:', API_URL);
}

// Create axios instance
const api = axios.create({
    baseURL: API_URL,
    timeout: 10000,
});

// Add token to requests
api.interceptors.request.use(
    async (config) => {
        const token = await AsyncStorage.getItem('token');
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
        if (error.response?.status === 401) {
            await AsyncStorage.removeItem('token');
            // Redirect to login
        }
        return Promise.reject(error);
    }
);

export const authService = {
    login: (email, password) =>
        api.post('/auth/login', { email, password }),
    logout: () => api.post('/auth/logout'),
    getMe: () => api.get('/auth/me'),
    updateMe: (data) => api.put('/auth/me', data),
};

export const configService = {
    getConfigs: () => api.get('/config'),
    getConfig: (key) => api.get(`/config/${key}`),
};

export const visitService = {
    createVisit: (data) => api.post('/visits', data),
    getVisits: (params) => api.get('/visits', { params }),
    getVisit: (id) => api.get(`/visits/${id}`),
    completeVisit: (id) => api.post(`/visits/${id}/complete`),
};

export const locationService = {
    updateLocation: (data) => api.post('/location/update', data),
    batchUpdateLocations: (locations) =>
        api.post('/location/batch', { locations }),
    getLocationHistory: (params) => api.get('/location/history', { params }),
};

export const orderService = {
    createOrder: (data) => api.post('/orders', data),
    getOrders: (params) => api.get('/orders', { params }),
    getOrder: (id) => api.get(`/orders/${id}`),
    updateOrder: (id, data) => api.put(`/orders/${id}`, data),
    deleteOrder: (id) => api.delete(`/orders/${id}`),
};

export const productService = {
    getProducts: (params) => api.get('/products', { params }),
    getProduct: (id) => api.get(`/products/${id}`),
};

export const shopService = {
    getShops: (params) => api.get('/shops', { params }),
    createShop: (data) => api.post('/shops', data),
    updateShop: (id, data) => api.put(`/shops/${id}`, data),
    deleteShop: (id) => api.delete(`/shops/${id}`),
};

export const formService = {
    getForms: () => api.get('/forms'),
    getForm: (type) => api.get(`/forms/${type}`),
};

export default api;
