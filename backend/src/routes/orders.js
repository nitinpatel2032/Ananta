const express = require('express');
const orderController = require('../controllers/orderController');
const { authenticate, checkPermission } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const router = express.Router();

router.post('/', authenticate, checkPermission(['create_order']), validateRequest('createOrder'), orderController.createOrder);
router.get('/', authenticate, checkPermission(['view_orders']), orderController.getOrders);
router.get('/reports/sales', authenticate, checkPermission(['view_orders']), orderController.getSalesReport);
router.get('/:id', authenticate, checkPermission(['view_orders']), orderController.getOrder);
router.put('/:id', authenticate, checkPermission(['create_order']), validateRequest('updateOrder'), orderController.updateOrder);
router.delete('/:id', authenticate, checkPermission(['create_order']), orderController.deleteOrder);

module.exports = router;
