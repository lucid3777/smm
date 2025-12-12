const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { adminProtect } = require('../middleware/auth');

// Admin authentication
router.post('/login', adminController.login);

// Protected admin routes
router.get('/profile', adminProtect, adminController.getProfile);
router.put('/profile', adminProtect, adminController.updateProfile);
router.put('/change-password', adminProtect, adminController.changePassword);

// Dashboard & Statistics
router.get('/dashboard', adminProtect, adminController.getDashboardStats);

// User management
router.get('/users', adminProtect, adminController.getAllUsers);
router.get('/users/:id', adminProtect, adminController.getUserById);
router.put('/users/:id', adminProtect, adminController.updateUser);
router.delete('/users/:id', adminProtect, adminController.deleteUser);

// Order management
router.get('/orders', adminProtect, adminController.getAllOrders);
router.get('/orders/:id', adminProtect, adminController.getOrderById);
router.put('/orders/:id/status', adminProtect, adminController.updateOrderStatus);

// Payment management
router.get('/payments', adminProtect, adminController.getAllPayments);
router.get('/payments/:id', adminProtect, adminController.getPaymentById);
router.put('/payments/:id/verify', adminProtect, adminController.verifyPayment);
router.put('/payments/:id/reject', adminProtect, adminController.rejectPayment);

module.exports = router;