const express = require('express');
const {
  getOrders,
  createOrder,
  updateOrder,
  cancelOrder,
  getAllOrders,
} = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/').get(protect, getOrders).post(protect, createOrder);
router.route('/admin/all').get(protect, getAllOrders);
router.route('/:id').put(protect, updateOrder).delete(protect, cancelOrder);

module.exports = router;