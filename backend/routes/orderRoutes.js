const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { protect, adminProtect } = require('../middleware/auth');

// User routes (protected)
router.post('/', protect, orderController.createOrder);
router.get('/my-orders', protect, orderController.getMyOrders);
router.get('/:id', protect, orderController.getOrderById);
router.put('/:id/cancel', protect, orderController.cancelOrder);

// Admin routes
router.get('/', adminProtect, orderController.getAllOrders);
router.put('/:id/status', adminProtect, orderController.updateOrderStatus);
router.put('/:id/payment-status', adminProtect, orderController.updatePaymentStatus);
router.put('/:id/delivery', adminProtect, orderController.updateDeliveryStatus);

module.exports = router;