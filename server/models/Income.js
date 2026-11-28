const mongoose = require('mongoose');

const incomeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0.01, 'Amount must be positive']
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: 200
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'salary', 'freelancing', 'business', 'investments',
      'rental', 'interest', 'dividends', 'royalties',
      'gifts', 'refunds', 'other'
    ]
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'credit_card', 'debit_card', 'bank_transfer', 'upi', 'cheque', 'other'],
    default: 'bank_transfer'
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 500
  },
  currency: {
    type: String,
    default: 'INR',
    uppercase: true,
    trim: true
  },
  isRecurring: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Compound indexes for common query patterns
incomeSchema.index({ user: 1, date: -1 });
incomeSchema.index({ user: 1, category: 1, date: -1 });

module.exports = mongoose.model('Income', incomeSchema);
