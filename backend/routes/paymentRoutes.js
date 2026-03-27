const express = require('express');
const {
  processPayment,
  getPayments,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/').get(protect, getPayments).post(protect, processPayment);

module.exports = router;