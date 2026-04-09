import React, { useEffect, useState } from 'react';
import { configService } from '../services/api';
import toast from 'react-hot-toast';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { APP_PERMISSIONS } from '../utils/permissions';

export default function ConfigPage() {
    const { hasAnyPermission } = useContext(AuthContext);
    const [configs, setConfigs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editingKey, setEditingKey] = useState(null);
    const [editValue, setEditValue] = useState('');
    const canEditConfig = hasAnyPermission([APP_PERMISSIONS.EDIT_CONFIG]);

    useEffect(() => {
        loadConfigs();
    }, []);

    const loadConfigs = async () => {
        setLoading(true);
        try {
            const response = await configService.getConfigs();
            setConfigs(response.data.data);
        } catch (error) {
            toast.error('Failed to load configs');
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (config) => {
        if (!canEditConfig) {
            toast.error('You do not have permission to edit config');
            return;
        }

        setEditingKey(config.key);
        setEditValue(config.value);
    };

    const handleSave = async () => {
        try {
            // Convert value based on type
            let value = editValue;
            if (editingKey) {
                const config = configs.find((c) => c.key === editingKey);
                if (config.type === 'boolean') {
                    value = editValue === 'true' || editValue === true;
                } else if (config.type === 'number') {
                    value = parseFloat(editValue);
                }
            }

            await configService.updateConfig(editingKey, value);
            toast.success('Config updated successfully');
            await loadConfigs();
            setEditingKey(null);
        } catch (error) {
            toast.error('Failed to update config');
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">System Configuration</h1>
                <p className="text-gray-600">Manage app behavior and settings</p>
            </div>

            {loading ? (
                <div className="text-center py-12">Loading...</div>
            ) : (
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">
                                    Key
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">
                                    Category
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">
                                    Value
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">
                                    Action
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {configs.map((config) => (
                                <tr key={config._id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 text-sm text-gray-900">
                                        {config.displayName}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-500">
                                        {config.category}
                                    </td>
                                    <td className="px-6 py-4 text-sm">
                                        {editingKey === config.key ? (
                                            <input
                                                type={config.type === 'number' ? 'number' : 'text'}
                                                value={editValue}
                                                onChange={(e) => setEditValue(e.target.value)}
                                                className="px-3 py-1 border border-gray-300 rounded-lg"
                                            />
                                        ) : (
                                            <span>{String(config.value)}</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm">
                                        {!canEditConfig ? (
                                            <span className="text-gray-400">Read only</span>
                                        ) : editingKey === config.key ? (
                                            <div className="space-x-2">
                                                <button
                                                    onClick={handleSave}
                                                    className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                                                >
                                                    Save
                                                </button>
                                                <button
                                                    onClick={() => setEditingKey(null)}
                                                    className="px-3 py-1 bg-gray-400 text-white rounded hover:bg-gray-500"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => handleEdit(config)}
                                                className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                                            >
                                                Edit
                                            </button>
                                        )}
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
