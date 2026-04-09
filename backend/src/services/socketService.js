/**
 * Socket.io Event Broadcaster
 * Handles room-based and targeted notifications
 */

class SocketBroadcaster {
    constructor(io) {
        this.io = io;
    }

    /**
     * Notify about order status change
     * Sends to: order creator, assigned employees, shops involved
     */
    notifyOrderStatusChange(orderId, newStatus, metadata = {}) {
        if (!this.io) return;

        const event = 'order-status-updated';
        const payload = {
            orderId,
            newStatus,
            timestamp: new Date(),
            ...metadata,
        };

        // Notify order-specific room
        this.io.to(`order:${orderId}`).emit(event, payload);

        // Notify all dashboard users
        this.io.to('dashboard').emit(event, payload);

        console.log(`[Socket] Order ${orderId} status -> ${newStatus}`);
    }

    /**
     * Alert employees about new order
     * Sends to: designated employee, team lead, admin
     */
    alertNewOrder(orderId, orderData, assignedEmployeeId) {
        if (!this.io) return;

        const event = 'new-order-assigned';
        const payload = {
            orderId,
            shopName: orderData.shop?.shopName,
            totalAmount: orderData.total,
            itemCount: (orderData.products || []).length,
            timestamp: new Date(),
        };

        // Notify assigned employee
        this.io.to(`employee:${assignedEmployeeId}`).emit(event, payload);

        // Notify all managers
        this.io.to('managers').emit(event, payload);

        // Notify dashboard
        this.io.to('dashboard').emit(event, payload);

        console.log(`[Socket] New order alert for employee: ${assignedEmployeeId}`);
    }

    /**
     * Notify visit completion
     * Sends to: visit creator, shop, team lead
     */
    notifyVisitCompleted(visitId, visitData) {
        if (!this.io) return;

        const event = 'visit-completed';
        const payload = {
            visitId,
            shopId: visitData.shop?._id,
            shopName: visitData.shop?.shopName,
            employeeId: visitData.employee?._id,
            employeeName: visitData.employee?.firstName,
            timestamp: new Date(),
        };

        // Notify shop-specific room
        this.io.to(`shop:${visitData.shop?._id}`).emit(event, payload);

        // Notify employee
        this.io.to(`employee:${visitData.employee?._id}`).emit(event, payload);

        // Notify managers
        this.io.to('managers').emit(event, payload);

        console.log(`[Socket] Visit completed notification: ${visitId}`);
    }

    /**
     * Broadcast employee location (for live tracking)
     * Sends to: authorized tracking room
     */
    broadcastEmployeeLocation(employeeId, location, shopId) {
        if (!this.io) return;

        const event = 'employee-location-update';
        const payload = {
            employeeId,
            shopId,
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy,
            timestamp: new Date(),
        };

        // Only send to live tracking subscribers (dashboard admins)
        this.io.to('live-tracking').emit(event, payload);

        // Also route to shop-specific tracking if needed
        this.io.to(`shop-tracking:${shopId}`).emit(event, payload);
    }

    /**
     * Join socket user to relevant rooms
     * Called on connect based on user role/data
     */
    assignUserToRooms(socket, user) {
        if (!socket) return;

        // All authenticated users
        socket.join('authenticated');

        // Role-based rooms
        if (user.role?.name === 'admin' || user.role?.name === 'manager') {
            socket.join('managers');
            socket.join('dashboard');
            socket.join('live-tracking');
        }

        // Employee-specific room
        if (user.role?.name === 'employee') {
            socket.join(`employee:${user._id}`);
        }

        // Shop-specific room (if user belongs to shop)
        if (user.shop) {
            socket.join(`shop:${user.shop}`);
        }

        console.log(`[Socket] User ${user._id} joined rooms: [authenticated, ${user.role?.name || 'user'}]`);
    }

    /**
     * Remove user from all rooms on disconnect
     */
    removeUserFromRooms(socket, userId) {
        if (!socket) return;
        socket.leaveAll();
        console.log(`[Socket] User ${userId} disconnected from all rooms`);
    }

    /**
     * Send targeted notification to specific user
     */
    notifyUser(userId, eventName, payload) {
        if (!this.io) return;
        this.io.to(`employee:${userId}`).emit(eventName, {
            ...payload,
            timestamp: new Date(),
        });
    }

    /**
     * Broadcast to all connected clients (use sparingly)
     */
    broadcastToAll(eventName, payload) {
        if (!this.io) return;
        this.io.emit(eventName, {
            ...payload,
            timestamp: new Date(),
        });
        console.log(`[Socket] Broadcast to all: ${eventName}`);
    }
}

module.exports = SocketBroadcaster;
