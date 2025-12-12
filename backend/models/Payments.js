const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  
  order_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: [true, 'Order ID is required']
  },
  
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount cannot be negative']
  },
  
  payment_method: {
    type: String,
    default: 'upi',
    enum: ['upi']
  },
  
  // UPI Details submitted by user
  upi_reference_number: {
    type: String,
    required: [true, 'UPI reference number is required'],
    trim: true
  },
  
  payment_screenshot: {
    type: String,
    required: [true, 'Payment screenshot is required'],
    trim: true
  },
  
  // Payment Status
  payment_status: {
    type: String,
    enum: ['pending', 'verified', 'rejected', 'refunded'],
    default: 'pending'
  },
  
  // Admin Verification
  verified_by_admin: {
    type: Boolean,
    default: false
  },
  
  admin_notes: {
    type: String,
    trim: true
  },
  
  rejection_reason: {
    type: String,
    trim: true
  },
  
  payment_date: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for faster queries
paymentSchema.index({ user_id: 1, createdAt: -1 });
paymentSchema.index({ order_id: 1 });
paymentSchema.index({ payment_status: 1 });
paymentSchema.index({ upi_reference_number: 1 });

// Method to verify payment
paymentSchema.methods.verifyPayment = function(notes) {
  this.payment_status = 'verified';
  this.verified_by_admin = true;
  this.admin_notes = notes;
  return this.save();
};

// Method to reject payment
paymentSchema.methods.rejectPayment = function(reason) {
  this.payment_status = 'rejected';
  this.verified_by_admin = true;
  this.rejection_reason = reason;
  return this.save();
};

const Payment = mongoose.model('Payment', paymentSchema);

module.exports = Payment;