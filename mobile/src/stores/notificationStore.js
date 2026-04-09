import { create } from 'zustand';

/**
 * Zustand store for managing notifications
 * Handles notification state, displaying, hiding, and clearing
 */
export const useNotificationStore = create((set, get) => ({
    notifications: [],

    /**
     * Add a new notification
     */
    addNotification: (notification) => {
        const id = Date.now().toString();
        const newNotification = {
            id,
            type: 'info', // info, success, warning, error
            title: '',
            message: '',
            duration: 4000, // Auto-dismiss after 4 seconds
            ...notification,
        };

        set((state) => ({
            notifications: [...state.notifications, newNotification],
        }));

        // Auto-dismiss if duration is set
        if (newNotification.duration > 0) {
            setTimeout(() => {
                get().removeNotification(id);
            }, newNotification.duration);
        }

        return id;
    },

    /**
     * Remove notification by ID
     */
    removeNotification: (id) => {
        set((state) => ({
            notifications: state.notifications.filter((n) => n.id !== id),
        }));
    },

    /**
     * Clear all notifications
     */
    clearNotifications: () => {
        set({ notifications: [] });
    },

    /**
     * Handle order status update notification
     */
    notifyOrderStatus: (orderData) => {
        const statusMessages = {
            draft: 'Order saved as draft',
            submitted: 'Order submitted successfully',
            confirmed: 'Order confirmed by manager',
            cancelled: 'Order has been cancelled',
        };

        get().addNotification({
            type: 'info',
            title: `Order ${orderData.orderNumber || 'Update'}`,
            message: statusMessages[orderData.newStatus] || 'Order status changed',
            data: orderData,
        });
    },

    /**
     * Handle new order alert
     */
    notifyNewOrder: (orderData) => {
        get().addNotification({
            type: 'success',
            title: 'New Order Assigned',
            message: `${orderData.shopName}: ₹${orderData.totalAmount} (${orderData.itemCount} items)`,
            duration: 5000,
            data: orderData,
        });
    },

    /**
     * Handle visit completed notification
     */
    notifyVisitCompleted: (visitData) => {
        get().addNotification({
            type: 'success',
            title: 'Visit Completed',
            message: `${visitData.shopName} - Completed by ${visitData.employeeName}`,
            duration: 4000,
            data: visitData,
        });
    },

    /**
     * Handle error notifications
     */
    notifyError: (message, title = 'Error') => {
        get().addNotification({
            type: 'error',
            title,
            message,
            duration: 5000,
        });
    },

    /**
     * Handle success notifications
     */
    notifySuccess: (message, title = 'Success') => {
        get().addNotification({
            type: 'success',
            title,
            message,
            duration: 3000,
        });
    },

    /**
     * Handle warning notifications
     */
    notifyWarning: (message, title = 'Warning') => {
        get().addNotification({
            type: 'warning',
            title,
            message,
            duration: 4000,
        });
    },
}));
