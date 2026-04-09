const Shop = require('../models/Shop');
const AuditLog = require('../models/AuditLog');

// @desc Get all active shops
// @route GET /shops
exports.getShops = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 100;
        const skip = (page - 1) * limit;

        const filter = {};
        if (req.query.includeInactive !== 'true') {
            filter.status = 'active';
        }

        if (req.query.area) {
            filter.area = req.query.area;
        }

        const shops = await Shop.find(filter)
            .skip(skip)
            .limit(limit)
            .sort('shopName');

        const total = await Shop.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: shops,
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

// @desc Create shop
// @route POST /shops
exports.createShop = async (req, res) => {
    try {
        const payload = { ...req.body };

        if (!payload.geoLocation || !Array.isArray(payload.geoLocation.coordinates)) {
            payload.geoLocation = {
                type: 'Point',
                coordinates: [0, 0],
            };
        }

        const shop = await Shop.create(payload);

        await AuditLog.create({
            action: 'CREATE_SHOP',
            performedBy: req.user.id,
            resourceType: 'Shop',
            resourceId: shop._id,
            resourceName: shop.shopName,
        });

        res.status(201).json({
            success: true,
            data: shop,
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

// @desc Update shop
// @route PUT /shops/:id
exports.updateShop = async (req, res) => {
    try {
        let shop = await Shop.findById(req.params.id);

        if (!shop) {
            return res.status(404).json({
                success: false,
                message: 'Shop not found',
            });
        }

        const updates = { ...req.body };
        if (updates.geoLocation && !Array.isArray(updates.geoLocation.coordinates)) {
            updates.geoLocation = {
                type: 'Point',
                coordinates: [0, 0],
            };
        }

        shop = await Shop.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true,
        });

        await AuditLog.create({
            action: 'UPDATE_SHOP',
            performedBy: req.user.id,
            resourceType: 'Shop',
            resourceId: shop._id,
            resourceName: shop.shopName,
        });

        res.status(200).json({
            success: true,
            data: shop,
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

// @desc Delete shop
// @route DELETE /shops/:id
exports.deleteShop = async (req, res) => {
    try {
        const shop = await Shop.findById(req.params.id);

        if (!shop) {
            return res.status(404).json({
                success: false,
                message: 'Shop not found',
            });
        }

        await Shop.findByIdAndDelete(req.params.id);

        await AuditLog.create({
            action: 'DELETE_SHOP',
            performedBy: req.user.id,
            resourceType: 'Shop',
            resourceId: req.params.id,
            resourceName: shop.shopName,
        });

        res.status(200).json({
            success: true,
            message: 'Shop deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
