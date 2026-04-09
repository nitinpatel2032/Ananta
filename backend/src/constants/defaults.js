const { ALL_PERMISSIONS } = require('./permissions');

// Default configuration values
exports.defaultConfigs = [
    {
        key: 'requireSelfie',
        displayName: 'Require Selfie',
        type: 'boolean',
        value: true,
        category: 'visit_requirements',
        description: 'Require employees to upload selfie during visits',
    },
    {
        key: 'requireLocation',
        displayName: 'Require Location',
        type: 'boolean',
        value: true,
        category: 'visit_requirements',
        description: 'Require GPS location during visits',
    },
    {
        key: 'gpsInterval',
        displayName: 'GPS Tracking Interval',
        type: 'number',
        value: 120,
        category: 'location_tracking',
        description: 'GPS tracking interval in seconds',
    },
    {
        key: 'allowOfflineMode',
        displayName: 'Allow Offline Mode',
        type: 'boolean',
        value: true,
        category: 'app_behavior',
        description: 'Allow app to work offline',
    },
    {
        key: 'enableLiveTracking',
        displayName: 'Enable Live Tracking',
        type: 'boolean',
        value: true,
        category: 'location_tracking',
        description: 'Enable real-time tracking on admin dashboard',
    },
    {
        key: 'maxDistanceFromShop',
        displayName: 'Max Distance from Shop',
        type: 'number',
        value: 0.5,
        category: 'visit_requirements',
        description: 'Maximum distance in KM from shop for valid visit',
    },
];

// Default roles
exports.defaultRoles = [
    {
        name: 'super_admin',
        displayName: 'Super Admin',
        description: 'Full system control',
        permissions: ALL_PERMISSIONS,
    },
    {
        name: 'admin',
        displayName: 'Admin',
        description: 'Administrative access',
        permissions: [
            'view_config',
            'edit_config',
            'manage_users',
            'manage_products',
            'manage_forms',
            'view_analytics',
            'view_visits',
            'manage_visits',
            'create_order',
            'view_orders',
            'view_live_tracking',
        ],
    },
    {
        name: 'employee',
        displayName: 'Employee',
        description: 'Field employee access',
        permissions: ['create_order', 'view_orders'],
    },
];

module.exports = exports;
