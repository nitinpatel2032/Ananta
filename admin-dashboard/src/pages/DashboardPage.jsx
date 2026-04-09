import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { analyticsService } from '../services/api';
import { Line, Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend
);

export default function DashboardPage() {
    const [period, setPeriod] = useState('30d');
    const [stats, setStats] = useState(null);
    const [salesSeries, setSalesSeries] = useState([]);
    const [topProducts, setTopProducts] = useState([]);
    const [employeePerformance, setEmployeePerformance] = useState([]);
    const [visitCompletion, setVisitCompletion] = useState(null);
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

    const loadDashboardData = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const [statsRes, salesRes, productsRes, employeeRes, visitsRes] = await Promise.all([
                analyticsService.getDashboardStats(dateParams),
                analyticsService.getSalesReport({ ...dateParams, groupBy: 'day' }),
                analyticsService.getTopProducts({ ...dateParams, limit: 5 }),
                analyticsService.getEmployeePerformance({ ...dateParams, limit: 5 }),
                analyticsService.getVisitCompletion(dateParams),
            ]);

            setStats(statsRes.data?.data || null);
            setSalesSeries(salesRes.data?.data || []);
            setTopProducts(productsRes.data?.data || []);
            setEmployeePerformance(employeeRes.data?.data || []);
            setVisitCompletion(visitsRes.data?.data || null);
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            setError('Failed to load analytics dashboard');
        } finally {
            setLoading(false);
        }
    }, [dateParams]);

    useEffect(() => {
        loadDashboardData();
    }, [loadDashboardData]);

    const salesTrendData = {
        labels: salesSeries.map((entry) => entry._id),
        datasets: [
            {
                label: 'Sales',
                data: salesSeries.map((entry) => Number(entry.total || 0)),
                borderColor: '#007AFF',
                backgroundColor: 'rgba(0, 122, 255, 0.1)',
                tension: 0.4,
            },
        ],
    };

    const topProductsChartData = {
        labels: topProducts.map((item) => item.productName || 'Unknown'),
        datasets: [
            {
                label: 'Revenue',
                data: topProducts.map((item) => Number(item.revenue || 0)),
                backgroundColor: 'rgba(37, 99, 235, 0.75)',
            },
        ],
    };

    const employeeChartData = {
        labels: employeePerformance.map((item) => item.employeeName || 'Unknown'),
        datasets: [
            {
                label: 'Revenue',
                data: employeePerformance.map((item) => Number(item.totalRevenue || 0)),
                backgroundColor: 'rgba(16, 185, 129, 0.75)',
            },
        ],
    };

    const visitSummary = visitCompletion?.summary?.[0] || {
        total: 0,
        completed: 0,
        pending: 0,
        completionRate: 0,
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

    const exportSalesTrendCsv = () => {
        if (salesSeries.length === 0) return;
        const rows = salesSeries.map((entry) => [
            entry._id,
            Number(entry.count || 0),
            Number(entry.total || 0).toFixed(2),
            Number(entry.average || 0).toFixed(2),
        ]);
        downloadCsv(
            `dashboard-sales-trend-${period}.csv`,
            ['Period', 'Orders', 'Sales', 'Average Order'],
            rows
        );
    };

    const exportTopProductsCsv = () => {
        if (topProducts.length === 0) return;
        const rows = topProducts.map((product) => [
            product.productName || 'Unknown',
            Number(product.quantity || 0),
            Number(product.count || 0),
            Number(product.revenue || 0).toFixed(2),
            Number(product.unitPrice || 0).toFixed(2),
        ]);
        downloadCsv(
            `dashboard-top-products-${period}.csv`,
            ['Product', 'Quantity', 'Orders', 'Revenue', 'Unit Price'],
            rows
        );
    };

    const exportEmployeePerformanceCsv = () => {
        if (employeePerformance.length === 0) return;
        const rows = employeePerformance.map((employee) => [
            employee.employeeName || 'Unknown',
            employee.email || '-',
            Number(employee.totalOrders || 0),
            Number(employee.totalRevenue || 0).toFixed(2),
            Number(employee.averageOrderValue || 0).toFixed(2),
        ]);
        downloadCsv(
            `dashboard-employee-performance-${period}.csv`,
            ['Employee', 'Email', 'Orders', 'Revenue', 'Average Order'],
            rows
        );
    };

    const exportVisitCompletionCsv = () => {
        const byStatus = visitCompletion?.byStatus || [];
        if (byStatus.length === 0 && !visitSummary.total) return;

        const summaryRows = [
            ['Total Visits', visitSummary.total],
            ['Completed', visitSummary.completed],
            ['Pending', visitSummary.pending],
            ['Completion Rate (%)', Number(visitSummary.completionRate || 0).toFixed(2)],
        ];

        const statusRows = byStatus.map((status) => [
            status._id || 'unknown',
            Number(status.count || 0),
        ]);

        const rows = [
            ['Summary', 'Value'],
            ...summaryRows,
            [],
            ['Status', 'Count'],
            ...statusRows,
        ];

        downloadCsv('dashboard-visit-completion.csv', ['Section', 'Metric'], rows);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Advanced Reporting Dashboard</h1>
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
                    <button
                        onClick={loadDashboardData}
                        disabled={loading}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-70"
                    >
                        {loading ? 'Refreshing...' : 'Refresh'}
                    </button>
                </div>
            </div>

            {error ? (
                <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
                    {error}
                </div>
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <StatCard
                    title="Total Visits"
                    value={stats?.visits?.total || 0}
                    icon="📍"
                />
                <StatCard
                    title="Total Orders"
                    value={stats?.sales?.count || 0}
                    icon="🛒"
                />
                <StatCard
                    title="Total Sales"
                    value={`₹ ${Number(stats?.sales?.total || 0).toFixed(2)}`}
                    icon="💰"
                />
                <StatCard
                    title="Active Employees"
                    value={stats?.employees?.active || 0}
                    icon="👥"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold">Sales Trend</h2>
                        <button
                            onClick={exportSalesTrendCsv}
                            disabled={salesSeries.length === 0 || loading}
                            className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50"
                        >
                            Export CSV
                        </button>
                    </div>
                    <Line
                        data={salesTrendData}
                        options={{
                            responsive: true,
                            maintainAspectRatio: true,
                        }}
                    />
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold">Top Products by Revenue</h2>
                        <button
                            onClick={exportTopProductsCsv}
                            disabled={topProducts.length === 0 || loading}
                            className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50"
                        >
                            Export CSV
                        </button>
                    </div>
                    <Bar
                        data={topProductsChartData}
                        options={{
                            responsive: true,
                            maintainAspectRatio: true,
                            plugins: { legend: { display: false } },
                        }}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold">Top Employee Performance</h2>
                        <button
                            onClick={exportEmployeePerformanceCsv}
                            disabled={employeePerformance.length === 0 || loading}
                            className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50"
                        >
                            Export CSV
                        </button>
                    </div>
                    <Bar
                        data={employeeChartData}
                        options={{
                            responsive: true,
                            maintainAspectRatio: true,
                            plugins: { legend: { display: false } },
                        }}
                    />
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold">Visit Completion Summary</h2>
                        <button
                            onClick={exportVisitCompletionCsv}
                            disabled={(visitCompletion?.byStatus || []).length === 0 && !visitSummary.total}
                            className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50"
                        >
                            Export CSV
                        </button>
                    </div>
                    <div className="space-y-3 text-sm">
                        <SummaryRow label="Total Visits" value={visitSummary.total} />
                        <SummaryRow label="Completed" value={visitSummary.completed} />
                        <SummaryRow label="Pending" value={visitSummary.pending} />
                        <SummaryRow
                            label="Completion Rate"
                            value={`${Number(visitSummary.completionRate || 0).toFixed(2)}%`}
                        />
                    </div>

                    <div className="mt-4 pt-4 border-t">
                        <h3 className="text-sm font-semibold text-gray-700 mb-2">By Status</h3>
                        <div className="flex flex-wrap gap-2">
                            {(visitCompletion?.byStatus || []).map((status) => (
                                <span
                                    key={status._id || 'unknown'}
                                    className="inline-flex items-center px-2 py-1 rounded-full bg-gray-100 text-gray-700 text-xs"
                                >
                                    {status._id || 'unknown'}: {status.count}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function SummaryRow({ label, value }) {
    return (
        <div className="flex items-center justify-between border-b pb-2">
            <span className="text-gray-600">{label}</span>
            <span className="font-semibold">{value}</span>
        </div>
    );
}

function StatCard({ title, value, icon }) {
    return (
        <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center">
                <div>
                    <p className="text-gray-600 text-sm">{title}</p>
                    <p className="text-2xl font-bold mt-2">{value}</p>
                </div>
                <span className="text-4xl">{icon}</span>
            </div>
        </div>
    );
}
