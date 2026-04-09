import React, { useEffect, useState } from 'react';
import { formService } from '../services/api';
import toast from 'react-hot-toast';

export default function FormsPage() {
    const [forms, setForms] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showFormEditor, setShowFormEditor] = useState(false);
    const [editingFormId, setEditingFormId] = useState(null);
    const [formData, setFormData] = useState({
        formName: '',
        displayName: '',
        description: '',
        isActive: true,
    });

    useEffect(() => {
        loadForms();
    }, []);

    const loadForms = async () => {
        setLoading(true);
        try {
            const response = await formService.getForms();
            setForms(response.data?.data || []);
        } catch (error) {
            toast.error('Failed to load forms');
            setForms([]);
        } finally {
            setLoading(false);
        }
    };

    const resetEditor = () => {
        setFormData({
            formName: '',
            displayName: '',
            description: '',
            isActive: true,
        });
        setEditingFormId(null);
        setShowFormEditor(false);
    };

    const handleEditForm = (form) => {
        setEditingFormId(form._id);
        setFormData({
            formName: form.formName || '',
            displayName: form.displayName || '',
            description: form.description || '',
            isActive: form.isActive !== false,
        });
        setShowFormEditor(true);
    };

    const handleUpdateForm = async (e) => {
        e.preventDefault();

        if (!editingFormId) {
            return;
        }

        try {
            const targetForm = forms.find((form) => form._id === editingFormId);
            await formService.updateForm(editingFormId, {
                ...formData,
                fields: targetForm?.fields || [],
            });
            toast.success('Form updated successfully');
            await loadForms();
            resetEditor();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update form');
        }
    };

    const handleDeleteForm = async (formId) => {
        if (!window.confirm('Are you sure you want to delete this form?')) {
            return;
        }

        try {
            await formService.deleteForm(formId);
            toast.success('Form deleted successfully');
            await loadForms();
            if (editingFormId === formId) {
                resetEditor();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to delete form');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Forms</h1>
                <button
                    onClick={loadForms}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    disabled={loading}
                >
                    {loading ? 'Refreshing...' : 'Refresh'}
                </button>
            </div>

            {showFormEditor && (
                <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-bold mb-4">Edit Form</h2>
                    <form onSubmit={handleUpdateForm} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Form Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.formName}
                                    onChange={(e) => setFormData({ ...formData, formName: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Display Name</label>
                                <input
                                    type="text"
                                    value={formData.displayName}
                                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <input
                                type="text"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                            <select
                                value={formData.isActive ? 'active' : 'inactive'}
                                onChange={(e) => setFormData({ ...formData, isActive: e.target.value === 'active' })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                        <div className="flex gap-2">
                            <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                                Update Form
                            </button>
                            <button type="button" onClick={resetEditor} className="px-4 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500">
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-lg shadow overflow-hidden">
                {loading ? (
                    <div className="p-6 text-gray-600">Loading forms...</div>
                ) : forms.length === 0 ? (
                    <div className="p-6 text-gray-600">No forms found.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 border-b">
                                <tr>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Form Name</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Fields</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Updated</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {forms.map((form) => (
                                    <tr key={form._id || form.formName} className="border-b hover:bg-gray-50">
                                        <td className="px-4 py-3 capitalize">{form.formName || '-'}</td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex px-2 py-1 text-xs rounded-full ${form.isActive
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-gray-100 text-gray-700'
                                                    }`}
                                            >
                                                {form.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">{Array.isArray(form.fields) ? form.fields.length : 0}</td>
                                        <td className="px-4 py-3">
                                            {form.updatedAt ? new Date(form.updatedAt).toLocaleDateString() : '-'}
                                        </td>
                                        <td className="px-4 py-3 space-x-2">
                                            <button
                                                onClick={() => handleEditForm(form)}
                                                className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleDeleteForm(form._id)}
                                                className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
