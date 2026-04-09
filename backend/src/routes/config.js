const express = require('express');
const configController = require('../controllers/configController');
const { authenticate, checkPermission } = require('../middleware/auth');

const router = express.Router();

router.get('/', configController.getConfigs);
router.get('/:key', configController.getConfig);
router.post('/', authenticate, checkPermission(['edit_config']), configController.createConfig);
router.put('/:key', authenticate, checkPermission(['edit_config']), configController.updateConfig);
router.get('/category/:category', configController.getConfigsByCategory);

module.exports = router;
