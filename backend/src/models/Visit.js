const mongoose = require('mongoose');

const visitSchema = new mongoose.Schema(
    {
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
        visitDate: {
            type: Date,
            required: true,
            default: Date.now,
        },
        checkInTime: {
            type: Date,
            required: true,
        },
        checkOutTime: Date,
        geoLocation: {
            type: {
                type: String,
                enum: ['Point'],
                default: 'Point',
            },
            coordinates: {
                type: [Number], // [longitude, latitude]
                required: true,
            },
        },
        selfie: {
            url: String,
            publicId: String,
            uploadedAt: Date,
        },
        notes: String,
        products: [
            {
                product: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Product',
                },
                quantity: Number,
                unitPrice: Number,
            },
        ],
        totalOrderAmount: {
            type: Number,
            default: 0,
        },
        visitStatus: {
            type: String,
            enum: ['completed', 'incomplete', 'cancelled'],
            default: 'completed',
        },
        customFields: mongoose.Schema.Types.Mixed,
        isVerified: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

// Create geospatial index
visitSchema.index({ geoLocation: '2dsphere' });

module.exports = mongoose.model('Visit', visitSchema);
