/**
 * Backend Validation Utility
 * Validates requests against centralized schemas
 * Used by middleware or directly in controllers
 */

const { ValidationSchemas, FieldTypes } = require('../constants/validationSchemas');

class ValidationError extends Error {
    constructor(field, message, value = null) {
        super(message);
        this.name = 'ValidationError';
        this.field = field;
        this.value = value;
        this.statusCode = 400;
    }
}

/**
 * Main validation function
 * @param {Object} data - Data to validate
 * @param {Object} schema - Schema to validate against
 * @returns {Object} - { isValid: boolean, errors: [] }
 */
function validateData(data, schema) {
    const errors = [];

    if (!schema || typeof schema !== 'object') {
        return { isValid: false, errors: [{ message: 'Invalid schema' }] };
    }

    for (const [field, rules] of Object.entries(schema)) {
        if (field.includes('.')) {
            const values = getValuesByPath(data, field);

            if (values.length === 0) {
                continue;
            }

            for (const value of values) {
                const fieldError = validateField(field, value, rules);
                if (fieldError) {
                    errors.push(fieldError);
                    break;
                }
            }
            continue;
        }

        const value = data?.[field];
        const fieldError = validateField(field, value, rules);
        if (fieldError) {
            errors.push(fieldError);
        }
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Validate a single field
 * @param {string} field - Field name
 * @param {*} value - Field value
 * @param {Object} rules - Validation rules
 * @returns {Object|null} - Error object or null
 */
function validateField(field, value, rules) {
    // Check required
    if (rules.required && (value === undefined || value === null || value === '')) {
        return {
            field,
            message: `${toTitleCase(field)} is required`,
            value,
        };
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

/**
 * String validation
 */
function validateString(field, value, rules) {
    if (typeof value !== 'string') {
        return { field, message: `${toTitleCase(field)} must be a string`, value };
    }

    if (rules.min && value.length < rules.min) {
        return {
            field,
            message: `${toTitleCase(field)} must be at least ${rules.min} characters`,
            value,
        };
    }

    if (rules.max && value.length > rules.max) {
        return {
            field,
            message: `${toTitleCase(field)} must not exceed ${rules.max} characters`,
            value,
        };
    }

    if (rules.enum && !rules.enum.includes(value)) {
        return {
            field,
            message: `${toTitleCase(field)} must be one of: ${rules.enum.join(', ')}`,
            value,
        };
    }

    if (rules.pattern && !new RegExp(rules.pattern).test(value)) {
        return {
            field,
            message: `${toTitleCase(field)} has invalid format`,
            value,
        };
    }

    return null;
}

/**
 * Email validation
 */
function validateEmail(field, value, rules) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
        return { field, message: `${toTitleCase(field)} must be a valid email`, value };
    }
    return null;
}

/**
 * Password validation
 */
function validatePassword(field, value, rules) {
    if (typeof value !== 'string') {
        return { field, message: `${toTitleCase(field)} must be a string`, value };
    }

    const minLength = rules.min || 6;
    if (value.length < minLength) {
        return {
            field,
            message: `${toTitleCase(field)} must be at least ${minLength} characters`,
            value,
        };
    }

    return null;
}

/**
 * Number validation
 */
function validateNumber(field, value, rules) {
    const numValue = Number(value);
    if (isNaN(numValue)) {
        return { field, message: `${toTitleCase(field)} must be a number`, value };
    }

    if (rules.min !== undefined && numValue < rules.min) {
        return {
            field,
            message: `${toTitleCase(field)} must be at least ${rules.min}`,
            value,
        };
    }

    if (rules.max !== undefined && numValue > rules.max) {
        return {
            field,
            message: `${toTitleCase(field)} must not exceed ${rules.max}`,
            value,
        };
    }

    return null;
}

/**
 * Phone validation
 */
function validatePhone(field, value, rules) {
    const phoneRegex = /^[0-9\s\-\+\(\)]{7,}$/;
    if (!phoneRegex.test(String(value))) {
        return { field, message: `${toTitleCase(field)} must be a valid phone number`, value };
    }
    return null;
}

/**
 * URL validation
 */
function validateURL(field, value, rules) {
    try {
        new URL(value);
        return null;
    } catch {
        return { field, message: `${toTitleCase(field)} must be a valid URL`, value };
    }
}

/**
 * Array validation
 */
function validateArray(field, value, rules) {
    if (!Array.isArray(value)) {
        return { field, message: `${toTitleCase(field)} must be an array`, value };
    }

    if (rules.minLength && value.length < rules.minLength) {
        return {
            field,
            message: `${toTitleCase(field)} must have at least ${rules.minLength} item(s)`,
            value,
        };
    }

    if (rules.maxLength && value.length > rules.maxLength) {
        return {
            field,
            message: `${toTitleCase(field)} must not exceed ${rules.maxLength} item(s)`,
            value,
        };
    }

    return null;
}

/**
 * Object validation
 */
function validateObject(field, value, rules) {
    if (typeof value !== 'object' || Array.isArray(value) || value === null) {
        return { field, message: `${toTitleCase(field)} must be an object`, value };
    }
    return null;
}

/**
 * Convert field name to title case with spaces
 * Example: firstName -> First Name
 */
function toTitleCase(str) {
    return str
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (s) => s.toUpperCase())
        .trim();
}

/**
 * Extract nested validation errors (e.g., products.*.quantity)
 */
function validateNestedField(data, fieldPath, rules) {
    const parts = fieldPath.split('.');
    let current = data;

    // Navigate to nested value
    for (const part of parts) {
        if (part === '*') continue; // Skip array indicator
        current = current?.[part];
    }

    return validateField(fieldPath, current, rules);
}

function getValuesByPath(data, fieldPath) {
    const parts = fieldPath.split('.');
    let currentValues = [data];

    for (const part of parts) {
        const nextValues = [];

        for (const current of currentValues) {
            if (current === undefined || current === null) {
                continue;
            }

            if (part === '*') {
                if (Array.isArray(current)) {
                    nextValues.push(...current);
                }
                continue;
            }

            nextValues.push(current[part]);
        }

        currentValues = nextValues;

        if (currentValues.length === 0) {
            break;
        }
    }

    return currentValues;
}

module.exports = {
    ValidationError,
    validateData,
    validateField,
    validateNestedField,
    ValidationSchemas,
};
