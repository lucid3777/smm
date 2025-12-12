const Admin = require('../models/Admin');
const User = require('../models/User');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Product = require('../models/Product');
const Category = require('../models/Category');
const jwt = require('jsonwebtoken');

// Generate JWT Token for admin
const generateToken = (id) => {
  return jwt.sign({ id, type: 'admin' }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

// @desc    Admin login
// @route   POST /api/admin/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find admin and include password
    const admin = await Admin.findOne({ email }).select('+password');

    if (!admin) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await admin.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      token: generateToken(admin._id)
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get admin profile
// @route   GET /api/admin/profile
// @access  Private/Admin
exports.getProfile = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin._id);

    if (admin) {
      res.json({
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        createdAt: admin.createdAt
      });
    } else {
      res.status(404).json({ message: 'Admin not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update admin profile
// @route   PUT /api/admin/profile
// @access  Private/Admin
exports.updateProfile = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin._id);

    if (admin) {
      admin.name = req.body.name || admin.name;
      admin.email = req.body.email || admin.email;

      const updatedAdmin = await admin.save();

      res.json({
        _id: updatedAdmin._id,
        name: updatedAdmin.name,
        email: updatedAdmin.email
      });
    } else {
      res.status(404).json({ message: 'Admin not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Change admin password
// @route   PUT /api/admin/change-password
// @access  Private/Admin
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const admin = await Admin.findById(req.admin._id).select('+password');

    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    // Verify current password
    const isMatch = await admin.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    // Update password
    admin.password = newPassword;
    await admin.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private/Admin
exports.getDashboardStats = async (req, res) => {
  try {
    // Get counts
    const totalUsers = await User.countDocuments();
    const totalOrders = await Order.countDocuments();
    const totalProducts = await Product.countDocuments();
    const totalCategories = await Category.countDocuments();

    // Get order statistics
    const pendingOrders = await Order.countDocuments({ order_status: 'pending' });
    const processingOrders = await Order.countDocuments({ order_status: 'processing' });
    const completedOrders = await Order.countDocuments({ order_status: 'completed' });

    // Get payment statistics
    const pendingPayments = await Payment.countDocuments({ payment_status: 'pending' });
    const verifiedPayments = await Payment.countDocuments({ payment_status: 'verified' });
    const rejectedPayments = await Payment.countDocuments({ payment_status: 'rejected' });

    // Calculate total revenue (completed orders)
    const revenueData = await Order.aggregate([
      { $match: { order_status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    const totalRevenue = revenueData.length > 0 ? revenueData[0].total : 0;

    // Get recent orders
    const recentOrders = await Order.find({})
      .populate('user_id', 'name email')
      .populate('product_id', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    // Get recent payments
    const recentPayments = await Payment.find({})
      .populate('user_id', 'name email')
      .populate('order_id', 'totalAmount')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      statistics: {
        totalUsers,
        totalOrders,
        totalProducts,
        totalCategories,
        totalRevenue
      },
      orderStats: {
        pending: pendingOrders,
        processing: processingOrders,
        completed: completedOrders
      },
      paymentStats: {
        pending: pendingPayments,
        verified: verifiedPayments,
        rejected: rejectedPayments
      },
      recentOrders,
      recentPayments
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get user by ID
// @route   GET /api/admin/users/:id
// @access  Private/Admin
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      // Get user's orders
      const orders = await Order.find({ user_id: req.params.id })
        .populate('product_id', 'name')
        .sort({ createdAt: -1 });

      res.json({
        user,
        orders
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update user
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
exports.updateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;
      user.totalOrders = req.body.totalOrders ?? user.totalOrders;
      user.totalSpent = req.body.totalSpent ?? user.totalSpent;

      const updatedUser = await user.save();
      res.json(updatedUser);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      await user.deleteOne();
      res.json({ message: 'User deleted successfully' });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get all orders
// @route   GET /api/admin/orders
// @access  Private/Admin
exports.getAllOrders = async (req, res) => {
  try {
    const { status, payment_status } = req.query;

    const filter = {};
    if (status) filter.order_status = status;
    if (payment_status) filter.payment_status = payment_status;

    const orders = await Order.find(filter)
      .populate('user_id', 'name email')
      .populate('product_id', 'name')
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get order by ID
// @route   GET /api/admin/orders/:id
// @access  Private/Admin
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user_id', 'name email')
      .populate('product_id', 'name description price')
      .populate('category', 'name');

    if (order) {
      // Get payment details for this order
      const payment = await Payment.findOne({ order_id: req.params.id });

      res.json({
        order,
        payment
      });
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update order status
// @route   PUT /api/admin/orders/:id/status
// @access  Private/Admin
exports.updateOrderStatus = async (req, res) => {
  try {
    const { order_status, delivery_status, notes } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order_status) {
      order.order_status = order_status;
    }

    if (delivery_status) {
      order.delivery_status = delivery_status;
    }

    if (notes) {
      order.notes = notes;
    }

    // If completed, update delivery date and user stats
    if (order_status === 'completed') {
      order.delivery_status = 'completed';
      order.actual_delivery_date = new Date();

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
      .populate('product_id', 'name')
      .populate('category', 'name');

    res.json(populatedOrder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get all payments
// @route   GET /api/admin/payments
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
      .populate('order_id', 'totalAmount order_status')
      .sort({ createdAt: -1 });

    res.json(payments);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get payment by ID
// @route   GET /api/admin/payments/:id
// @access  Private/Admin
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

    if (payment) {
      res.json(payment);
    } else {
      res.status(404).json({ message: 'Payment not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Verify payment
// @route   PUT /api/admin/payments/:id/verify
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
      .populate('order_id', 'totalAmount order_status');

    res.json(populatedPayment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Reject payment
// @route   PUT /api/admin/payments/:id/reject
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
      .populate('order_id', 'totalAmount order_status');

    res.json(populatedPayment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};