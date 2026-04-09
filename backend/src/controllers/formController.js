const Form = require('../models/Form');
const AuditLog = require('../models/AuditLog');

// @desc Get form by type
// @route GET /forms/:type
exports.getForm = async (req, res) => {
    try {
        const form = await Form.findOne({
            formName: req.params.type,
            isActive: true,
        });

        if (!form) {
            return res.status(404).json({
                success: false,
                message: `Form "${req.params.type}" not found`,
            });
        }

        res.status(200).json({
            success: true,
            data: form,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get all forms
// @route GET /forms
exports.getForms = async (req, res) => {
    try {
        const forms = await Form.find({ isActive: true });

        res.status(200).json({
            success: true,
            data: forms,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Create or update form
// @route POST /forms
exports.createForm = async (req, res) => {
    try {
        const { formName, displayName, description, fields } = req.body;

        let form = await Form.findOne({ formName });

        if (form) {
            form.fields = fields;
            form.displayName = displayName;
            form.description = description;
            form.version += 1;
            form.updatedBy = req.user.id;
            await form.save();
        } else {
            form = await Form.create({
                formName,
                displayName,
                description,
                fields,
                updatedBy: req.user.id,
            });
        }

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE_FORM',
            performedBy: req.user.id,
            resourceType: 'Form',
            resourceId: form._id,
            resourceName: form.formName,
        });

        res.status(201).json({
            success: true,
            data: form,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Update form fields
// @route PUT /forms/:id
exports.updateForm = async (req, res) => {
    try {
        let form = await Form.findById(req.params.id);

        if (!form) {
            return res.status(404).json({
                success: false,
                message: 'Form not found',
            });
        }

        const { fields, displayName, description, formName, isActive } = req.body;

        if (fields) {
            form.fields = fields;
        }

        if (displayName !== undefined) {
            form.displayName = displayName;
        }

        if (description !== undefined) {
            form.description = description;
        }

        if (formName) {
            form.formName = formName;
        }

        if (isActive !== undefined) {
            form.isActive = isActive;
        }

        form.version += 1;
        form.updatedBy = req.user.id;
        await form.save();

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE_FORM',
            performedBy: req.user.id,
            resourceType: 'Form',
            resourceId: form._id,
            resourceName: form.formName,
        });

        res.status(200).json({
            success: true,
            data: form,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Delete form (soft delete)
// @route DELETE /forms/:id
exports.deleteForm = async (req, res) => {
    try {
        const form = await Form.findById(req.params.id);

        if (!form) {
            return res.status(404).json({
                success: false,
                message: 'Form not found',
            });
        }

        form.isActive = false;
        form.version += 1;
        form.updatedBy = req.user.id;
        await form.save();

        await AuditLog.create({
            action: 'DELETE_FORM',
            performedBy: req.user.id,
            resourceType: 'Form',
            resourceId: form._id,
            resourceName: form.formName,
        });

        res.status(200).json({
            success: true,
            message: 'Form deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
