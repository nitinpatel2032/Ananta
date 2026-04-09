export const APP_PERMISSIONS = {
    VIEW_CONFIG: 'view_config',
    EDIT_CONFIG: 'edit_config',
    MANAGE_USERS: 'manage_users',
    MANAGE_PRODUCTS: 'manage_products',
    MANAGE_FORMS: 'manage_forms',
    VIEW_ANALYTICS: 'view_analytics',
    VIEW_VISITS: 'view_visits',
    MANAGE_VISITS: 'manage_visits',
    CREATE_ORDER: 'create_order',
    VIEW_ORDERS: 'view_orders',
    VIEW_LIVE_TRACKING: 'view_live_tracking',
    MANAGE_AUDIT_LOGS: 'manage_audit_logs',
};

export const hasAnyPermission = (userPermissions = [], requiredPermissions = []) => {
    if (!requiredPermissions || requiredPermissions.length === 0) {
        return true;
    }

    return requiredPermissions.some((permission) => userPermissions.includes(permission));
};

export const NAV_ITEMS = [
    {
        to: '/',
        icon: '📊',
        label: 'Dashboard',
        requiredPermissions: [APP_PERMISSIONS.VIEW_ANALYTICS],
    },
    {
        to: '/users',
        icon: '👥',
        label: 'Users',
        requiredPermissions: [APP_PERMISSIONS.MANAGE_USERS],
    },
    {
        to: '/roles',
        icon: '🛡️',
        label: 'Roles & Permissions',
        requiredPermissions: [APP_PERMISSIONS.MANAGE_USERS],
    },
    {
        to: '/config',
        icon: '⚙️',
        label: 'Configuration',
        requiredPermissions: [APP_PERMISSIONS.VIEW_CONFIG],
    },
    {
        to: '/products',
        icon: '📦',
        label: 'Products',
        requiredPermissions: [APP_PERMISSIONS.MANAGE_PRODUCTS],
    },
    {
        to: '/shops',
        icon: '🏪',
        label: 'Shops',
        requiredPermissions: [APP_PERMISSIONS.MANAGE_PRODUCTS],
    },
    {
        to: '/tracking',
        icon: '📍',
        label: 'Visits & Tracking',
        requiredPermissions: [APP_PERMISSIONS.VIEW_VISITS, APP_PERMISSIONS.VIEW_LIVE_TRACKING],
    },
    {
        to: '/orders',
        icon: '🛒',
        label: 'Orders & Sales',
        requiredPermissions: [APP_PERMISSIONS.VIEW_ORDERS],
    },
    {
        to: '/forms',
        icon: '📝',
        label: 'Forms',
        requiredPermissions: [APP_PERMISSIONS.MANAGE_FORMS],
    },
];

export const getDefaultRouteByPermissions = (userPermissions = []) => {
    const firstAllowedItem = NAV_ITEMS.find((item) =>
        hasAnyPermission(userPermissions, item.requiredPermissions)
    );

    return firstAllowedItem?.to || '/unauthorized';
};
