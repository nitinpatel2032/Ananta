import React, { useEffect, useState } from 'react';
import { shopService } from '../services/api';
import toast from 'react-hot-toast';

export default function ShopsPage() {
    const [shops, setShops] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingShopId, setEditingShopId] = useState(null);
    const [formData, setFormData] = useState({
        shopName: '',
        owner: '',
        phone: '',
        email: '',
        area: '',
        status: 'active',
        notes: '',
    });

    useEffect(() => {
        loadShops();
    }, []);

    const loadShops = async () => {
        setLoading(true);
        try {
            const response = await shopService.getShops({ limit: 300, includeInactive: true });
            setShops(response.data?.data || []);
        } catch (error) {
            toast.error('Failed to load shops');
            setShops([]);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            shopName: '',
            owner: '',
            phone: '',
            email: '',
            area: '',
            status: 'active',
            notes: '',
        });
        setEditingShopId(null);
        setShowForm(false);
    };

    const handleSaveShop = async (e) => {
        e.preventDefault();

        const payload = {
            ...formData,
            geoLocation: {
                type: 'Point',
                coordinates: [0, 0],
            },
        };

        try {
            if (editingShopId) {
                await shopService.updateShop(editingShopId, payload);
                toast.success('Shop updated successfully');
            } else {
                await shopService.createShop(payload);
                toast.success('Shop created successfully');
            }

            await loadShops();
            resetForm();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save shop');
        }
    };

    const handleEditShop = (shop) => {
        setEditingShopId(shop._id);
        setFormData({
            shopName: shop.shopName || '',
            owner: shop.owner || '',
            phone: shop.phone || '',
            email: shop.email || '',
            area: shop.area || '',
            status: shop.status || 'active',
            notes: shop.notes || '',
        });
        setShowForm(true);
    };

    const handleDeleteShop = async (shopId) => {
        if (!window.confirm('Are you sure you want to delete this shop?')) {
            return;
        }

        try {
            await shopService.deleteShop(shopId);
            toast.success('Shop deleted successfully');
            await loadShops();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to delete shop');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Shops</h1>
                <div className="flex gap-2">
                    <button
                        onClick={() => {
                            if (showForm) {
                                resetForm();
                                return;
                            }
                            setShowForm(true);
                        }}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                        + Add Shop
                    </button>
                    <button
                        onClick={loadShops}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        disabled={loading}
                    >
                        {loading ? 'Refreshing...' : 'Refresh'}
                    </button>
                </div>
            </div>

            {showForm && (
                <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-bold mb-4">
                        {editingShopId ? 'Edit Shop' : 'Create New Shop'}
                    </h2>
                    <form onSubmit={handleSaveShop} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Shop Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.shopName}
                                    onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Owner</label>
                                <input
                                    type="text"
                                    value={formData.owner}
                                    onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                                <input
                                    type="text"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Area</label>
                                <input
                                    type="text"
                                    value={formData.area}
                                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                            <textarea
                                rows="3"
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>

                        <div className="flex gap-2">
                            <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                                {editingShopId ? 'Update Shop' : 'Create Shop'}
                            </button>
                            <button type="button" onClick={resetForm} className="px-4 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500">
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-lg shadow overflow-hidden">
                {loading ? (
                    <div className="p-6 text-gray-600">Loading shops...</div>
                ) : shops.length === 0 ? (
                    <div className="p-6 text-gray-600">No shops found.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 border-b">
                                <tr>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Name</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Owner</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Phone</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Area</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {shops.map((shop) => (
                                    <tr key={shop._id} className="border-b hover:bg-gray-50">
                                        <td className="px-4 py-3">{shop.shopName || '-'}</td>
                                        <td className="px-4 py-3">{shop.owner || '-'}</td>
                                        <td className="px-4 py-3">{shop.phone || '-'}</td>
                                        <td className="px-4 py-3">{shop.area || '-'}</td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex px-2 py-1 text-xs rounded-full ${shop.status === 'active'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-gray-100 text-gray-700'
                                                    }`}
                                            >
                                                {shop.status || 'inactive'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 space-x-2">
                                            <button
                                                onClick={() => handleEditShop(shop)}
                                                className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleDeleteShop(shop._id)}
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
