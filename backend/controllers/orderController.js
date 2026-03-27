const Order = require('../models/Order');
const QRCode = require('qrcode');

// @desc    Get user orders
// @route   GET /api/orders
// @access  Private
const getOrders = async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).populate('mealId');
  res.json(orders);
};

// @desc    Place an order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
  const { mealId, quantity } = req.body;

  const order = new Order({
    userId: req.user._id,
    mealId,
    quantity,
  });

  const createdOrder = await order.save();

  // Generate QR code
  const qrCodeData = `Order ID: ${createdOrder._id}, Meal: ${mealId}, Quantity: ${quantity}`;
  const qrCode = await QRCode.toDataURL(qrCodeData);
  createdOrder.qrCode = qrCode;
  await createdOrder.save();

  res.status(201).json(createdOrder);
};

// @desc    Update an order
// @route   PUT /api/orders/:id
// @access  Private
const updateOrder = async (req, res) => {
  const { quantity, status } = req.body;

  const order = await Order.findById(req.params.id);

  if (order && order.userId.toString() === req.user._id.toString()) {
    order.quantity = quantity;
    order.status = status;

    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } else {
    res.status(404).json({ message: 'Order not found' });
  }
};

// @desc    Cancel an order
// @route   DELETE /api/orders/:id
// @access  Private
const cancelOrder = async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (order && order.userId.toString() === req.user._id.toString()) {
    order.status = 'cancelled';
    await order.save();
    res.json({ message: 'Order cancelled' });
  } else {
    res.status(404).json({ message: 'Order not found' });
  }
};

module.exports = {
  getOrders,
  createOrder,
  updateOrder,
  cancelOrder,
};