const express = require('express');
const {
  registerRestaurant,
  getProfile,
  updateProfile,
  getMenu,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getOrders,
  updateOrderStatus,
  getAnalytics,
} = require('../controllers/restaurantController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.use(restrictTo('RESTAURANT'));

router.post('/register', registerRestaurant);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

router.get('/menu', getMenu);
router.post('/menu', addMenuItem);
router.put('/menu/:id', updateMenuItem);
router.delete('/menu/:id', deleteMenuItem);

router.get('/orders', getOrders);
router.put('/orders/:id/status', updateOrderStatus);
router.get('/analytics', getAnalytics);

module.exports = router;
