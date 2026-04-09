const express = require('express');
const shopController = require('../controllers/shopController');
const { authenticate, checkPermission } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const router = express.Router();

router.get('/', authenticate, shopController.getShops);
router.post('/', authenticate, checkPermission(['manage_products']), validateRequest('createShop'), shopController.createShop);
router.put('/:id', authenticate, checkPermission(['manage_products']), validateRequest('updateShop'), shopController.updateShop);
router.delete('/:id', authenticate, checkPermission(['manage_products']), shopController.deleteShop);

module.exports = router;
