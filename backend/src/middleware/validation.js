/**
 * Validation Middleware
 * Validates request body against provided schema
 * Usage: router.post('/endpoint', validateRequest('createOrder'), controller.method)
 */

const { validateData, ValidationSchemas } = require('../utils/validation');

/**
 * Create validation middleware for a specific schema
 * @param {string} schemaName - Name of schema from ValidationSchemas
 * @returns {Function} - Express middleware
 */
function validateRequest(schemaName) {
    return (req, res, next) => {
        const schema = ValidationSchemas[schemaName];

        if (!schema) {
            return res.status(500).json({
                success: false,
                message: `Validation schema "${schemaName}" not found`,
            });
        }

        const { isValid, errors } = validateData(req.body, schema);

        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.map((err) => ({
                    field: err.field,
                    message: err.message,
                })),
            });
        }

        next();
    };
}

/**
 * Create validation middleware for multiple schemas (AND condition)
 * Validates against all schemas provided
 * @param  {...string} schemaNames - Names of schemas to validate
 * @returns {Function} - Express middleware
 */
function validateRequestMultiple(...schemaNames) {
    return (req, res, next) => {
        const allErrors = [];

        for (const schemaName of schemaNames) {
            const schema = ValidationSchemas[schemaName];

            if (!schema) {
                return res.status(500).json({
                    success: false,
                    message: `Validation schema "${schemaName}" not found`,
                });
            }

            const { isValid, errors } = validateData(req.body, schema);
            if (!isValid) {
                allErrors.push(...errors);
            }
        }

        if (allErrors.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: allErrors.map((err) => ({
                    field: err.field,
                    message: err.message,
                })),
            });
        }

        next();
    };
}

/**
 * Validate specific fields only
 * Usage: validateFields('email', 'password')
 */
function validateRequestPartial(...fieldNames) {
    return (req, res, next) => {
        const errors = [];

        for (const fieldName of fieldNames) {
            if (!req.body[fieldName]) {
                errors.push({
                    field: fieldName,
                    message: `${fieldName} is required`,
                });
            }
        }

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors,
            });
        }

        next();
    };
}

/**
 * Custom validation middleware builder
 * Usage: validateCustom((req) => {
 *   if (req.body.age < 18) throw new Error('Must be 18+');
 * })
 */
function validateCustom(validationFn) {
    return (req, res, next) => {
        try {
            validationFn(req);
            next();
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: [{ message: error.message }],
            });
        }
    };
}

module.exports = {
    validateRequest,
    validateRequestMultiple,
    validateRequestPartial,
    validateCustom,
};
