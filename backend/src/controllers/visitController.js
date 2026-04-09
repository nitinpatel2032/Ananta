const Visit = require('../models/Visit');
const Location = require('../models/Location');
const AuditLog = require('../models/AuditLog');

// @desc Create visit
// @route POST /visits
exports.createVisit = async (req, res) => {
    try {
        const { shop, geoLocation, selfie, notes, products, customFields } =
            req.body;
        const now = new Date();

        if (!shop) {
            return res.status(400).json({
                success: false,
                message: 'Shop is required',
            });
        }

        if (!geoLocation || !Array.isArray(geoLocation.coordinates) || geoLocation.coordinates.length !== 2) {
            return res.status(400).json({
                success: false,
                message: 'Valid geoLocation coordinates are required',
            });
        }

        const visit = await Visit.create({
            employee: req.user.id,
            shop,
            geoLocation,
            selfie,
            notes,
            products,
            customFields,
            checkInTime: now,
            checkOutTime: now,
            visitStatus: 'completed',
        });

        await visit.populate([
            { path: 'employee', select: 'firstName lastName email phone role' },
            { path: 'shop', select: 'shopName owner area phone' },
            { path: 'products.product', select: 'productName sellingPrice quantity category' },
        ]);

        // Create audit log
        await AuditLog.create({
            action: 'CREATE_VISIT',
            performedBy: req.user.id,
            resourceType: 'Visit',
            resourceId: visit._id,
        });

        // Emit socket event for real-time notification
        const socketBroadcaster = req.app.locals.socketBroadcaster;
        if (socketBroadcaster) {
            socketBroadcaster.notifyVisitCompleted(visit._id, visit);
        }

        res.status(201).json({
            success: true,
            data: visit,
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

// @desc Get visits
// @route GET /visits
exports.getVisits = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const filter = {};
        if (req.query.employee) filter.employee = req.query.employee;
        if (req.query.shop) filter.shop = req.query.shop;
        if (req.query.status) filter.visitStatus = req.query.status;

        const visits = await Visit.find(filter)
            .populate('employee', 'firstName lastName email phone')
            .populate('shop', 'shopName owner area')
            .populate('products.product', 'productName sellingPrice quantity')
            .skip(skip)
            .limit(limit)
            .sort('-createdAt')
            .lean();

        const total = await Visit.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: visits,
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

// @desc Get single visit
// @route GET /visits/:id
exports.getVisit = async (req, res) => {
    try {
        const visit = await Visit.findById(req.params.id)
            .populate('employee', 'firstName lastName email phone role')
            .populate('shop', 'shopName owner area phone')
            .populate('products.product', 'productName sellingPrice quantity category');

        if (!visit) {
            return res.status(404).json({
                success: false,
                message: 'Visit not found',
            });
        }

        res.status(200).json({
            success: true,
            data: visit,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Update visit
// @route PUT /visits/:id
exports.updateVisit = async (req, res) => {
    try {
        let visit = await Visit.findById(req.params.id);

        if (!visit) {
            return res.status(404).json({
                success: false,
                message: 'Visit not found',
            });
        }

        const updates = req.body;
        visit = await Visit.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true,
        })
            .populate('employee')
            .populate('shop')
            .populate('products.product');

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE_VISIT',
            performedBy: req.user.id,
            resourceType: 'Visit',
            resourceId: visit._id,
        });

        res.status(200).json({
            success: true,
            data: visit,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Complete visit
// @route POST /visits/:id/complete
exports.completeVisit = async (req, res) => {
    try {
        let visit = await Visit.findById(req.params.id);

        if (!visit) {
            return res.status(404).json({
                success: false,
                message: 'Visit not found',
            });
        }

        visit.checkOutTime = new Date();
        visit.visitStatus = 'completed';
        await visit.save();

        // Populate for full data
        await visit.populate([
            { path: 'employee', select: 'firstName lastName email' },
            { path: 'shop', select: 'shopName owner' },
        ]);

        // Emit socket event for real-time notification
        const socketBroadcaster = req.app.locals.socketBroadcaster;
        if (socketBroadcaster) {
            socketBroadcaster.notifyVisitCompleted(visit._id, visit);
        }

        res.status(200).json({
            success: true,
            data: visit,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get visit history
// @route GET /visits/employee/:employeeId
exports.getEmployeeVisits = async (req, res) => {
    try {
        const visits = await Visit.find({ employee: req.params.employeeId })
            .populate('shop')
            .populate('products.product')
            .sort('-createdAt');

        res.status(200).json({
            success: true,
            data: visits,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
