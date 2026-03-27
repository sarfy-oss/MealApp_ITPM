const Payment = require('../models/Payment');
const Order = require('../models/Order');

// @desc    Process payment
// @route   POST /api/payments
// @access  Private
const processPayment = async (req, res) => {
  const { orderId, amount } = req.body;

  const order = await Order.findById(orderId);

  if (!order || order.userId.toString() !== req.user._id.toString()) {
    return res.status(404).json({ message: 'Order not found' });
  }

  // Mock payment processing
  const paymentStatus = 'completed'; // In real app, integrate with payment gateway

  const payment = new Payment({
    orderId,
    amount,
    paymentStatus,
    receipt: `Receipt for order ${orderId}`, // Mock receipt
  });

  const createdPayment = await payment.save();
  res.status(201).json(createdPayment);
};

// @desc    Get payment history
// @route   GET /api/payments
// @access  Private
const getPayments = async (req, res) => {
  const payments = await Payment.find({}).populate({
    path: 'orderId',
    populate: {
      path: 'userId',
      select: 'name email',
    },
  });

  // Filter payments for the current user
  const userPayments = payments.filter(payment => payment.orderId.userId._id.toString() === req.user._id.toString());
  res.json(userPayments);
};

module.exports = {
  processPayment,
  getPayments,
};