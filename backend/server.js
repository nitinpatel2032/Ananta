const http = require('http');
const socketIO = require('socket.io');
const app = require('./src/app');
const { socketAuthMiddleware, getSocketUser } = require('./src/middleware/socketAuth');
const SocketBroadcaster = require('./src/services/socketService');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);
const io = socketIO(server, {
    cors: {
        origin: [process.env.MOBILE_APP_URL, process.env.ADMIN_DASHBOARD_URL, 'http://localhost:3000', 'http://localhost:19000'],
        credentials: true,
    },
});

// Initialize Socket broadcaster
const socketBroadcaster = new SocketBroadcaster(io);

// Attach to app for use in controllers
app.locals.socketBroadcaster = socketBroadcaster;

// Socket.IO authentication middleware
io.use(socketAuthMiddleware);

// Socket.IO connection handling
io.on('connection', async (socket) => {
    console.log(`[Socket] User connected: ${socket.id} (userId: ${socket.userId})`);

    // Get authenticated user and assign to rooms
    const user = await getSocketUser(socket);
    if (user) {
        socketBroadcaster.assignUserToRooms(socket, user);
    }

    // ===== Location Tracking Events =====
    socket.on('employee-location-update', (data) => {
        socketBroadcaster.broadcastEmployeeLocation(
            socket.userId,
            data.location,
            data.shopId
        );
    });

    socket.on('subscribe-live-tracking', () => {
        socket.join('live-tracking');
        console.log(`[Socket] User ${socket.userId} subscribed to live tracking`);
    });

    socket.on('unsubscribe-live-tracking', () => {
        socket.leave('live-tracking');
        console.log(`[Socket] User ${socket.userId} unsubscribed from live tracking`);
    });

    // ===== Visit Events =====
    socket.on('visit-completed', (data) => {
        socketBroadcaster.notifyVisitCompleted(data.visitId, data);
    });

    // ===== Order Events =====
    socket.on('order-submitted', (data) => {
        socketBroadcaster.alertNewOrder(data.orderId, data.orderData, data.assignedEmployeeId);
    });

    socket.on('order-subscribed', (orderId) => {
        socket.join(`order:${orderId}`);
        console.log(`[Socket] User ${socket.userId} subscribed to order: ${orderId}`);
    });

    socket.on('order-unsubscribed', (orderId) => {
        socket.leave(`order:${orderId}`);
        console.log(`[Socket] User ${socket.userId} unsubscribed from order: ${orderId}`);
    });

    // ===== Connection Lifecycle =====
    socket.on('disconnect', () => {
        if (user) {
            socketBroadcaster.removeUserFromRooms(socket, user._id);
        }
        console.log(`[Socket] User disconnected: ${socket.id}`);
    });

    socket.on('error', (error) => {
        console.error(`[Socket] Error: ${error}`);
    });
});

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

module.exports = { server, io };
