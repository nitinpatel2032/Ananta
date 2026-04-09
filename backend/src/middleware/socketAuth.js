const jwt = require('jsonwebtoken');
const User = require('../models/User');

const extractToken = (socket) => {
    const authToken = socket.handshake?.auth?.token;
    const authAuthorization = socket.handshake?.auth?.authorization;
    const headerAuthorization = socket.handshake?.headers?.authorization;
    const queryToken = socket.handshake?.query?.token;

    const parseBearer = (value) => {
        if (!value || typeof value !== 'string') return null;
        if (value.startsWith('Bearer ')) {
            return value.split(' ')[1];
        }
        return value;
    };

    return (
        parseBearer(authToken) ||
        parseBearer(authAuthorization) ||
        parseBearer(headerAuthorization) ||
        parseBearer(queryToken)
    );
};

/**
 * Socket.io authentication middleware
 * Verifies JWT token from handshake headers
 */
exports.socketAuthMiddleware = (socket, next) => {
    const token = extractToken(socket);

    if (!token) {
        return next(new Error('Authentication required'));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_key');
        socket.userId = decoded.id;
        socket.userRole = decoded.role;
        next();
    } catch (error) {
        next(new Error('Invalid token'));
    }
};

/**
 * Verify socket user has required permissions
 */
exports.validateSocketPermission = (requiredPermission) => {
    return (socket, next) => {
        // For now, check if user exists (expanded later with actual permission checks)
        if (!socket.userId) {
            return next(new Error('Unauthorized'));
        }
        next();
    };
};

/**
 * Get authenticated socket user data
 */
exports.getSocketUser = async (socket) => {
    try {
        const user = await User.findById(socket.userId)
            .select('_id firstName lastName email role')
            .populate('role', 'name permissions');
        return user;
    } catch (error) {
        console.error('Error fetching socket user:', error);
        return null;
    }
};
