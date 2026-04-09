module.exports = {
    HTTP_OK: 200,
    HTTP_CREATED: 201,
    HTTP_BAD_REQUEST: 400,
    HTTP_UNAUTHORIZED: 401,
    HTTP_FORBIDDEN: 403,
    HTTP_NOT_FOUND: 404,
    HTTP_SERVER_ERROR: 500,

    ROLES: {
        SUPER_ADMIN: 'super_admin',
        ADMIN: 'admin',
        EMPLOYEE: 'employee',
    },

    USER_STATUS: {
        ACTIVE: 'active',
        INACTIVE: 'inactive',
        SUSPENDED: 'suspended',
    },

    VISIT_STATUS: {
        COMPLETED: 'completed',
        INCOMPLETE: 'incomplete',
        CANCELLED: 'cancelled',
    },

    ORDER_STATUS: {
        DRAFT: 'draft',
        SUBMITTED: 'submitted',
        CONFIRMED: 'confirmed',
        CANCELLED: 'cancelled',
    },

    PAYMENT_STATUS: {
        PENDING: 'pending',
        PAID: 'paid',
        PARTIAL: 'partial',
        FAILED: 'failed',
    },
};
