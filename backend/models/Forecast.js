const mongoose = require('mongoose');

const forecastItemSchema = new mongoose.Schema({
  position: {
    type: String,
    required: true,
    trim: true
  },
  currentCount: {
    type: Number,
    required: true,
    min: 0
  },
  forecastCount: {
    type: Number,
    required: true,
    min: 0
  },
  salaryBudget: {
    type: Number,
    required: true,
    min: 0
  },
  justification: {
    type: String,
    trim: true
  }
});

const forecastSchema = new mongoose.Schema({
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true
  },
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  period: {
    year: {
      type: Number,
      required: true
    },
    quarter: {
      type: Number,
      required: true,
      min: 1,
      max: 4
    }
  },
  items: [forecastItemSchema],
  status: {
    type: String,
    enum: ['draft', 'submitted', 'reviewed', 'approved', 'rejected'],
    default: 'draft'
  },
  totalBudget: {
    type: Number,
    default: 0
  },
  comments: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    message: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  submittedAt: Date,
  reviewedAt: Date,
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

forecastSchema.pre('save', function(next) {
  this.totalBudget = this.items.reduce((total, item) => total + item.salaryBudget, 0);
  next();
});

module.exports = mongoose.model('Forecast', forecastSchema);
