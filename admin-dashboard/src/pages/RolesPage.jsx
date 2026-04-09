import React, { useEffect, useState } from 'react';
import { roleService } from '../services/api';
import toast from 'react-hot-toast';

export default function RolesPage() {
    const [roles, setRoles] = useState([]);
    const [availablePermissions, setAvailablePermissions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showRoleForm, setShowRoleForm] = useState(false);
    const [editingRoleId, setEditingRoleId] = useState(null);
    const [roleFormData, setRoleFormData] = useState({
        name: '',
        displayName: '',
        description: '',
        permissions: [],
    });

    useEffect(() => {
        loadRoles();
        loadPermissions();
    }, []);

    const loadRoles = async () => {
        setLoading(true);
        try {
            const response = await roleService.getRoles();
            setRoles(response.data.data || []);
        } catch (error) {
            toast.error('Failed to load roles');
        } finally {
            setLoading(false);
        }
    };

    const loadPermissions = async () => {
        try {
            const response = await roleService.getPermissions();
            setAvailablePermissions(response.data.data || []);
        } catch (error) {
            toast.error('Failed to load permissions');
        }
    };

    const handleSaveRole = async (e) => {
        e.preventDefault();

        try {
            if (editingRoleId) {
                await roleService.updateRole(editingRoleId, roleFormData);
                toast.success('Role updated successfully');
            } else {
                await roleService.createRole(roleFormData);
                toast.success('Role created successfully');
            }

            await loadRoles();
            setRoleFormData({
                name: '',
                displayName: '',
                description: '',
                permissions: [],
            });
            setEditingRoleId(null);
            setShowRoleForm(false);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save role');
        }
    };

    const handleEditRole = (role) => {
        setEditingRoleId(role._id);
        setRoleFormData({
            name: role.name || '',
            displayName: role.displayName || '',
            description: role.description || '',
            permissions: role.permissions || [],
        });
        setShowRoleForm(true);
    };

    const handleDeleteRole = async (roleId) => {
        if (!window.confirm('Are you sure you want to delete this role?')) {
            return;
        }

        try {
            await roleService.deleteRole(roleId);
            toast.success('Role deleted successfully');
            await loadRoles();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to delete role');
        }
    };

    const resetRoleForm = () => {
        setRoleFormData({
            name: '',
            displayName: '',
            description: '',
            permissions: [],
        });
        setEditingRoleId(null);
        setShowRoleForm(false);
    };

    const handlePermissionChange = (permission) => {
        const currentPermissions = roleFormData.permissions;
        const isSelected = currentPermissions.includes(permission);

        if (isSelected) {
            setRoleFormData({
                ...roleFormData,
                permissions: currentPermissions.filter((perm) => perm !== permission),
            });
            return;
        }

        setRoleFormData({
            ...roleFormData,
            permissions: [...currentPermissions, permission],
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">Roles & Permissions</h1>
                    <p className="text-gray-600">Create roles and assign permissions</p>
                </div>
                <button
                    onClick={() => {
                        if (showRoleForm) {
                            resetRoleForm();
                            return;
                        }

                        setShowRoleForm(true);
                    }}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                    + Add Role
                </button>
            </div>

            {showRoleForm && (
                <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-bold mb-4">
                        {editingRoleId ? 'Edit Role' : 'Create New Role'}
                    </h2>
                    <form onSubmit={handleSaveRole} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Role Name (system)
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={roleFormData.name}
                                    onChange={(e) =>
                                        setRoleFormData({ ...roleFormData, name: e.target.value })
                                    }
                                    placeholder="manager"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Display Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={roleFormData.displayName}
                                    onChange={(e) =>
                                        setRoleFormData({ ...roleFormData, displayName: e.target.value })
                                    }
                                    placeholder="Manager"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Description
                            </label>
                            <input
                                type="text"
                                value={roleFormData.description}
                                onChange={(e) =>
                                    setRoleFormData({ ...roleFormData, description: e.target.value })
                                }
                                placeholder="Role description"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Permissions
                            </label>
                            <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto border border-gray-200 rounded-lg p-3">
                                {availablePermissions.map((permission) => (
                                    <label key={permission} className="flex items-center gap-2 text-sm text-gray-700">
                                        <input
                                            type="checkbox"
                                            checked={roleFormData.permissions.includes(permission)}
                                            onChange={() => handlePermissionChange(permission)}
                                        />
                                        <span>{permission}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                type="submit"
                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                            >
                                {editingRoleId ? 'Update Role' : 'Create Role'}
                            </button>
                            <button
                                type="button"
                                onClick={resetRoleForm}
                                className="px-4 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {loading ? (
                <div className="text-center py-12">Loading...</div>
            ) : (
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Role</th>
                                <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">System Name</th>
                                <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Permissions</th>
                                <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {roles.map((role) => (
                                <tr key={role._id} className="hover:bg-gray-50 align-top">
                                    <td className="px-6 py-4 text-sm text-gray-900">{role.displayName}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{role.name}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">
                                        <div className="flex flex-wrap gap-1">
                                            {(role.permissions || []).map((permission) => (
                                                <span
                                                    key={`${role._id}-${permission}`}
                                                    className="px-2 py-1 bg-gray-100 rounded text-xs"
                                                >
                                                    {permission}
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm space-x-2">
                                        <button
                                            onClick={() => handleEditRole(role)}
                                            className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => handleDeleteRole(role._id)}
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
    );
}
