const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Product ID is required']
  },
  
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Category is required']
  },
  
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [1, 'Quantity must be at least 1']
  },
  
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  
  totalAmount: {
    type: Number,
    required: true
  },
  
  order_status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  
  payment_status: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  
  payment_id: {
    type: String,
    trim: true
  },
  
  payment_method: {
    type: String,
    enum: ['card', 'upi', 'wallet', 'netbanking', 'balance'],
    required: true
  },
  
  // SMM Panel specific fields
  service_details: {
    link: {
      type: String,
      trim: true
    },
    target_quantity: {
      type: Number
    },
    delivered_quantity: {
      type: Number,
      default: 0
    }
  },
  
  delivery_status: {
    type: String,
    enum: ['not_started', 'in_progress', 'completed', 'partial'],
    default: 'not_started'
  },
  
  estimated_delivery: {
    type: String,
    trim: true
  },
  
  actual_delivery_date: {
    type: Date
  },
  
  notes: {
    type: String,
    trim: true
  },
  
  cancellation_reason: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Index for faster queries
orderSchema.index({ user_id: 1, createdAt: -1 });
orderSchema.index({ order_status: 1 });
orderSchema.index({ payment_status: 1 });

// Pre-save hook to calculate total amount
orderSchema.pre('save', function(next) {
  if (this.isModified('quantity') || this.isModified('price')) {
    this.totalAmount = this.quantity * this.price;
  }
  next();
});

// Method to mark order as completed
orderSchema.methods.completeOrder = function() {
  this.order_status = 'completed';
  this.delivery_status = 'completed';
  this.actual_delivery_date = new Date();
  return this.save();
};

// Method to cancel order
orderSchema.methods.cancelOrder = function(reason) {
  this.order_status = 'cancelled';
  this.cancellation_reason = reason;
  return this.save();
};

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;