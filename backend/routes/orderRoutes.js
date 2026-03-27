const express = require('express');
const {
  getOrders,
  createOrder,
  updateOrder,
  cancelOrder,
} = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/').get(protect, getOrders).post(protect, createOrder);
router.route('/:id').put(protect, updateOrder).delete(protect, cancelOrder);

module.exports = router;