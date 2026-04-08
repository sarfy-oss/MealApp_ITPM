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

  if (!mealId || !quantity || Number(quantity) < 1) {
    return res.status(400).json({ message: 'mealId and valid quantity are required' });
  }

  const order = new Order({
    userId: req.user._id,
    mealId,
    quantity: Number(quantity),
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
    if (quantity !== undefined) {
      if (Number(quantity) < 1) {
        return res.status(400).json({ message: 'Quantity must be at least 1' });
      }
      order.quantity = Number(quantity);
    }

    if (status !== undefined) {
      order.status = status;
    }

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

// @desc    Get all orders (Admin only)
// @route   GET /api/orders/admin/all
// @access  Private/Admin
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('mealId', 'name price category')
      .populate('userId', 'name email');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching orders' });
  }
};

module.exports = {
  getOrders,
  createOrder,
  updateOrder,
  cancelOrder,
  getAllOrders,
};