const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Authenticate user
exports.authenticate = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token, authorization denied',
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;

        const user = await User.findById(decoded.id).populate('role');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User not found',
            });
        }

        req.userDetails = user;
        next();
    } catch (error) {
        res.status(401).json({
            success: false,
            message: 'Token is not valid',
        });
    }
};

// Authorize based on role
exports.authorize = (requiredRoles) => {
    return (req, res, next) => {
        if (!req.userDetails) {
            return res.status(403).json({
                success: false,
                message: 'No user details found',
            });
        }

        const userRole = req.userDetails.role.name;

        if (!requiredRoles.includes(userRole)) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to perform this action',
            });
        }

        next();
    };
};

// Check specific permission
exports.checkPermission = (requiredPermissions) => {
    return (req, res, next) => {
        if (!req.userDetails) {
            return res.status(403).json({
                success: false,
                message: 'No user details found',
            });
        }

        const userPermissions = req.userDetails.role?.permissions || [];
        const hasPermission = requiredPermissions.some((perm) =>
            userPermissions.includes(perm)
        );

        if (!hasPermission) {
            return res.status(403).json({
                success: false,
                message: 'Insufficient permissions',
            });
        }

        next();
    };
};
