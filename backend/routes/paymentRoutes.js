const express = require('express');
const {
  processPayment,
  getPayments,
  updatePaymentStatus,
  getAllPayments,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/').get(protect, getPayments).post(protect, processPayment);
router.route('/admin/all').get(protect, getAllPayments);
router.route('/:id/status').put(protect, updatePaymentStatus);

module.exports = router;