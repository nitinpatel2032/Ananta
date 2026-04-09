const Order = require('../models/Order');
const Product = require('../models/Product');
const AuditLog = require('../models/AuditLog');

// @desc Create order
// @route POST /orders
exports.createOrder = async (req, res) => {
    try {
        const { shop, products, notes, customFields, paymentStatus, paymentMethod, discountPercentage } = req.body;

        if (!shop) {
            return res.status(400).json({
                success: false,
                message: 'Shop is required',
            });
        }

        if (!Array.isArray(products) || products.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'At least one product is required',
            });
        }

        for (const productItem of products) {
            if (!productItem?.product) {
                return res.status(400).json({
                    success: false,
                    message: 'Each product row must include product id',
                });
            }

            if (!Number(productItem?.quantity) || Number(productItem.quantity) <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Each product row must include quantity > 0',
                });
            }

            if (productItem?.unitPrice === undefined || Number.isNaN(Number(productItem.unitPrice))) {
                return res.status(400).json({
                    success: false,
                    message: 'Each product row must include valid unitPrice',
                });
            }

            if (
                productItem?.discountPercentage !== undefined
                && (Number.isNaN(Number(productItem.discountPercentage))
                    || Number(productItem.discountPercentage) < 0
                    || Number(productItem.discountPercentage) > 100)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Each product row discountPercentage must be between 0 and 100',
                });
            }
        }

        const normalizedPaymentStatus = paymentStatus || 'pending';
        const normalizedDiscountPercentage = Math.min(
            100,
            Math.max(0, Number(discountPercentage || 0))
        );

        if (normalizedPaymentStatus === 'paid' && !paymentMethod) {
            return res.status(400).json({
                success: false,
                message: 'Payment method is required when payment is marked done',
            });
        }

        let subtotal = 0;
        let lineDiscountTotal = 0;
        const processedProducts = products.map((item) => {
            const quantity = Number(item.quantity);
            const unitPrice = Number(item.unitPrice);
            const lineAmount = quantity * unitPrice;
            const lineDiscountPercentage = Math.min(100, Math.max(0, Number(item.discountPercentage || 0)));
            const discountAmount = Number(((lineAmount * lineDiscountPercentage) / 100).toFixed(2));
            const total = Number((lineAmount - discountAmount).toFixed(2));

            subtotal += lineAmount;
            lineDiscountTotal += discountAmount;

            return {
                ...item,
                quantity,
                unitPrice,
                discountPercentage: lineDiscountPercentage,
                discountAmount,
                total,
            };
        });

        const tax = 0;
        const orderLevelDiscount = Number(((subtotal * normalizedDiscountPercentage) / 100).toFixed(2));
        const discount = Number((lineDiscountTotal + orderLevelDiscount).toFixed(2));
        const total = subtotal + tax - discount;

        const order = await Order.create({
            employee: req.user.id,
            shop,
            products: processedProducts,
            subtotal,
            tax,
            discount,
            discountPercentage: normalizedDiscountPercentage,
            total,
            orderStatus: 'confirmed',
            paymentStatus: normalizedPaymentStatus,
            paymentMethod: normalizedPaymentStatus === 'paid' ? paymentMethod : undefined,
            notes,
            customFields,
        });

        await order.populate([
            { path: 'employee', select: 'firstName lastName email phone role' },
            { path: 'shop', select: 'shopName owner area phone' },
            { path: 'products.product', select: 'productName sellingPrice quantity category' },
        ]);

        // Create audit log
        await AuditLog.create({
            action: 'CREATE_ORDER',
            performedBy: req.user.id,
            resourceType: 'Order',
            resourceId: order._id,
            resourceName: order.orderNumber,
        });

        // Emit socket event for real-time notification
        const socketBroadcaster = req.app.locals.socketBroadcaster;
        if (socketBroadcaster) {
            socketBroadcaster.alertNewOrder(order._id, order, req.user.id);
        }

        res.status(201).json({
            success: true,
            data: order,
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

// @desc Get orders
// @route GET /orders
exports.getOrders = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const filter = {};
        if (req.query.employee) filter.employee = req.query.employee;
        if (req.query.shop) filter.shop = req.query.shop;
        if (req.query.status) filter.orderStatus = req.query.status;

        const orders = await Order.find(filter)
            .populate('employee', 'firstName lastName email phone')
            .populate('shop', 'shopName owner area')
            .populate('products.product', 'productName sellingPrice quantity')
            .skip(skip)
            .limit(limit)
            .sort('-createdAt')
            .lean();

        const total = await Order.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: orders,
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

// @desc Get single order
// @route GET /orders/:id
exports.getOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('employee', 'firstName lastName email phone role')
            .populate('shop', 'shopName owner area phone')
            .populate('products.product', 'productName sellingPrice quantity category');

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found',
            });
        }

        res.status(200).json({
            success: true,
            data: order,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Update order
// @route PUT /orders/:id
exports.updateOrder = async (req, res) => {
    try {
        let order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found',
            });
        }

        const updates = { ...req.body };

        const hasProductUpdates = Array.isArray(updates.products);

        const sourceProducts = hasProductUpdates
            ? updates.products
            : (order.products || []).map((item) => ({
                product: item.product?._id || item.product,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
            }));

        if (sourceProducts.length > 0) {
            for (const productItem of sourceProducts) {
                if (!productItem?.product) {
                    return res.status(400).json({
                        success: false,
                        message: 'Each product row must include product id',
                    });
                }

                if (!Number(productItem?.quantity) || Number(productItem.quantity) <= 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'Each product row must include quantity > 0',
                    });
                }

                if (productItem?.unitPrice === undefined || Number.isNaN(Number(productItem.unitPrice))) {
                    return res.status(400).json({
                        success: false,
                        message: 'Each product row must include valid unitPrice',
                    });
                }

                if (
                    productItem?.discountPercentage !== undefined
                    && (Number.isNaN(Number(productItem.discountPercentage))
                        || Number(productItem.discountPercentage) < 0
                        || Number(productItem.discountPercentage) > 100)
                ) {
                    return res.status(400).json({
                        success: false,
                        message: 'Each product row discountPercentage must be between 0 and 100',
                    });
                }
            }

            let subtotal = 0;
            let lineDiscountTotal = 0;
            const processedProducts = sourceProducts.map((item) => {
                const quantity = Number(item.quantity);
                const unitPrice = Number(item.unitPrice);
                const lineAmount = quantity * unitPrice;
                const lineDiscountPercentage = Math.min(100, Math.max(0, Number(item.discountPercentage || 0)));
                const discountAmount = Number(((lineAmount * lineDiscountPercentage) / 100).toFixed(2));
                const total = Number((lineAmount - discountAmount).toFixed(2));

                subtotal += lineAmount;
                lineDiscountTotal += discountAmount;

                return {
                    ...item,
                    quantity,
                    unitPrice,
                    discountPercentage: lineDiscountPercentage,
                    discountAmount,
                    total,
                };
            });

            if (hasProductUpdates) {
                updates.products = processedProducts;
            }

            const discountPercentage = Math.min(
                100,
                Math.max(
                    0,
                    Number(
                        updates.discountPercentage !== undefined
                            ? updates.discountPercentage
                            : (order.discountPercentage || 0)
                    )
                )
            );

            const tax = Number(
                updates.tax !== undefined
                    ? updates.tax
                    : (order.tax || 0)
            ) || 0;

            const orderLevelDiscount = Number(((subtotal * discountPercentage) / 100).toFixed(2));
            const discount = Number((lineDiscountTotal + orderLevelDiscount).toFixed(2));
            const total = Number((subtotal + tax - discount).toFixed(2));

            updates.subtotal = subtotal;
            updates.tax = tax;
            updates.discountPercentage = discountPercentage;
            updates.discount = discount;
            updates.total = total;
        }

        const effectivePaymentStatus = updates.paymentStatus || order.paymentStatus;
        const effectivePaymentMethod = updates.paymentMethod || order.paymentMethod;

        if (effectivePaymentStatus === 'paid' && !effectivePaymentMethod) {
            return res.status(400).json({
                success: false,
                message: 'Payment method is required when payment is marked done',
            });
        }

        if (updates.paymentStatus && updates.paymentStatus !== 'paid') {
            updates.paymentMethod = undefined;
        }

        order = await Order.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true,
        })
            .populate('employee')
            .populate('shop')
            .populate('products.product');

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE_ORDER',
            performedBy: req.user.id,
            resourceType: 'Order',
            resourceId: order._id,
            resourceName: order.orderNumber,
        });

        // Emit socket event if status changed
        const socketBroadcaster = req.app.locals.socketBroadcaster;
        if (socketBroadcaster && updates.orderStatus) {
            socketBroadcaster.notifyOrderStatusChange(order._id, updates.orderStatus, {
                orderNumber: order.orderNumber,
                shopName: order.shop?.shopName,
                amount: order.total,
            });
        }

        res.status(200).json({
            success: true,
            data: order,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Delete order
// @route DELETE /orders/:id
exports.deleteOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found',
            });
        }

        const orderNumber = order.orderNumber;
        await Order.findByIdAndDelete(req.params.id);

        // Create audit log
        await AuditLog.create({
            action: 'DELETE_ORDER',
            performedBy: req.user.id,
            resourceType: 'Order',
            resourceId: req.params.id,
            resourceName: orderNumber,
        });

        res.status(200).json({
            success: true,
            message: 'Order deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get reports
// @route GET /reports/sales
exports.getSalesReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const filter = { orderStatus: 'confirmed' };
        if (startDate || endDate) {
            filter.orderDate = {};
            if (startDate) filter.orderDate.$gte = new Date(startDate);
            if (endDate) filter.orderDate.$lte = new Date(endDate);
        }

        const orders = await Order.find(filter)
            .populate('employee')
            .populate('shop');

        const totalSales = orders.reduce((sum, order) => sum + order.total, 0);
        const totalOrders = orders.length;

        res.status(200).json({
            success: true,
            data: {
                totalSales,
                totalOrders,
                averageOrder: totalSales / totalOrders || 0,
                orders,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
