/**
 * Mobile Validation Utility
 * Client-side validation using shared schemas
 * Can be exposed to mobile front-end for validation
 */

// Field types matching backend
export const FieldTypes = {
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

/**
 * Validation schemas (mirrored from backend for client-side validation)
 */
export const ValidationSchemas = {
    login: {
        email: { type: FieldTypes.EMAIL, required: true },
        password: { type: FieldTypes.PASSWORD, required: true, min: 6 },
    },

    registerUser: {
        firstName: { type: FieldTypes.STRING, required: true, min: 2, max: 50 },
        lastName: { type: FieldTypes.STRING, required: true, min: 2, max: 50 },
        email: { type: FieldTypes.EMAIL, required: true },
        password: { type: FieldTypes.PASSWORD, required: true, min: 6 },
        phone: { type: FieldTypes.PHONE, required: false },
        role: { type: FieldTypes.STRING, required: true, enum: ['admin', 'manager', 'employee'] },
    },

    createProduct: {
        productName: { type: FieldTypes.STRING, required: true, min: 2, max: 100 },
        productCode: { type: FieldTypes.STRING, required: true, min: 2, max: 50 },
        category: { type: FieldTypes.STRING, required: true },
        basePrice: { type: FieldTypes.NUMBER, required: true, min: 0 },
        sellingPrice: { type: FieldTypes.NUMBER, required: true, min: 0 },
        quantity: { type: FieldTypes.NUMBER, required: true, min: 0 },
        description: { type: FieldTypes.STRING, required: false, max: 500 },
    },

    createOrder: {
        shop: { type: FieldTypes.STRING, required: true },
        products: { type: FieldTypes.ARRAY, required: true, minLength: 1 },
        paymentStatus: { type: FieldTypes.STRING, required: false, enum: ['pending', 'paid', 'partial', 'failed'] },
        paymentMethod: { type: FieldTypes.STRING, required: false, enum: ['cash', 'upi', 'card'] },
        discountPercentage: { type: FieldTypes.NUMBER, required: false, min: 0, max: 100 },
        notes: { type: FieldTypes.STRING, required: false, max: 500 },
    },

    createVisit: {
        shop: { type: FieldTypes.STRING, required: true },
        geoLocation: { type: FieldTypes.OBJECT, required: true },
        selfie: { type: FieldTypes.URL, required: false },
        notes: { type: FieldTypes.STRING, required: false, max: 500 },
    },
};

/**
 * Main validation function (client-side)
 * @param {Object} data - Data to validate
 * @param {Object} schema - Schema to validate against
 * @returns {Object} - { isValid: boolean, errors: {} }
 */
export function validateData(data, schema) {
    const errors = {};

    if (!schema || typeof schema !== 'object') {
        return { isValid: false, errors: { _form: 'Invalid schema' } };
    }

    for (const [field, rules] of Object.entries(schema)) {
        const value = data?.[field];
        const fieldError = validateField(field, value, rules);
        if (fieldError) {
            errors[field] = fieldError;
        }
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
    };
}

/**
 * Validate a single field
 */
export function validateField(field, value, rules) {
    // Check required
    if (rules.required && (value === undefined || value === null || value === '')) {
        return `${titleCase(field)} is required`;
    }

    // If not required and empty, skip other validations
    if (!rules.required && (value === undefined || value === null || value === '')) {
        return null;
    }

    switch (rules.type) {
        case FieldTypes.STRING:
            return validateString(field, value, rules);
        case FieldTypes.EMAIL:
            return validateEmail(field, value, rules);
        case FieldTypes.PASSWORD:
            return validatePassword(field, value, rules);
        case FieldTypes.NUMBER:
            return validateNumber(field, value, rules);
        case FieldTypes.PHONE:
            return validatePhone(field, value, rules);
        case FieldTypes.URL:
            return validateURL(field, value, rules);
        case FieldTypes.ARRAY:
            return validateArray(field, value, rules);
        case FieldTypes.OBJECT:
            return validateObject(field, value, rules);
        default:
            return null;
    }
}

function validateString(field, value, rules) {
    if (typeof value !== 'string') {
        return `${titleCase(field)} must be text`;
    }

    if (rules.min && value.length < rules.min) {
        return `${titleCase(field)} must be at least ${rules.min} characters`;
    }

    if (rules.max && value.length > rules.max) {
        return `${titleCase(field)} must not exceed ${rules.max} characters`;
    }

    if (rules.enum && !rules.enum.includes(value)) {
        return `${titleCase(field)} must be one of: ${rules.enum.join(', ')}`;
    }

    return null;
}

function validateEmail(field, value, rules) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
        return 'Enter a valid email address';
    }
    return null;
}

function validatePassword(field, value, rules) {
    if (typeof value !== 'string') {
        return `${titleCase(field)} must be text`;
    }

    const minLength = rules.min || 6;
    if (value.length < minLength) {
        return `${titleCase(field)} must be at least ${minLength} characters`;
    }

    return null;
}

function validateNumber(field, value, rules) {
    const numValue = Number(value);
    if (isNaN(numValue)) {
        return `${titleCase(field)} must be a number`;
    }

    if (rules.min !== undefined && numValue < rules.min) {
        return `${titleCase(field)} must be at least ${rules.min}`;
    }

    if (rules.max !== undefined && numValue > rules.max) {
        return `${titleCase(field)} must not exceed ${rules.max}`;
    }

    return null;
}

function validatePhone(field, value, rules) {
    const phoneRegex = /^[0-9\s\-\+\(\)]{7,}$/;
    if (!phoneRegex.test(String(value))) {
        return 'Enter a valid phone number';
    }
    return null;
}

function validateURL(field, value, rules) {
    try {
        new URL(value);
        return null;
    } catch {
        return `${titleCase(field)} must be a valid URL`;
    }
}

function validateArray(field, value, rules) {
    if (!Array.isArray(value)) {
        return `${titleCase(field)} must be a list`;
    }

    if (rules.minLength && value.length < rules.minLength) {
        return `${titleCase(field)} must have at least ${rules.minLength} item(s)`;
    }

    if (rules.maxLength && value.length > rules.maxLength) {
        return `${titleCase(field)} must not exceed ${rules.maxLength} item(s)`;
    }

    return null;
}

function validateObject(field, value, rules) {
    if (typeof value !== 'object' || Array.isArray(value) || value === null) {
        return `${titleCase(field)} must be an object`;
    }
    return null;
}

/**
 * Convert field name to title case
 */
function titleCase(str) {
    return str
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (s) => s.toUpperCase())
        .trim();
}

/**
 * Extract error message from API response
 */
export function extractErrorMessage(error) {
    // Check for validation errors array
    if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        const fieldErrors = error.response.data.errors;
        if (fieldErrors.length > 0) {
            return fieldErrors.map((e) => e.message).join('; ');
        }
    }

    // Check for generic message
    if (error.response?.data?.message) {
        return error.response.data.message;
    }

    // Network error
    if (!error.response) {
        return 'Network error. Please check your connection.';
    }

    return 'An error occurred. Please try again.';
}

/**
 * Check if field has error
 */
export function hasError(errors, field) {
    return !!(errors && errors[field]);
}

/**
 * Get error message for field
 */
export function getErrorMessage(errors, field) {
    return errors?.[field] || '';
}

/**
 * Clear error for field
 */
export function clearFieldError(errors, field) {
    const newErrors = { ...errors };
    delete newErrors[field];
    return newErrors;
}

/**
 * Validate form and return formatted errors
 * Usage in React component:
 * const { isValid, errors } = validateForm(formData, ValidationSchemas.login)
 */
export function validateForm(data, schema) {
    return validateData(data, schema);
}

export default {
    FieldTypes,
    ValidationSchemas,
    validateData,
    validateField,
    extractErrorMessage,
    hasError,
    getErrorMessage,
    clearFieldError,
    validateForm,
};
