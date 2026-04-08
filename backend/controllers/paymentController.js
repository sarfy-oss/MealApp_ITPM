const Payment = require('../models/Payment');
const Order = require('../models/Order');

// @desc    Process payment
// @route   POST /api/payments
// @access  Private
const processPayment = async (req, res) => {
  const { orderId } = req.body;

  if (!orderId) {
    return res.status(400).json({ message: 'orderId is required' });
  }

  const order = await Order.findById(orderId).populate('mealId', 'name price');

  if (!order || order.userId.toString() !== req.user._id.toString()) {
    return res.status(404).json({ message: 'Order not found' });
  }

  if (!order.mealId || typeof order.mealId.price !== 'number') {
    return res.status(400).json({ message: 'Unable to calculate bill for this order' });
  }

  const calculatedAmount = Number(order.quantity) * Number(order.mealId.price);

  // Mock payment processing
  const paymentStatus = 'completed'; // In real app, integrate with payment gateway

  const receiptText = [
    `Digital Receipt`,
    `Order: ${order._id}`,
    `Meal: ${order.mealId.name}`,
    `Quantity: ${order.quantity}`,
    `Amount: $${calculatedAmount.toFixed(2)}`,
    `Status: ${paymentStatus}`,
    `Paid At: ${new Date().toISOString()}`,
  ].join(' | ');

  const payment = new Payment({
    orderId,
    amount: calculatedAmount,
    paymentStatus,
    receipt: receiptText,
  });

  const createdPayment = await payment.save();
  res.status(201).json(createdPayment);
};

// @desc    Get payment history
// @route   GET /api/payments
// @access  Private
const getPayments = async (req, res) => {
  const userOrders = await Order.find({ userId: req.user._id }).select('_id');
  const orderIds = userOrders.map((order) => order._id);

  const payments = await Payment.find({ orderId: { $in: orderIds } })
    .populate({
      path: 'orderId',
      populate: {
        path: 'mealId',
        select: 'name price',
      },
    })
    .sort({ createdAt: -1 });

  res.json(payments);
};

// @desc    Update payment status
// @route   PUT /api/payments/:id/status
// @access  Private
const updatePaymentStatus = async (req, res) => {
  const { paymentStatus } = req.body;

  if (!['pending', 'completed', 'failed'].includes(paymentStatus)) {
    return res.status(400).json({ message: 'Invalid payment status' });
  }

  const payment = await Payment.findById(req.params.id).populate('orderId');
  if (!payment || !payment.orderId) {
    return res.status(404).json({ message: 'Payment not found' });
  }

  if (payment.orderId.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  payment.paymentStatus = paymentStatus;
  await payment.save();
  res.json(payment);
};

// @desc    Get all payments (Admin only)
// @route   GET /api/payments/admin/all
// @access  Private/Admin
const getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate({
        path: 'orderId',
        populate: [
          {
            path: 'mealId',
            select: 'name price category',
          },
          {
            path: 'userId',
            select: 'name email',
          },
        ],
      })
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching payments' });
  }
};

module.exports = {
  processPayment,
  getPayments,
  updatePaymentStatus,
  getAllPayments,
};