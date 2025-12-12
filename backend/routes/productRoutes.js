const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { protect, adminProtect } = require('../middleware/auth');

// Public routes
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);
router.get('/category/:categoryId', productController.getProductsByCategory);

// User routes (protected)
router.post('/:id/review', protect, productController.addReview);
router.delete('/:id/review/:reviewId', protect, productController.deleteReview);

// Admin routes
router.post('/', adminProtect, productController.createProduct);
router.put('/:id', adminProtect, productController.updateProduct);
router.delete('/:id', adminProtect, productController.deleteProduct);
router.put('/:id/stock', adminProtect, productController.updateStock);

module.exports = router;