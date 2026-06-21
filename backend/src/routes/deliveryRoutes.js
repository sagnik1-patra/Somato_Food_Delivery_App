const express = require('express');
const {
  uploadKyc,
  toggleStatus,
  getStatus,
  getOrders,
  updateDeliveryStatus,
  updateLocation,
  getEarnings,
} = require('../controllers/deliveryController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.use(restrictTo('DELIVERY'));

router.post('/kyc', uploadKyc);
router.put('/status', toggleStatus);
router.get('/status', getStatus);
router.get('/orders', getOrders);
router.put('/orders/:id/status', updateDeliveryStatus);
router.post('/location', updateLocation);
router.get('/earnings', getEarnings);

module.exports = router;
