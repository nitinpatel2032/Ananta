const User = require('../models/User');
const Role = require('../models/Role');
const AuditLog = require('../models/AuditLog');

// @desc Get all users
// @route GET /users
exports.getUsers = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const users = await User.find()
            .populate('role')
            .skip(skip)
            .limit(limit);

        const total = await User.countDocuments();

        res.status(200).json({
            success: true,
            data: users,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get single user
// @route GET /users/:id
exports.getUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).populate('role');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }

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

// @desc Create user
// @route POST /users
exports.createUser = async (req, res) => {
    try {
        const { firstName, lastName, email, phone, role, assignedAreas, password } =
            req.body;

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({
                success: false,
                message: 'User already exists',
            });
        }

        const user = await User.create({
            firstName,
            lastName,
            email,
            phone,
            role,
            assignedAreas,
            password,
            createdBy: req.user.id,
        });

        await user.populate('role');

        // Create audit log
        await AuditLog.create({
            action: 'CREATE_USER',
            performedBy: req.user.id,
            resourceType: 'User',
            resourceId: user._id,
            resourceName: `${user.firstName} ${user.lastName}`,
        });

        res.status(201).json({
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

// @desc Update user
// @route PUT /users/:id
exports.updateUser = async (req, res) => {
    try {
        let user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }

        const updates = req.body;
        delete updates.password; // Don't allow password update here

        user = await User.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true,
        }).populate('role');

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE_USER',
            performedBy: req.user.id,
            resourceType: 'User',
            resourceId: user._id,
            resourceName: `${user.firstName} ${user.lastName}`,
        });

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

// @desc Delete user
// @route DELETE /users/:id
exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }

        const userName = `${user.firstName} ${user.lastName}`;
        await User.findByIdAndDelete(req.params.id);

        // Create audit log
        await AuditLog.create({
            action: 'DELETE_USER',
            performedBy: req.user.id,
            resourceType: 'User',
            resourceId: req.params.id,
            resourceName: userName,
        });

        res.status(200).json({
            success: true,
            message: 'User deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
