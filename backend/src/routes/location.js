const express = require('express');
const locationController = require('../controllers/locationController');
const { authenticate } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const router = express.Router();

router.post('/update', authenticate, validateRequest('updateLocation'), locationController.updateLocation);
router.post('/batch', authenticate, locationController.batchUpdateLocations);
router.get('/history', authenticate, locationController.getLocationHistory);
router.get('/summary/:date', authenticate, locationController.getLocationSummary);

module.exports = router;
