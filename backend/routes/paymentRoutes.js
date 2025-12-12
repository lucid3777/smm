const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { protect, adminProtect } = require('../middleware/auth');

// User routes (protected)
router.post('/', protect, paymentController.createPayment);
router.get('/my-payments', protect, paymentController.getMyPayments);
router.get('/:id', protect, paymentController.getPaymentById);

// Admin routes
router.get('/', adminProtect, paymentController.getAllPayments);
router.put('/:id/verify', adminProtect, paymentController.verifyPayment);
router.put('/:id/reject', adminProtect, paymentController.rejectPayment);

module.exports = router;