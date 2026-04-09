const express = require('express');
const visitController = require('../controllers/visitController');
const { authenticate, checkPermission } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const router = express.Router();

router.post('/', authenticate, checkPermission(['manage_visits']), validateRequest('createVisit'), visitController.createVisit);
router.get('/', authenticate, checkPermission(['view_visits']), visitController.getVisits);
router.get('/:id', authenticate, checkPermission(['view_visits']), visitController.getVisit);
router.put('/:id', authenticate, checkPermission(['manage_visits']), validateRequest('updateVisit'), visitController.updateVisit);
router.post('/:id/complete', authenticate, checkPermission(['manage_visits']), visitController.completeVisit);
router.get('/employee/:employeeId', authenticate, checkPermission(['view_visits']), visitController.getEmployeeVisits);

module.exports = router;
