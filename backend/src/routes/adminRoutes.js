const express = require('express');
const {
  getUsers,
  toggleUserActive,
  getRestaurants,
  updateRestaurantAdmin,
  getKycRequests,
  updateKycStatus,
  createCoupon,
  getAdminAnalytics,
} = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.use(restrictTo('ADMIN'));

router.get('/users', getUsers);
router.put('/users/:id/status', toggleUserActive);

router.get('/restaurants', getRestaurants);
router.put('/restaurants/:id', updateRestaurantAdmin);

router.get('/delivery-kyc', getKycRequests);
router.put('/delivery-kyc/:id', updateKycStatus);

router.post('/coupons', createCoupon);
router.get('/analytics', getAdminAnalytics);

module.exports = router;
