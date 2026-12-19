const express = require('express');
const controller = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/summary', controller.summary);
router.get('/categories', controller.categories);
router.get('/monthly', controller.monthly);
router.get('/trend', controller.trend);
router.get('/monthly-report', controller.monthlyReport);
router.get('/analytics', controller.analytics);

module.exports = router;
