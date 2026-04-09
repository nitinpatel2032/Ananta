import { create } from 'zustand';
import { validateForm, hasError, clearFieldError } from '../utils/validation';

/**
 * Form state management store
 * Handles form data, errors, and validation
 */
export const useFormStore = create((set, get) => ({
    // Generic form state
    forms: {}, // { formId: { data: {}, errors: {}, isSubmitting: false, submitCount: 0 } }

    /**
     * Initialize form state
     */
    initializeForm: (formId, initialData = {}) => {
        set((state) => ({
            forms: {
                ...state.forms,
                [formId]: {
                    data: initialData,
                    errors: {},
                    isSubmitting: false,
                    submitCount: 0,
                    isDirty: false,
                },
            },
        }));
    },

    /**
     * Set form field value
     */
    setFieldValue: (formId, field, value) => {
        set((state) => ({
            forms: {
                ...state.forms,
                [formId]: {
                    ...state.forms[formId],
                    data: {
                        ...state.forms[formId].data,
                        [field]: value,
                    },
                    isDirty: true,
                    // Clear field error when user edits
                    errors: clearFieldError(state.forms[formId].errors, field),
                },
            },
        }));
    },

    /**
     * Set multiple field values
     */
    setFormData: (formId, data) => {
        set((state) => ({
            forms: {
                ...state.forms,
                [formId]: {
                    ...state.forms[formId],
                    data: {
                        ...state.forms[formId].data,
                        ...data,
                    },
                    isDirty: true,
                },
            },
        }));
    },

    /**
     * Set form errors
     */
    setErrors: (formId, errors) => {
        set((state) => ({
            forms: {
                ...state.forms,
                [formId]: {
                    ...state.forms[formId],
                    errors,
                },
            },
        }));
    },

    /**
     * Set error for specific field
     */
    setFieldError: (formId, field, error) => {
        set((state) => ({
            forms: {
                ...state.forms,
                [formId]: {
                    ...state.forms[formId],
                    errors: {
                        ...state.forms[formId].errors,
                        [field]: error,
                    },
                },
            },
        }));
    },

    /**
     * Clear all form errors
     */
    clearErrors: (formId) => {
        set((state) => ({
            forms: {
                ...state.forms,
                [formId]: {
                    ...state.forms[formId],
                    errors: {},
                },
            },
        }));
    },

    /**
     * Clear single field error
     */
    clearFieldError: (formId, field) => {
        set((state) => ({
            forms: {
                ...state.forms,
                [formId]: {
                    ...state.forms[formId],
                    errors: clearFieldError(state.forms[formId].errors, field),
                },
            },
        }));
    },

    /**
     * Validate form against schema
     */
    validateForm: (formId, schema) => {
        const form = get().forms[formId];
        if (!form) return { isValid: false, errors: {} };

        const { isValid, errors } = validateForm(form.data, schema);
        get().setErrors(formId, errors);
        return { isValid, errors };
    },

    /**
     * Check if form has errors
     */
    hasErrors: (formId) => {
        const form = get().forms[formId];
        return form && Object.keys(form.errors).length > 0;
    },

    /**
     * Check if specific field has error
     */
    hasFieldError: (formId, field) => {
        const form = get().forms[formId];
        return hasError(form?.errors, field);
    },

    /**
     * Get form data
     */
    getFormData: (formId) => {
        return get().forms[formId]?.data || {};
    },

    /**
     * Get form errors
     */
    getFormErrors: (formId) => {
        return get().forms[formId]?.errors || {};
    },

    /**
     * Get form state
     */
    getForm: (formId) => {
        return get().forms[formId] || null;
    },

    /**
     * Set submitting state
     */
    setSubmitting: (formId, isSubmitting) => {
        set((state) => ({
            forms: {
                ...state.forms,
                [formId]: {
                    ...state.forms[formId],
                    isSubmitting,
                },
            },
        }));
    },

    /**
     * Increment submit count
     */
    incrementSubmitCount: (formId) => {
        set((state) => ({
            forms: {
                ...state.forms,
                [formId]: {
                    ...state.forms[formId],
                    submitCount: (state.forms[formId].submitCount || 0) + 1,
                },
            },
        }));
    },

    /**
     * Reset form to initial state
     */
    resetForm: (formId, initialData = {}) => {
        set((state) => ({
            forms: {
                ...state.forms,
                [formId]: {
                    data: initialData,
                    errors: {},
                    isSubmitting: false,
                    submitCount: 0,
                    isDirty: false,
                },
            },
        }));
    },

    /**
     * Remove form state
     */
    removeForm: (formId) => {
        set((state) => {
            const newForms = { ...state.forms };
            delete newForms[formId];
            return { forms: newForms };
        });
    },

    /**
     * Handle form submission with validation
     */
    handleSubmit:
        (formId, schema, onValid, onInvalid) =>
            async () => {
                get().incrementSubmitCount(formId);
                const { isValid, errors } = get().validateForm(formId, schema);

                if (isValid) {
                    get().setSubmitting(formId, true);
                    try {
                        await onValid(get().getFormData(formId));
                    } catch (error) {
                        if (onInvalid) {
                            onInvalid(error);
                        }
                    } finally {
                        get().setSubmitting(formId, false);
                    }
                } else if (onInvalid) {
                    onInvalid({ errors });
                }
            },
}));

export default useFormStore;
