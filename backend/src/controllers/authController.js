const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Role = require('../models/Role');
const AuditLog = require('../models/AuditLog');

// @desc Login user
// @route POST /auth/login
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email and password',
            });
        }

        const user = await User.findOne({ email }).populate('role').select('+password');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials',
            });
        }

        const isMatch = await user.matchPassword(password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials',
            });
        }

        // Update last login
        user.lastLogin = new Date();
        user.isOnline = true;
        await user.save();

        // Create audit log
        await AuditLog.create({
            action: 'LOGIN',
            performedBy: user._id,
            resourceType: 'User',
            resourceId: user._id,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
        });

        const token = jwt.sign(
            { id: user._id, role: user.role.name },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '7d' }
        );

        res.status(200).json({
            success: true,
            token,
            user: user.toJSON(),
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Logout user
// @route POST /auth/logout
exports.logout = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        user.isOnline = false;
        await user.save();

        await AuditLog.create({
            action: 'LOGOUT',
            performedBy: req.user.id,
            resourceType: 'User',
            resourceId: req.user.id,
        });

        res.status(200).json({
            success: true,
            message: 'Logged out successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get current user
// @route GET /auth/me
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).populate('role');

        res.status(200).json({
            success: true,
            data: user,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Update current user profile
// @route PUT /auth/me
exports.updateMe = async (req, res) => {
    try {
        const allowedUpdates = ['firstName', 'lastName', 'phone'];
        const updates = {};

        allowedUpdates.forEach((field) => {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                updates[field] = req.body[field];
            }
        });

        const user = await User.findByIdAndUpdate(req.user.id, updates, {
            new: true,
            runValidators: true,
        }).populate('role');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }

        await AuditLog.create({
            action: 'UPDATE_USER',
            performedBy: req.user.id,
            resourceType: 'User',
            resourceId: req.user.id,
            resourceName: `${user.firstName} ${user.lastName}`,
        });

        res.status(200).json({
            success: true,
            data: user,
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
