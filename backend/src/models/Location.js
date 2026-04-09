const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema(
    {
        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        latitude: {
            type: Number,
            required: true,
        },
        longitude: {
            type: Number,
            required: true,
        },
        accuracy: Number,
        altitude: Number,
        speed: Number,
        heading: Number,
        timestamp: {
            type: Date,
            default: Date.now,
        },
        date: {
            type: Date,
            required: true,
        },
        source: {
            type: String,
            enum: ['automatic', 'manual', 'visit_checkin'],
            default: 'automatic',
        },
        activity: String,
        status: {
            type: String,
            enum: ['tracking', 'idle', 'offline'],
            default: 'tracking',
        },
    },
    {
        timestamps: true,
    }
);

// Create compound index for efficient queries
locationSchema.index({ employee: 1, date: -1 });
locationSchema.index({ date: 1 });

module.exports = mongoose.model('Location', locationSchema);
