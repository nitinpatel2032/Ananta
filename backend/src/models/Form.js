const mongoose = require('mongoose');

const formSchema = new mongoose.Schema(
    {
        formName: {
            type: String,
            required: [true, 'Please provide form name'],
            unique: true,
            trim: true,
        },
        displayName: String,
        description: String,
        fields: [
            {
                name: {
                    type: String,
                    required: true,
                },
                displayName: String,
                type: {
                    type: String,
                    enum: ['text', 'number', 'email', 'phone', 'textarea', 'select', 'checkbox', 'date', 'time', 'image', 'location'],
                    required: true,
                },
                required: {
                    type: Boolean,
                    default: false,
                },
                placeholder: String,
                helpText: String,
                options: [
                    {
                        label: String,
                        value: String,
                    },
                ],
                validation: {
                    min: Number,
                    max: Number,
                    pattern: String,
                },
                order: Number,
            },
        ],
        isActive: {
            type: Boolean,
            default: true,
        },
        version: {
            type: Number,
            default: 1,
        },
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('Form', formSchema);
