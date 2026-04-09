import io from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Socket.io client manager for mobile app
 * Handles connection, authentication, and event subscriptions
 */

class SocketManager {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.listeners = {};
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
    }

    /**
     * Resolve API base URL (same logic as API service)
     */
    getSocketURL() {
        const expoHost = this._getExpoHost();
        const socketURL =
            process.env.EXPO_PUBLIC_API_URL ||
            (expoHost ? `http://${expoHost}:5000` : null) ||
            (Platform.OS === 'android'
                ? 'http://10.0.2.2:5000'
                : 'http://localhost:5000');

        return socketURL;
    }

    _getExpoHost() {
        const hostUri =
            Constants?.expoConfig?.hostUri ||
            Constants?.manifest2?.extra?.expoClient?.hostUri ||
            Constants?.manifest?.debuggerHost;

        if (!hostUri) return null;
        return hostUri.split(':')[0];
    }

    /**
     * Connect to Socket.io server with authentication
     */
    async connect() {
        if (this.socket?.connected) {
            console.log('[Socket] Already connected');
            return;
        }

        try {
            const token = await AsyncStorage.getItem('token');

            if (!token) {
                console.warn('[Socket] No auth token, skipping connection');
                return;
            }

            const socketURL = this.getSocketURL();

            this.socket = io(socketURL, {
                auth: {
                    token,
                    authorization: `Bearer ${token}`,
                },
                extraHeaders: {
                    authorization: `Bearer ${token}`,
                },
                reconnection: true,
                reconnectionDelay: 1000,
                reconnectionDelayMax: 5000,
                reconnectionAttempts: this.maxReconnectAttempts,
                transports: ['websocket', 'polling'],
            });

            this._setupEventListeners();
        } catch (error) {
            console.error('[Socket] Connection error:', error);
        }
    }

    /**
     * Setup socket event handlers
     */
    _setupEventListeners() {
        // Connection events
        this.socket.on('connect', () => {
            this.isConnected = true;
            this.reconnectAttempts = 0;
            console.log('[Socket] Connected:', this.socket.id);

            // Subscribe to default rooms
            this._subscribeToDefaultRooms();

            // Emit custom event for app
            this._emitLocalEvent('socket:connected');
        });

        this.socket.on('disconnect', (reason) => {
            this.isConnected = false;
            console.log('[Socket] Disconnected:', reason);
            this._emitLocalEvent('socket:disconnected', { reason });
        });

        this.socket.on('connect_error', (error) => {
            console.error('[Socket] Connection error:', error);
            this._emitLocalEvent('socket:error', { error });
        });

        this.socket.on('error', (error) => {
            console.error('[Socket] Socket error:', error);
            this._emitLocalEvent('socket:error', { error });
        });

        // Real-time notification events
        this.socket.on('new-order-assigned', (data) => {
            console.log('[Socket] New order assigned:', data);
            this._emitLocalEvent('notification:new-order', data);
        });

        this.socket.on('order-status-updated', (data) => {
            console.log('[Socket] Order status updated:', data);
            this._emitLocalEvent('notification:order-status', data);
        });

        this.socket.on('visit-completed', (data) => {
            console.log('[Socket] Visit completed:', data);
            this._emitLocalEvent('notification:visit-completed', data);
        });

        this.socket.on('employee-location-update', (data) => {
            this._emitLocalEvent('tracking:location-update', data);
        });

        // Error handling
        this.socket.on('error', (data) => {
            console.error('[Socket] Server error:', data);
            this._emitLocalEvent('socket:server-error', data);
        });
    }

    /**
     * Subscribe to default rooms based on user role
     */
    _subscribeToDefaultRooms() {
        // Subscribe to live tracking for managers
        this.socket.emit('subscribe-live-tracking');

        console.log('[Socket] Subscribed to default rooms');
    }

    /**
     * Subscribe to specific order updates
     */
    subscribeToOrder(orderId) {
        if (!this.socket?.connected) {
            console.warn('[Socket] Not connected, cannot subscribe to order');
            return;
        }
        this.socket.emit('order-subscribed', orderId);
        console.log('[Socket] Subscribed to order:', orderId);
    }

    /**
     * Unsubscribe from specific order updates
     */
    unsubscribeFromOrder(orderId) {
        if (!this.socket?.connected) return;
        this.socket.emit('order-unsubscribed', orderId);
        console.log('[Socket] Unsubscribed from order:', orderId);
    }

    /**
     * Broadcast employee location (for tracking)
     */
    updateLocation(location, shopId) {
        if (!this.socket?.connected) {
            console.warn('[Socket] Not connected, cannot update location');
            return;
        }

        this.socket.emit('employee-location-update', {
            location: {
                latitude: location.latitude,
                longitude: location.longitude,
                accuracy: location.accuracy,
            },
            shopId,
        });
    }

    /**
     * Notify visit completion
     */
    notifyVisitCompleted(visitData) {
        if (!this.socket?.connected) {
            console.warn('[Socket] Not connected, cannot notify visit');
            return;
        }

        this.socket.emit('visit-completed', {
            visitId: visitData._id,
            shopId: visitData.shop?._id,
            employeeId: visitData.employee?._id,
        });
    }

    /**
     * Register local event listener
     */
    addEventListener(eventName, callback) {
        if (!this.listeners[eventName]) {
            this.listeners[eventName] = [];
        }
        this.listeners[eventName].push(callback);

        return () => {
            this.listeners[eventName] = this.listeners[eventName].filter(
                (cb) => cb !== callback
            );
        };
    }

    /**
     * Emit local event to all listeners
     */
    _emitLocalEvent(eventName, data) {
        if (this.listeners[eventName]) {
            this.listeners[eventName].forEach((callback) => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`[Socket] Error in listener for ${eventName}:`, error);
                }
            });
        }
    }

    /**
     * Reconnect to server
     */
    reconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket.connect();
        } else {
            this.connect();
        }
    }

    /**
     * Disconnect from server
     */
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.isConnected = false;
        }
    }

    /**
     * Check if socket is connected
     */
    isSocketConnected() {
        return this.isConnected && this.socket?.connected;
    }
}

// Export singleton instance
export const socketManager = new SocketManager();

export default socketManager;
