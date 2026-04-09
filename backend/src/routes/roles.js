const express = require('express');
const roleController = require('../controllers/roleController');
const { authenticate, checkPermission } = require('../middleware/auth');

const router = express.Router();

router.get('/permissions', authenticate, checkPermission(['manage_users']), roleController.getAvailablePermissions);
router.get('/', authenticate, checkPermission(['manage_users']), roleController.getRoles);
router.post('/', authenticate, checkPermission(['manage_users']), roleController.createRole);
router.put('/:id', authenticate, checkPermission(['manage_users']), roleController.updateRole);
router.delete('/:id', authenticate, checkPermission(['manage_users']), roleController.deleteRole);

module.exports = router;
