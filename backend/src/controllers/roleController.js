const Role = require('../models/Role');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

// @desc Get all roles
// @route GET /roles
exports.getRoles = async (req, res) => {
    try {
        const roles = await Role.find({ status: 'active' }).sort({ displayName: 1 });

        res.status(200).json({
            success: true,
            data: roles,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get available permissions
// @route GET /roles/permissions
exports.getAvailablePermissions = async (req, res) => {
    try {
        const permissionPath = Role.schema.path('permissions').caster;
        const availablePermissions = permissionPath?.enumValues || [];

        res.status(200).json({
            success: true,
            data: availablePermissions,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Create role
// @route POST /roles
exports.createRole = async (req, res) => {
    try {
        const { name, displayName, description, permissions = [] } = req.body;

        if (!name || !displayName) {
            return res.status(400).json({
                success: false,
                message: 'Please provide name and displayName',
            });
        }

        const normalizedName = name.toLowerCase().trim().replace(/\s+/g, '_');

        const existingRole = await Role.findOne({ name: normalizedName });
        if (existingRole) {
            return res.status(400).json({
                success: false,
                message: 'Role already exists',
            });
        }

        const role = await Role.create({
            name: normalizedName,
            displayName: displayName.trim(),
            description,
            permissions,
            status: 'active',
        });

        await AuditLog.create({
            action: 'CREATE_ROLE',
            performedBy: req.user.id,
            resourceType: 'Role',
            resourceId: role._id,
            resourceName: role.displayName,
        });

        res.status(201).json({
            success: true,
            data: role,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Update role
// @route PUT /roles/:id
exports.updateRole = async (req, res) => {
    try {
        const role = await Role.findById(req.params.id);

        if (!role) {
            return res.status(404).json({
                success: false,
                message: 'Role not found',
            });
        }

        const updates = {
            displayName: req.body.displayName?.trim(),
            description: req.body.description,
            permissions: req.body.permissions,
        };

        if (req.body.name) {
            const normalizedName = req.body.name.toLowerCase().trim().replace(/\s+/g, '_');
            const existingRole = await Role.findOne({ name: normalizedName, _id: { $ne: req.params.id } });
            if (existingRole) {
                return res.status(400).json({
                    success: false,
                    message: 'Role name already exists',
                });
            }

            updates.name = normalizedName;
        }

        const updatedRole = await Role.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true,
        });

        await AuditLog.create({
            action: 'UPDATE_ROLE',
            performedBy: req.user.id,
            resourceType: 'Role',
            resourceId: updatedRole._id,
            resourceName: updatedRole.displayName,
        });

        res.status(200).json({
            success: true,
            data: updatedRole,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Delete role
// @route DELETE /roles/:id
exports.deleteRole = async (req, res) => {
    try {
        const role = await Role.findById(req.params.id);

        if (!role) {
            return res.status(404).json({
                success: false,
                message: 'Role not found',
            });
        }

        const assignedUsersCount = await User.countDocuments({ role: req.params.id });
        if (assignedUsersCount > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete role assigned to users',
            });
        }

        await Role.findByIdAndDelete(req.params.id);

        await AuditLog.create({
            action: 'DELETE_ROLE',
            performedBy: req.user.id,
            resourceType: 'Role',
            resourceId: req.params.id,
            resourceName: role.displayName,
        });

        res.status(200).json({
            success: true,
            message: 'Role deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
