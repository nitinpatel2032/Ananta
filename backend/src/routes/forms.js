const express = require('express');
const formController = require('../controllers/formController');
const { authenticate, checkPermission } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const router = express.Router();

router.get('/', formController.getForms);
router.get('/:type', formController.getForm);
router.post('/', authenticate, checkPermission(['manage_forms']), validateRequest('createForm'), formController.createForm);
router.put('/:id', authenticate, checkPermission(['manage_forms']), formController.updateForm);
router.delete('/:id', authenticate, checkPermission(['manage_forms']), formController.deleteForm);

module.exports = router;
