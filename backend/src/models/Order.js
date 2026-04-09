const mongoose = require('mongoose');

const generateOrderNumber = () =>
    `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

const orderSchema = new mongoose.Schema(
    {
        orderNumber: {
            type: String,
            unique: true,
            required: true,
        },
        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        shop: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Shop',
            required: true,
        },
        visit: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Visit',
        },
        products: [
            {
                product: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Product',
                    required: true,
                },
                quantity: {
                    type: Number,
                    required: true,
                },
                unitPrice: {
                    type: Number,
                    required: true,
                },
                discountPercentage: {
                    type: Number,
                    default: 0,
                    min: 0,
                    max: 100,
                },
                discountAmount: {
                    type: Number,
                    default: 0,
                    min: 0,
                },
                total: {
                    type: Number,
                    required: true,
                },
            },
        ],
        subtotal: {
            type: Number,
            required: true,
        },
        discount: {
            type: Number,
            default: 0,
        },
        tax: {
            type: Number,
            default: 0,
        },
        total: {
            type: Number,
            required: true,
        },
        paymentStatus: {
            type: String,
            enum: ['pending', 'paid', 'partial', 'failed'],
            default: 'pending',
        },
        paymentMethod: {
            type: String,
            enum: ['cash', 'upi', 'card'],
        },
        orderStatus: {
            type: String,
            enum: ['confirmed', 'cancelled'],
            default: 'confirmed',
        },
        orderDate: {
            type: Date,
            default: Date.now,
        },
        notes: String,
        discountPercentage: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },
        customFields: mongoose.Schema.Types.Mixed,
    },
    {
        timestamps: true,
    }
);

// Generate order number before validation so required validation passes
orderSchema.pre('validate', function (next) {
    if (this.isNew && !this.orderNumber) {
        this.orderNumber = generateOrderNumber();
    }
    next();
});

module.exports = mongoose.model('Order', orderSchema);
