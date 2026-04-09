export const MOBILE_PERMISSIONS = {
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
