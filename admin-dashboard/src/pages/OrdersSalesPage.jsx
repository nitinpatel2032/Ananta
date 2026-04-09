import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { analyticsService, orderService } from '../services/api';

export default function OrdersSalesPage() {
    const [period, setPeriod] = useState('30d');
    const [groupBy, setGroupBy] = useState('day');
    const [orders, setOrders] = useState([]);
    const [salesReport, setSalesReport] = useState([]);
    const [reportLoading, setReportLoading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const dateParams = useMemo(() => {
        const endDate = new Date();
        const startDate = new Date();

        if (period === '7d') startDate.setDate(endDate.getDate() - 7);
        if (period === '30d') startDate.setDate(endDate.getDate() - 30);
        if (period === '90d') startDate.setDate(endDate.getDate() - 90);

        return {
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
        };
    }, [period]);

    const loadOrders = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const response = await orderService.getOrders({
                limit: 200,
                ...dateParams,
            });
            setOrders(response.data?.data || []);
        } catch (error) {
            console.error('Error loading orders:', error);
            setOrders([]);
            setError('Failed to load orders');
        } finally {
            setLoading(false);
        }
    }, [dateParams]);

    const loadSalesReport = useCallback(async () => {
        setReportLoading(true);
        setError('');
        try {
            const response = await analyticsService.getSalesReport({
                ...dateParams,
                groupBy,
            });
            setSalesReport(response.data?.data || []);
        } catch (loadError) {
            console.error('Error loading sales report:', loadError);
            setSalesReport([]);
            setError('Failed to load grouped sales report');
        } finally {
            setReportLoading(false);
        }
    }, [dateParams, groupBy]);

    useEffect(() => {
        loadOrders();
    }, [loadOrders]);

    useEffect(() => {
        loadSalesReport();
    }, [loadSalesReport]);

    const totalSales = useMemo(
        () => orders.reduce((sum, order) => sum + Number(order.total || 0), 0),
        [orders]
    );

    const reportTotalSales = useMemo(
        () => salesReport.reduce((sum, item) => sum + Number(item.total || 0), 0),
        [salesReport]
    );

    const reportTotalOrders = useMemo(
        () => salesReport.reduce((sum, item) => sum + Number(item.count || 0), 0),
        [salesReport]
    );

    const handleRefresh = () => {
        loadOrders();
        loadSalesReport();
    };

    const escapeCsvValue = (value) => {
        const stringValue = value === null || value === undefined ? '' : String(value);
        return `"${stringValue.replace(/"/g, '""')}"`;
    };

    const downloadCsv = (filename, headers, rows) => {
        const csvContent = [
            headers.map(escapeCsvValue).join(','),
            ...rows.map((row) => row.map(escapeCsvValue).join(',')),
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const exportSalesReportCsv = () => {
        if (salesReport.length === 0) return;

        const rows = salesReport.map((row) => [
            row._id,
            Number(row.count || 0),
            Number(row.total || 0).toFixed(2),
            Number(row.average || 0).toFixed(2),
        ]);

        downloadCsv(
            `sales-report-${period}-${groupBy}.csv`,
            ['Period', 'Orders', 'Sales', 'Average Order'],
            rows
        );
    };

    const exportOrdersCsv = () => {
        if (orders.length === 0) return;

        const rows = orders.map((order) => [
            order.orderNumber || order._id?.slice(-6) || '-',
            order.employee
                ? `${order.employee.firstName || ''} ${order.employee.lastName || ''}`.trim() || '-'
                : '-',
            order.customerName || order.shop?.shopName || '-',
            order.createdAt ? new Date(order.createdAt).toISOString() : '-',
            Number(order.total || 0).toFixed(2),
        ]);

        downloadCsv(
            `orders-${period}.csv`,
            ['Order Number', 'Employee', 'Customer', 'Created At', 'Amount'],
            rows
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Orders & Sales</h1>
                <div className="flex items-center gap-2">
                    <select
                        value={period}
                        onChange={(e) => setPeriod(e.target.value)}
                        className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    >
                        <option value="7d">Last 7 days</option>
                        <option value="30d">Last 30 days</option>
                        <option value="90d">Last 90 days</option>
                    </select>
                    <select
                        value={groupBy}
                        onChange={(e) => setGroupBy(e.target.value)}
                        className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    >
                        <option value="day">Group: Day</option>
                        <option value="week">Group: Week</option>
                        <option value="month">Group: Month</option>
                    </select>
                    <button
                        onClick={handleRefresh}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-70"
                        disabled={loading || reportLoading}
                    >
                        {loading || reportLoading ? 'Refreshing...' : 'Refresh'}
                    </button>
                </div>
            </div>

            {error ? (
                <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
                    {error}
                </div>
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <MetricCard title="Total Orders" value={orders.length} />
                <MetricCard title="Total Sales" value={`₹ ${totalSales.toFixed(2)}`} />
                <MetricCard
                    title="Average Order Value"
                    value={`₹ ${orders.length ? (totalSales / orders.length).toFixed(2) : '0.00'}`}
                />
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="px-4 py-3 border-b flex items-center justify-between">
                    <h2 className="font-semibold text-gray-800">Grouped Sales Report</h2>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={exportSalesReportCsv}
                            disabled={salesReport.length === 0 || reportLoading}
                            className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50"
                        >
                            Export CSV
                        </button>
                        <div className="text-sm text-gray-500">
                            {reportLoading
                                ? 'Loading...'
                                : `${salesReport.length} buckets • ${reportTotalOrders} orders • ₹ ${reportTotalSales.toFixed(2)}`}
                        </div>
                    </div>
                </div>
                {reportLoading ? (
                    <div className="p-6 text-gray-600">Loading sales report...</div>
                ) : salesReport.length === 0 ? (
                    <div className="p-6 text-gray-600">No grouped sales data found for this period.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 border-b">
                                <tr>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Period</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Orders</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Sales</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Average Order</th>
                                </tr>
                            </thead>
                            <tbody>
                                {salesReport.map((row) => (
                                    <tr key={row._id} className="border-b hover:bg-gray-50">
                                        <td className="px-4 py-3">{row._id}</td>
                                        <td className="px-4 py-3">{Number(row.count || 0)}</td>
                                        <td className="px-4 py-3">₹ {Number(row.total || 0).toFixed(2)}</td>
                                        <td className="px-4 py-3">₹ {Number(row.average || 0).toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="px-4 py-3 border-b flex items-center justify-between">
                    <h2 className="font-semibold text-gray-800">Detailed Orders</h2>
                    <button
                        onClick={exportOrdersCsv}
                        disabled={orders.length === 0 || loading}
                        className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50"
                    >
                        Export CSV
                    </button>
                </div>
                {loading ? (
                    <div className="p-6 text-gray-600">Loading orders...</div>
                ) : orders.length === 0 ? (
                    <div className="p-6 text-gray-600">No orders found.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 border-b">
                                <tr>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Order #</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Employee</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Customer</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Date</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => (
                                    <tr key={order._id} className="border-b hover:bg-gray-50">
                                        <td className="px-4 py-3">{order.orderNumber || order._id?.slice(-6) || '-'}</td>
                                        <td className="px-4 py-3">
                                            {order.employee
                                                ? `${order.employee.firstName || ''} ${order.employee.lastName || ''}`.trim() || '-'
                                                : '-'}
                                        </td>
                                        <td className="px-4 py-3">{order.customerName || order.shop?.shopName || '-'}</td>
                                        <td className="px-4 py-3">
                                            {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '-'}
                                        </td>
                                        <td className="px-4 py-3">₹ {Number(order.total || 0).toFixed(2)}</td>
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

function MetricCard({ title, value }) {
    return (
        <div className="bg-white rounded-lg shadow p-4">
            <p className="text-sm text-gray-600">{title}</p>
            <p className="text-2xl font-bold mt-2">{value}</p>
        </div>
    );
}
