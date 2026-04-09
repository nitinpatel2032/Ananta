const Product = require('../models/Product');
const AuditLog = require('../models/AuditLog');

// @desc Get all products
// @route GET /products
exports.getProducts = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const filter = { status: 'active' };
        if (req.query.category) filter.category = req.query.category;

        const products = await Product.find(filter)
            .select('productName productCode category sellingPrice basePrice quantity description status')
            .skip(skip)
            .limit(limit)
            .sort('productName')
            .lean();

        const total = await Product.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: products,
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

// @desc Get single product
// @route GET /products/:id
exports.getProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found',
            });
        }

        res.status(200).json({
            success: true,
            data: product,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Create product
// @route POST /products
exports.createProduct = async (req, res) => {
    try {
        const product = await Product.create({
            ...req.body,
            createdBy: req.user.id,
        });

        // Create audit log
        await AuditLog.create({
            action: 'CREATE_PRODUCT',
            performedBy: req.user.id,
            resourceType: 'Product',
            resourceId: product._id,
            resourceName: product.productName,
        });

        res.status(201).json({
            success: true,
            data: product,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Update product
// @route PUT /products/:id
exports.updateProduct = async (req, res) => {
    try {
        let product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found',
            });
        }

        product = await Product.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        });

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE_PRODUCT',
            performedBy: req.user.id,
            resourceType: 'Product',
            resourceId: product._id,
            resourceName: product.productName,
        });

        res.status(200).json({
            success: true,
            data: product,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Delete product
// @route DELETE /products/:id
exports.deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found',
            });
        }

        const productName = product.productName;
        await Product.findByIdAndDelete(req.params.id);

        // Create audit log
        await AuditLog.create({
            action: 'DELETE_PRODUCT',
            performedBy: req.user.id,
            resourceType: 'Product',
            resourceId: req.params.id,
            resourceName: productName,
        });

        res.status(200).json({
            success: true,
            message: 'Product deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get products by category
// @route GET /products/category/:category
exports.getProductsByCategory = async (req, res) => {
    try {
        const products = await Product.find({
            category: req.params.category,
            status: 'active',
        });

        res.status(200).json({
            success: true,
            data: products,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
