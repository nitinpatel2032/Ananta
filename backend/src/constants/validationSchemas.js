/**
 * Centralized Validation Schemas
 * Used by both backend and mobile for consistent validation
 * 
 * Supports: String, Email, Password, Number, URL, Phone, Custom patterns
 */

const FieldTypes = {
    STRING: 'string',
    EMAIL: 'email',
    PASSWORD: 'password',
    NUMBER: 'number',
    PHONE: 'phone',
    URL: 'url',
    DATE: 'date',
    ARRAY: 'array',
    OBJECT: 'object',
};

const ValidationRules = {
    // String rules
    stringRequired: { type: FieldTypes.STRING, required: true },
    stringOptional: { type: FieldTypes.STRING, required: false },
    stringMin: (min) => ({ type: FieldTypes.STRING, min }),
    stringMax: (max) => ({ type: FieldTypes.STRING, max }),
    stringMinMax: (min, max) => ({ type: FieldTypes.STRING, min, max }),

    // Email rules
    emailRequired: { type: FieldTypes.EMAIL, required: true },
    emailOptional: { type: FieldTypes.EMAIL, required: false },

    // Password rules
    passwordRequired: { type: FieldTypes.PASSWORD, required: true, min: 6 },

    // Number rules
    numberRequired: { type: FieldTypes.NUMBER, required: true },
    numberOptional: { type: FieldTypes.NUMBER, required: false },
    numberMin: (min) => ({ type: FieldTypes.NUMBER, min }),
    numberMax: (max) => ({ type: FieldTypes.NUMBER, max }),
    numberMinMax: (min, max) => ({ type: FieldTypes.NUMBER, min, max }),

    // Phone rules
    phoneRequired: { type: FieldTypes.PHONE, required: true },
    phoneOptional: { type: FieldTypes.PHONE, required: false },

    // Array rules
    arrayRequired: { type: FieldTypes.ARRAY, required: true, minLength: 1 },
    arrayOptional: { type: FieldTypes.ARRAY, required: false },
    arrayMinLength: (min) => ({ type: FieldTypes.ARRAY, minLength: min }),

    // Enum rules
    enum: (values) => ({ type: FieldTypes.STRING, enum: values }),
};

/**
 * Validation Schemas for different entities
 */
const ValidationSchemas = {
    // Authentication
    login: {
        email: { type: FieldTypes.EMAIL, required: true },
        password: { type: FieldTypes.PASSWORD, required: true, min: 6 },
    },

    // User Management
    registerUser: {
        firstName: { type: FieldTypes.STRING, required: true, min: 2, max: 50 },
        lastName: { type: FieldTypes.STRING, required: true, min: 2, max: 50 },
        email: { type: FieldTypes.EMAIL, required: true },
        password: { type: FieldTypes.PASSWORD, required: true, min: 6 },
        phone: { type: FieldTypes.PHONE, required: false },
        role: { type: FieldTypes.STRING, required: true, enum: ['admin', 'manager', 'employee'] },
    },

    updateUser: {
        firstName: { type: FieldTypes.STRING, required: false, min: 2, max: 50 },
        lastName: { type: FieldTypes.STRING, required: false, min: 2, max: 50 },
        phone: { type: FieldTypes.PHONE, required: false },
        email: { type: FieldTypes.EMAIL, required: false },
    },

    // Products
    createProduct: {
        productName: { type: FieldTypes.STRING, required: true, min: 2, max: 100 },
        productCode: { type: FieldTypes.STRING, required: true, min: 2, max: 50 },
        category: { type: FieldTypes.STRING, required: true },
        basePrice: { type: FieldTypes.NUMBER, required: true, min: 0 },
        sellingPrice: { type: FieldTypes.NUMBER, required: true, min: 0 },
        quantity: { type: FieldTypes.NUMBER, required: true, min: 0 },
        description: { type: FieldTypes.STRING, required: false, max: 500 },
        status: { type: FieldTypes.STRING, required: false, enum: ['active', 'inactive'] },
    },

    updateProduct: {
        productName: { type: FieldTypes.STRING, required: false, min: 2, max: 100 },
        category: { type: FieldTypes.STRING, required: false },
        basePrice: { type: FieldTypes.NUMBER, required: false, min: 0 },
        sellingPrice: { type: FieldTypes.NUMBER, required: false, min: 0 },
        quantity: { type: FieldTypes.NUMBER, required: false, min: 0 },
        description: { type: FieldTypes.STRING, required: false, max: 500 },
        status: { type: FieldTypes.STRING, required: false, enum: ['active', 'inactive'] },
    },

    // Shops
    createShop: {
        shopName: { type: FieldTypes.STRING, required: true, min: 2, max: 100 },
        owner: { type: FieldTypes.STRING, required: true },
        area: { type: FieldTypes.STRING, required: true },
        phone: { type: FieldTypes.PHONE, required: false },
        address: { type: FieldTypes.STRING, required: false, max: 500 },
    },

    updateShop: {
        shopName: { type: FieldTypes.STRING, required: false, min: 2, max: 100 },
        owner: { type: FieldTypes.STRING, required: false },
        area: { type: FieldTypes.STRING, required: false },
        phone: { type: FieldTypes.PHONE, required: false },
        address: { type: FieldTypes.STRING, required: false, max: 500 },
    },

    // Orders
    createOrder: {
        shop: { type: FieldTypes.STRING, required: true }, // ObjectId as string
        products: { type: FieldTypes.ARRAY, required: true, minLength: 1 },
        'products.*.product': { type: FieldTypes.STRING, required: true }, // ObjectId as string
        'products.*.quantity': { type: FieldTypes.NUMBER, required: true, min: 1 },
        'products.*.unitPrice': { type: FieldTypes.NUMBER, required: true, min: 0 },
        'products.*.discountPercentage': { type: FieldTypes.NUMBER, required: false, min: 0, max: 100 },
        paymentStatus: { type: FieldTypes.STRING, required: false, enum: ['pending', 'paid', 'partial', 'failed'] },
        paymentMethod: { type: FieldTypes.STRING, required: false, enum: ['cash', 'upi', 'card'] },
        discountPercentage: { type: FieldTypes.NUMBER, required: false, min: 0, max: 100 },
        notes: { type: FieldTypes.STRING, required: false, max: 500 },
        taxAmount: { type: FieldTypes.NUMBER, required: false, min: 0 },
        discount: { type: FieldTypes.NUMBER, required: false, min: 0 },
    },

    updateOrder: {
        products: { type: FieldTypes.ARRAY, required: false, minLength: 1 },
        'products.*.product': { type: FieldTypes.STRING, required: false },
        'products.*.quantity': { type: FieldTypes.NUMBER, required: false, min: 1 },
        'products.*.unitPrice': { type: FieldTypes.NUMBER, required: false, min: 0 },
        'products.*.discountPercentage': { type: FieldTypes.NUMBER, required: false, min: 0, max: 100 },
        orderStatus: { type: FieldTypes.STRING, required: false, enum: ['confirmed', 'cancelled'] },
        paymentStatus: { type: FieldTypes.STRING, required: false, enum: ['pending', 'paid', 'partial', 'failed'] },
        paymentMethod: { type: FieldTypes.STRING, required: false, enum: ['cash', 'upi', 'card'] },
        discountPercentage: { type: FieldTypes.NUMBER, required: false, min: 0, max: 100 },
        notes: { type: FieldTypes.STRING, required: false, max: 500 },
    },

    // Visits
    createVisit: {
        shop: { type: FieldTypes.STRING, required: true }, // ObjectId as string
        geoLocation: { type: FieldTypes.OBJECT, required: true },
        'geoLocation.coordinates': { type: FieldTypes.ARRAY, required: true, minLength: 2 },
        selfie: { type: FieldTypes.URL, required: false },
        notes: { type: FieldTypes.STRING, required: false, max: 500 },
        products: { type: FieldTypes.ARRAY, required: false },
    },

    updateVisit: {
        visitStatus: { type: FieldTypes.STRING, required: false, enum: ['in-progress', 'completed', 'cancelled'] },
        notes: { type: FieldTypes.STRING, required: false, max: 500 },
    },

    // Location
    updateLocation: {
        latitude: { type: FieldTypes.NUMBER, required: true, min: -90, max: 90 },
        longitude: { type: FieldTypes.NUMBER, required: true, min: -180, max: 180 },
        accuracy: { type: FieldTypes.NUMBER, required: false, min: 0 },
        altitude: { type: FieldTypes.NUMBER, required: false },
        speed: { type: FieldTypes.NUMBER, required: false, min: 0 },
        heading: { type: FieldTypes.NUMBER, required: false, min: 0, max: 360 },
    },

    // Forms
    createForm: {
        name: { type: FieldTypes.STRING, required: true, min: 2, max: 100 },
        description: { type: FieldTypes.STRING, required: false, max: 500 },
        fields: { type: FieldTypes.ARRAY, required: true, minLength: 1 },
        'fields.*.name': { type: FieldTypes.STRING, required: true },
        'fields.*.displayName': { type: FieldTypes.STRING, required: false },
        'fields.*.type': { type: FieldTypes.STRING, required: true },
        'fields.*.required': { type: FieldTypes.STRING, required: false },
    },
};

module.exports = {
    FieldTypes,
    ValidationRules,
    ValidationSchemas,
};
