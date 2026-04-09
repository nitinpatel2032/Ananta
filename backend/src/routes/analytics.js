const express = require('express');
const router = express.Router();
const { authenticate, checkPermission } = require('../middleware/auth');
const {
    getDashboardStats,
    getSalesReport,
    getTopProducts,
    getEmployeePerformance,
    getVisitCompletion,
} = require('../controllers/analyticsController');

// All analytics routes require admin/super_admin access
router.use(authenticate);
router.use(checkPermission(['view_analytics']));

router.get('/dashboard-stats', getDashboardStats);
router.get('/sales-report', getSalesReport);
router.get('/top-products', getTopProducts);
router.get('/employee-performance', getEmployeePerformance);
router.get('/visit-completion', getVisitCompletion);

module.exports = router;
