const mongoose = require('mongoose');

const shopSchema = new mongoose.Schema(
    {
        shopName: {
            type: String,
            required: [true, 'Please provide shop name'],
            trim: true,
        },
        owner: String,
        email: {
            type: String,
            lowercase: true,
        },
        phone: String,
        address: {
            street: String,
            city: String,
            state: String,
            zipCode: String,
            country: String,
        },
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
        area: String,
        visitFrequency: {
            type: String,
            enum: ['daily', 'weekly', 'biweekly', 'monthly'],
            default: 'weekly',
        },
        status: {
            type: String,
            enum: ['active', 'inactive'],
            default: 'active',
        },
        notes: String,
        assignedTo: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        }],
    },
    {
        timestamps: true,
    }
);

// Create geospatial index
shopSchema.index({ geoLocation: '2dsphere' });

module.exports = mongoose.model('Shop', shopSchema);
