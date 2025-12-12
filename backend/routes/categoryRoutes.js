const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { adminProtect } = require('../middleware/auth');

// Public routes
router.get('/', categoryController.getAllCategories);
router.get('/:id', categoryController.getCategoryById);

// Admin routes
router.post('/', adminProtect, categoryController.createCategory);
router.put('/:id', adminProtect, categoryController.updateCategory);
router.delete('/:id', adminProtect, categoryController.deleteCategory);

module.exports = router;