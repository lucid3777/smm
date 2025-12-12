const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
exports.createOrder = async (req, res) => {
  try {
    const {
      product_id,
      quantity,
      payment_method,
      service_details,
      estimated_delivery
    } = req.body;

    // Get product
    const product = await Product.findById(product_id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check stock
    if (product.stock < quantity) {
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    // Calculate price
    const price = product.price;
    const totalAmount = price * quantity;

    // Create order
    const order = await Order.create({
      user_id: req.user._id,
      product_id,
      category: product.category,
      quantity,
      price,
      totalAmount,
      payment_method,
      service_details,
      estimated_delivery
    });

    // Update product stock
    product.stock -= quantity;
    await product.save();

    const populatedOrder = await Order.findById(order._id)
      .populate('user_id', 'name email')
      .populate('product_id', 'name description image')
      .populate('category', 'name');

    res.status(201).json(populatedOrder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/my-orders
// @access  Private
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user_id: req.user._id })
      .populate('product_id', 'name description image')
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user_id', 'name email')
      .populate('product_id', 'name description image price')
      .populate('category', 'name');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if order belongs to user
    if (order.user_id._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private
exports.cancelOrder = async (req, res) => {
  try {
    const { cancellation_reason } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if order belongs to user
    if (order.user_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this order' });
    }

    // Check if order can be cancelled
    if (order.order_status === 'completed' || order.order_status === 'cancelled') {
      return res.status(400).json({ message: 'Order cannot be cancelled' });
    }

    // Restore product stock
    const product = await Product.findById(order.product_id);
    if (product) {
      product.stock += order.quantity;
      await product.save();
    }

    order.order_status = 'cancelled';
    order.cancellation_reason = cancellation_reason;

    const updatedOrder = await order.save();

    res.json(updatedOrder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private/Admin
exports.getAllOrders = async (req, res) => {
  try {
    const { status, payment_status, delivery_status } = req.query;

    const filter = {};
    if (status) filter.order_status = status;
    if (payment_status) filter.payment_status = payment_status;
    if (delivery_status) filter.delivery_status = delivery_status;

    const orders = await Order.find(filter)
      .populate('user_id', 'name email')
      .populate('product_id', 'name description image')
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
exports.updateOrderStatus = async (req, res) => {
  try {
    const { order_status } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.order_status = order_status;

    // If completed, update delivery status and date
    if (order_status === 'completed') {
      order.delivery_status = 'completed';
      order.actual_delivery_date = new Date();

      // Update user's totalOrders and totalSpent
      const user = await User.findById(order.user_id);
      if (user) {
        user.totalOrders += 1;
        user.totalSpent += order.totalAmount;
        await user.save();
      }
    }

    const updatedOrder = await order.save();

    const populatedOrder = await Order.findById(updatedOrder._id)
      .populate('user_id', 'name email')
      .populate('product_id', 'name description image')
      .populate('category', 'name');

    res.json(populatedOrder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update payment status
// @route   PUT /api/orders/:id/payment-status
// @access  Private/Admin
exports.updatePaymentStatus = async (req, res) => {
  try {
    const { payment_status } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.payment_status = payment_status;

    const updatedOrder = await order.save();

    const populatedOrder = await Order.findById(updatedOrder._id)
      .populate('user_id', 'name email')
      .populate('product_id', 'name description image')
      .populate('category', 'name');

    res.json(populatedOrder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update delivery status
// @route   PUT /api/orders/:id/delivery
// @access  Private/Admin
exports.updateDeliveryStatus = async (req, res) => {
  try {
    const { delivery_status, delivered_quantity, notes } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.delivery_status = delivery_status;

    if (delivered_quantity !== undefined) {
      order.service_details.delivered_quantity = delivered_quantity;
    }

    if (notes) {
      order.notes = notes;
    }

    if (delivery_status === 'completed') {
      order.actual_delivery_date = new Date();
    }

    const updatedOrder = await order.save();

    const populatedOrder = await Order.findById(updatedOrder._id)
      .populate('user_id', 'name email')
      .populate('product_id', 'name description image')
      .populate('category', 'name');

    res.json(populatedOrder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};