const mongoose = require('mongoose');
const { ALL_PERMISSIONS } = require('../constants/permissions');

const roleSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            unique: true,
            required: [true, 'Please provide role name'],
            trim: true,
        },
        displayName: {
            type: String,
            required: true,
        },
        description: String,
        permissions: [{
            type: String,
            enum: ALL_PERMISSIONS,
        }],
        status: {
            type: String,
            enum: ['active', 'inactive'],
            default: 'active',
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('Role', roleSchema);
