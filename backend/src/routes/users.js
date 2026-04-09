const express = require('express');
const userController = require('../controllers/userController');
const { authenticate, checkPermission } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const router = express.Router();

router.get('/', authenticate, checkPermission(['manage_users']), userController.getUsers);
router.get('/:id', authenticate, userController.getUser);
router.post('/', authenticate, checkPermission(['manage_users']), validateRequest('registerUser'), userController.createUser);
router.put('/:id', authenticate, checkPermission(['manage_users']), validateRequest('updateUser'), userController.updateUser);
router.delete('/:id', authenticate, checkPermission(['manage_users']), userController.deleteUser);

module.exports = router;
