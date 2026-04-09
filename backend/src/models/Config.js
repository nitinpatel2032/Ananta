const mongoose = require('mongoose');

const configSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            unique: true,
            required: [true, 'Please provide config key'],
            trim: true,
        },
        displayName: {
            type: String,
            required: true,
        },
        description: String,
        value: mongoose.Schema.Types.Mixed,
        type: {
            type: String,
            enum: ['boolean', 'number', 'string', 'json', 'array'],
            default: 'string',
        },
        category: {
            type: String,
            enum: ['location_tracking', 'visit_requirements', 'form_settings', 'app_behavior', 'general'],
            default: 'general',
        },
        editable: {
            type: Boolean,
            default: true,
        },
        defaultValue: mongoose.Schema.Types.Mixed,
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('Config', configSchema);
