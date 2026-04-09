const Config = require('../models/Config');
const AuditLog = require('../models/AuditLog');

// @desc Get all configs
// @route GET /config
exports.getConfigs = async (req, res) => {
    try {
        const configs = await Config.find();
        res.status(200).json({
            success: true,
            data: configs,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get single config by key
// @route GET /config/:key
exports.getConfig = async (req, res) => {
    try {
        const config = await Config.findOne({ key: req.params.key });

        if (!config) {
            return res.status(404).json({
                success: false,
                message: 'Config not found',
            });
        }

        res.status(200).json({
            success: true,
            data: config,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Update config
// @route PUT /config/:key
exports.updateConfig = async (req, res) => {
    try {
        const { value } = req.body;

        let config = await Config.findOne({ key: req.params.key });

        if (!config) {
            return res.status(404).json({
                success: false,
                message: 'Config not found',
            });
        }

        const oldValue = config.value;
        config.value = value;
        config.updatedBy = req.user.id;
        config = await config.save();

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE_CONFIG',
            performedBy: req.user.id,
            resourceType: 'Config',
            resourceId: config._id,
            resourceName: config.key,
            changes: {
                before: oldValue,
                after: value,
            },
        });

        res.status(200).json({
            success: true,
            data: config,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Upsert config
// @route POST /config
exports.createConfig = async (req, res) => {
    try {
        const { key, value, type, category, displayName } = req.body;

        let config = await Config.findOne({ key });

        if (config) {
            config.value = value;
            config.updatedBy = req.user.id;
            config = await config.save();
        } else {
            config = await Config.create({
                key,
                value,
                type,
                category,
                displayName,
                updatedBy: req.user.id,
            });
        }

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE_CONFIG',
            performedBy: req.user.id,
            resourceType: 'Config',
            resourceId: config._id,
            resourceName: config.key,
        });

        res.status(201).json({
            success: true,
            data: config,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get all configs by category
// @route GET /config/category/:category
exports.getConfigsByCategory = async (req, res) => {
    try {
        const configs = await Config.find({ category: req.params.category });

        res.status(200).json({
            success: true,
            data: configs,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
