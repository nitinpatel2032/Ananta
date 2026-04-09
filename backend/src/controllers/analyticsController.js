const Order = require('../models/Order');
const Visit = require('../models/Visit');
const User = require('../models/User');

// @desc Get dashboard stats (aggregated)
// @route GET /analytics/dashboard-stats
exports.getDashboardStats = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        // Build date filter
        const dateFilter = {};
        if (startDate) {
            dateFilter.$gte = new Date(startDate);
        }
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            dateFilter.$lte = end;
        }

        const matchStage = startDate || endDate ? { createdAt: dateFilter } : {};

        // Get sales statistics using aggregation
        const [salesStats] = await Order.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: null,
                    totalSales: { $sum: '$total' },
                    totalOrders: { $sum: 1 },
                    averageOrderValue: { $avg: '$total' },
                }
            }
        ]);

        // Get visit statistics using aggregation
        const [visitStats] = await Visit.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: null,
                    totalVisits: { $sum: 1 },
                    uniqueEmployees: { $addToSet: '$employee' },
                    uniqueShops: { $addToSet: '$shop' },
                }
            },
            {
                $project: {
                    totalVisits: 1,
                    employeeCount: { $size: '$uniqueEmployees' },
                    shopCount: { $size: '$uniqueShops' },
                }
            }
        ]);

        // Get active employees count
        const activeEmployeesCount = await User.countDocuments({ role: 'employee', status: 'active' });

        res.status(200).json({
            success: true,
            data: {
                sales: {
                    total: salesStats?.totalSales || 0,
                    count: salesStats?.totalOrders || 0,
                    average: salesStats?.averageOrderValue || 0,
                },
                visits: {
                    total: visitStats?.totalVisits || 0,
                    employees: visitStats?.employeeCount || 0,
                    shops: visitStats?.shopCount || 0,
                },
                employees: {
                    active: activeEmployeesCount,
                },
                period: {
                    startDate: startDate || 'all-time',
                    endDate: endDate || 'all-time',
                },
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get sales by date range
// @route GET /analytics/sales-report
exports.getSalesReport = async (req, res) => {
    try {
        const { startDate, endDate, groupBy = 'day' } = req.query;

        const dateFilter = {};
        if (startDate) dateFilter.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            dateFilter.$lte = end;
        }

        // Determine date grouping format
        let dateGroupFormat = '%Y-%m-%d'; // default: day
        if (groupBy === 'week') dateGroupFormat = '%Y-W%V';
        if (groupBy === 'month') dateGroupFormat = '%Y-%m';

        const salesReport = await Order.aggregate([
            { $match: startDate || endDate ? { createdAt: dateFilter } : {} },
            {
                $group: {
                    _id: { $dateToString: { format: dateGroupFormat, date: '$createdAt' } },
                    total: { $sum: '$total' },
                    count: { $sum: 1 },
                    average: { $avg: '$total' },
                }
            },
            { $sort: { _id: 1 } }
        ]);

        res.status(200).json({
            success: true,
            data: salesReport,
            groupBy,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get top performing products
// @route GET /analytics/top-products
exports.getTopProducts = async (req, res) => {
    try {
        const { limit = 10, startDate, endDate } = req.query;

        const dateFilter = {};
        if (startDate) dateFilter.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            dateFilter.$lte = end;
        }

        const topProducts = await Order.aggregate([
            { $match: startDate || endDate ? { createdAt: dateFilter } : {} },
            { $unwind: '$products' },
            {
                $group: {
                    _id: '$products.product',
                    quantity: { $sum: '$products.quantity' },
                    revenue: { $sum: '$products.total' },
                    count: { $sum: 1 },
                }
            },
            { $sort: { revenue: -1 } },
            { $limit: parseInt(limit) },
            {
                $lookup: {
                    from: 'products',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'productDetails'
                }
            },
            { $unwind: '$productDetails' },
            {
                $project: {
                    _id: 0,
                    productId: '$_id',
                    productName: '$productDetails.productName',
                    quantity: 1,
                    revenue: 1,
                    count: 1,
                    unitPrice: '$productDetails.sellingPrice',
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: topProducts,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get employee performance
// @route GET /analytics/employee-performance
exports.getEmployeePerformance = async (req, res) => {
    try {
        const { limit = 20, startDate, endDate } = req.query;

        const dateFilter = {};
        if (startDate) dateFilter.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            dateFilter.$lte = end;
        }

        const employeePerformance = await Order.aggregate([
            { $match: startDate || endDate ? { createdAt: dateFilter } : {} },
            {
                $group: {
                    _id: '$employee',
                    totalOrders: { $sum: 1 },
                    totalRevenue: { $sum: '$total' },
                    averageOrderValue: { $avg: '$total' },
                }
            },
            { $sort: { totalRevenue: -1 } },
            { $limit: parseInt(limit) },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'employeeDetails'
                }
            },
            { $unwind: '$employeeDetails' },
            {
                $project: {
                    _id: 0,
                    employeeId: '$_id',
                    employeeName: {
                        $concat: ['$employeeDetails.firstName', ' ', '$employeeDetails.lastName']
                    },
                    email: '$employeeDetails.email',
                    totalOrders: 1,
                    totalRevenue: 1,
                    averageOrderValue: 1,
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: employeePerformance,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get visit completion rate
// @route GET /analytics/visit-completion
exports.getVisitCompletion = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const dateFilter = {};
        if (startDate) dateFilter.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            dateFilter.$lte = end;
        }

        const [visitCompletion] = await Visit.aggregate([
            { $match: startDate || endDate ? { createdAt: dateFilter } : {} },
            {
                $facet: {
                    byStatus: [
                        {
                            $group: {
                                _id: '$visitStatus',
                                count: { $sum: 1 }
                            }
                        },
                        { $sort: { _id: 1 } }
                    ],
                    byEmployee: [
                        {
                            $group: {
                                _id: '$employee',
                                total: { $sum: 1 },
                                completed: {
                                    $sum: { $cond: [{ $eq: ['$visitStatus', 'completed'] }, 1, 0] }
                                },
                                completionRate: {
                                    $avg: { $cond: [{ $eq: ['$visitStatus', 'completed'] }, 100, 0] }
                                }
                            }
                        },
                        { $sort: { completionRate: -1 } },
                        { $limit: 10 }
                    ],
                    summary: [
                        {
                            $group: {
                                _id: null,
                                total: { $sum: 1 },
                                completed: {
                                    $sum: { $cond: [{ $eq: ['$visitStatus', 'completed'] }, 1, 0] }
                                },
                                pending: {
                                    $sum: { $cond: [{ $eq: ['$visitStatus', 'pending'] }, 1, 0] }
                                }
                            }
                        },
                        {
                            $project: {
                                total: 1,
                                completed: 1,
                                pending: 1,
                                completionRate: {
                                    $round: [{ $multiply: [{ $divide: ['$completed', '$total'] }, 100] }, 2]
                                }
                            }
                        }
                    ]
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: visitCompletion,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
