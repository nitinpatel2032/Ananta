const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
    {
        productName: {
            type: String,
            required: [true, 'Please provide product name'],
            trim: true,
        },
        productCode: {
            type: String,
            unique: true,
            required: [true, 'Please provide product code'],
            trim: true,
        },
        description: String,
        category: {
            type: String,
            required: true,
        },
        basePrice: {
            type: Number,
            required: [true, 'Please provide base price'],
        },
        sellingPrice: {
            type: Number,
            required: [true, 'Please provide selling price'],
        },
        unit: {
            type: String,
            default: 'piece',
        },
        quantity: {
            type: Number,
            default: 0,
        },
        reorderLevel: {
            type: Number,
            default: 10,
        },
        image: {
            url: String,
            publicId: String,
        },
        status: {
            type: String,
            enum: ['active', 'inactive', 'discontinued'],
            default: 'active',
        },
        tax: {
            type: Number,
            default: 0,
        },
        discount: {
            type: Number,
            default: 0,
        },
        specifications: mongoose.Schema.Types.Mixed,
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('Product', productSchema);
