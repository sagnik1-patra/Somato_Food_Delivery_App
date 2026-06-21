const express = require('express');
const {
  getRestaurants,
  getRestaurantDetails,
  placeOrder,
  getOrderHistory,
  getOrderDetail,
  addReview,
  addAddress,
  getAddresses,
  getCoupons,
  getRecommendations,
} = require('../controllers/customerController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

// Publicly browse listings
router.get('/restaurants', getRestaurants);
router.get('/restaurants/:id', getRestaurantDetails);

// Protected routes (Customer role only)
router.use(protect);
router.use(restrictTo('CUSTOMER'));

router.post('/orders', placeOrder);
router.get('/orders', getOrderHistory);
router.get('/orders/:id', getOrderDetail);
router.post('/reviews', addReview);
router.post('/addresses', addAddress);
router.get('/addresses', getAddresses);
router.get('/coupons', getCoupons);
router.get('/recommendations', getRecommendations);

module.exports = router;
