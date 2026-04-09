import React, { useEffect, useState } from 'react';
import { productService } from '../services/api';
import toast from 'react-hot-toast';

export default function ProductsPage() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingProductId, setEditingProductId] = useState(null);
    const [formData, setFormData] = useState({
        productName: '',
        productCode: '',
        category: '',
        basePrice: '',
        sellingPrice: '',
        unit: 'piece',
        quantity: 0,
        status: 'active',
    });

    useEffect(() => {
        loadProducts();
    }, []);

    const loadProducts = async () => {
        setLoading(true);
        try {
            const response = await productService.getProducts({ limit: 200 });
            setProducts(response.data?.data || []);
        } catch (error) {
            toast.error('Failed to load products');
            setProducts([]);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            productName: '',
            productCode: '',
            category: '',
            basePrice: '',
            sellingPrice: '',
            unit: 'piece',
            quantity: 0,
            status: 'active',
        });
        setEditingProductId(null);
        setShowForm(false);
    };

    const handleSaveProduct = async (e) => {
        e.preventDefault();

        try {
            const payload = {
                ...formData,
                basePrice: Number(formData.basePrice),
                sellingPrice: Number(formData.sellingPrice),
                quantity: Number(formData.quantity),
            };

            if (editingProductId) {
                await productService.updateProduct(editingProductId, payload);
                toast.success('Product updated successfully');
            } else {
                await productService.createProduct(payload);
                toast.success('Product created successfully');
            }

            await loadProducts();
            resetForm();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save product');
        }
    };

    const handleEditProduct = (product) => {
        setEditingProductId(product._id);
        setFormData({
            productName: product.productName || '',
            productCode: product.productCode || '',
            category: product.category || '',
            basePrice: product.basePrice ?? '',
            sellingPrice: product.sellingPrice ?? '',
            unit: product.unit || 'piece',
            quantity: product.quantity ?? 0,
            status: product.status || 'active',
        });
        setShowForm(true);
    };

    const handleDeleteProduct = async (productId) => {
        if (!window.confirm('Are you sure you want to delete this product?')) {
            return;
        }

        try {
            await productService.deleteProduct(productId);
            toast.success('Product deleted successfully');
            await loadProducts();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to delete product');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Products</h1>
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
                        + Add Product
                    </button>
                    <button
                        onClick={loadProducts}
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
                        {editingProductId ? 'Edit Product' : 'Create New Product'}
                    </h2>
                    <form onSubmit={handleSaveProduct} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.productName}
                                    onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Product Code</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.productCode}
                                    onChange={(e) => setFormData({ ...formData, productCode: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.category}
                                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                                <input
                                    type="text"
                                    value={formData.unit}
                                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Base Price</label>
                                <input
                                    type="number"
                                    min="0"
                                    required
                                    value={formData.basePrice}
                                    onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price</label>
                                <input
                                    type="number"
                                    min="0"
                                    required
                                    value={formData.sellingPrice}
                                    onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={formData.quantity}
                                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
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
                                <option value="discontinued">Discontinued</option>
                            </select>
                        </div>
                        <div className="flex gap-2">
                            <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                                {editingProductId ? 'Update Product' : 'Create Product'}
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
                    <div className="p-6 text-gray-600">Loading products...</div>
                ) : products.length === 0 ? (
                    <div className="p-6 text-gray-600">No products found.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 border-b">
                                <tr>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Name</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Code</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Category</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Base Price</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Selling Price</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Quantity</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Unit</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => (
                                    <tr key={product._id} className="border-b hover:bg-gray-50">
                                        <td className="px-4 py-3">{product.productName || '-'}</td>
                                        <td className="px-4 py-3">{product.productCode || '-'}</td>
                                        <td className="px-4 py-3">{product.category || '-'}</td>
                                        <td className="px-4 py-3">₹ {product.basePrice ?? 0}</td>
                                        <td className="px-4 py-3">₹ {product.sellingPrice ?? 0}</td>
                                        <td className="px-4 py-3">{product.quantity ?? 0}</td>
                                        <td className="px-4 py-3">{product.unit || '-'}</td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex px-2 py-1 text-xs rounded-full ${product.status === 'active'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-gray-100 text-gray-700'
                                                    }`}
                                            >
                                                {product.status || 'inactive'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 space-x-2">
                                            <button
                                                onClick={() => handleEditProduct(product)}
                                                className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleDeleteProduct(product._id)}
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
