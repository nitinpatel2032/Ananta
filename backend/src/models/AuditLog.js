const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
    {
        action: {
            type: String,
            required: [true, 'Please provide action'],
            enum: [
                'LOGIN',
                'LOGOUT',
                'CREATE_USER',
                'UPDATE_USER',
                'DELETE_USER',
                'CREATE_ROLE',
                'UPDATE_ROLE',
                'DELETE_ROLE',
                'UPDATE_CONFIG',
                'CREATE_PRODUCT',
                'UPDATE_PRODUCT',
                'DELETE_PRODUCT',
                'CREATE_VISIT',
                'UPDATE_VISIT',
                'CREATE_ORDER',
                'UPDATE_ORDER',
                'DELETE_ORDER',
                'UPDATE_FORM',
                'DELETE_FORM',
                'CREATE_SHOP',
                'UPDATE_SHOP',
                'DELETE_SHOP',
            ],
        },
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        resourceType: {
            type: String,
            enum: ['User', 'Role', 'Config', 'Product', 'Visit', 'Order', 'Form', 'Shop'],
        },
        resourceId: mongoose.Schema.Types.ObjectId,
        resourceName: String,
        changes: {
            before: mongoose.Schema.Types.Mixed,
            after: mongoose.Schema.Types.Mixed,
        },
        description: String,
        ipAddress: String,
        userAgent: String,
        status: {
            type: String,
            enum: ['success', 'failure', 'pending'],
            default: 'success',
        },
        metadata: mongoose.Schema.Types.Mixed,
        timestamp: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

// Create index for efficient querying
auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ performedBy: 1, timestamp: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
