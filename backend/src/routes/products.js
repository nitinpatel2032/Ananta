const express = require('express');
const productController = require('../controllers/productController');
const { authenticate, checkPermission } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const router = express.Router();

router.get('/', productController.getProducts);
router.get('/category/:category', productController.getProductsByCategory);
router.get('/:id', productController.getProduct);
router.post('/', authenticate, checkPermission(['manage_products']), validateRequest('createProduct'), productController.createProduct);
router.put('/:id', authenticate, checkPermission(['manage_products']), validateRequest('updateProduct'), productController.updateProduct);
router.delete('/:id', authenticate, checkPermission(['manage_products']), productController.deleteProduct);

module.exports = router;
