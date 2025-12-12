const Payment = require('../models/Payment');
const Order = require('../models/Order');

// @desc    Create new payment
// @route   POST /api/payments
// @access  Private
exports.createPayment = async (req, res) => {
  try {
    const {
      order_id,
      amount,
      upi_reference_number,
      payment_screenshot
    } = req.body;

    // Check if order exists
    const order = await Order.findById(order_id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if order belongs to user
    if (order.user_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Check if payment already exists for this order
    const existingPayment = await Payment.findOne({ order_id });
    if (existingPayment) {
      return res.status(400).json({ message: 'Payment already submitted for this order' });
    }

    // Verify amount matches order total
    if (amount !== order.totalAmount) {
      return res.status(400).json({ message: 'Payment amount does not match order total' });
    }

    // Create payment
    const payment = await Payment.create({
      user_id: req.user._id,
      order_id,
      amount,
      upi_reference_number,
      payment_screenshot
    });

    // Update order payment_id
    order.payment_id = payment._id;
    await order.save();

    const populatedPayment = await Payment.findById(payment._id)
      .populate('user_id', 'name email')
      .populate('order_id', 'totalAmount order_status');

    res.status(201).json(populatedPayment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get logged in user payments
// @route   GET /api/payments/my-payments
// @access  Private
exports.getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ user_id: req.user._id })
      .populate('order_id', 'totalAmount order_status product_id')
      .populate({
        path: 'order_id',
        populate: {
          path: 'product_id',
          select: 'name'
        }
      })
      .sort({ createdAt: -1 });

    res.json(payments);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get payment by ID
// @route   GET /api/payments/:id
// @access  Private
exports.getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('user_id', 'name email')
      .populate('order_id', 'totalAmount order_status product_id')
      .populate({
        path: 'order_id',
        populate: {
          path: 'product_id',
          select: 'name description'
        }
      });

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    // Check if payment belongs to user
    if (payment.user_id._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this payment' });
    }

    res.json(payment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get all payments
// @route   GET /api/payments
// @access  Private/Admin
exports.getAllPayments = async (req, res) => {
  try {
    const { payment_status } = req.query;

    const filter = {};
    if (payment_status) {
      filter.payment_status = payment_status;
    }

    const payments = await Payment.find(filter)
      .populate('user_id', 'name email')
      .populate('order_id', 'totalAmount order_status product_id')
      .populate({
        path: 'order_id',
        populate: {
          path: 'product_id',
          select: 'name'
        }
      })
      .sort({ createdAt: -1 });

    res.json(payments);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Verify payment
// @route   PUT /api/payments/:id/verify
// @access  Private/Admin
exports.verifyPayment = async (req, res) => {
  try {
    const { admin_notes } = req.body;

    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (payment.payment_status !== 'pending') {
      return res.status(400).json({ message: 'Payment has already been processed' });
    }

    // Update payment status
    payment.payment_status = 'verified';
    payment.verified_by_admin = true;
    payment.admin_notes = admin_notes;

    await payment.save();

    // Update order payment status
    const order = await Order.findById(payment.order_id);
    if (order) {
      order.payment_status = 'paid';
      order.order_status = 'processing';
      await order.save();
    }

    const populatedPayment = await Payment.findById(payment._id)
      .populate('user_id', 'name email')
      .populate('order_id', 'totalAmount order_status product_id')
      .populate({
        path: 'order_id',
        populate: {
          path: 'product_id',
          select: 'name'
        }
      });

    res.json(populatedPayment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Reject payment
// @route   PUT /api/payments/:id/reject
// @access  Private/Admin
exports.rejectPayment = async (req, res) => {
  try {
    const { rejection_reason } = req.body;

    if (!rejection_reason) {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }

    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (payment.payment_status !== 'pending') {
      return res.status(400).json({ message: 'Payment has already been processed' });
    }

    // Update payment status
    payment.payment_status = 'rejected';
    payment.verified_by_admin = true;
    payment.rejection_reason = rejection_reason;

    await payment.save();

    // Update order payment status
    const order = await Order.findById(payment.order_id);
    if (order) {
      order.payment_status = 'failed';
      await order.save();
    }

    const populatedPayment = await Payment.findById(payment._id)
      .populate('user_id', 'name email')
      .populate('order_id', 'totalAmount order_status product_id')
      .populate({
        path: 'order_id',
        populate: {
          path: 'product_id',
          select: 'name'
        }
      });

    res.json(populatedPayment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};