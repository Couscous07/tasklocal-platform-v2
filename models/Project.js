const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['jardinage', 'bricolage', 'montage', 'renovation', 'entretien']
  },
  budget: {
    type: Number,
    required: true,
    min: 10
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  location: {
    address: {
      type: String,
      required: true
    },
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  photos: [String], // URLs to uploaded photos
  urgency: {
    type: String,
    enum: ['normal', 'urgent'],
    default: 'normal'
  },
  status: {
    type: String,
    enum: ['open', 'in_progress', 'completed', 'cancelled', 'disputed'],
    default: 'open'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  applications: [{
    prestataire: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    message: String,
    price: Number,
    appliedAt: {
      type: Date,
      default: Date.now
    }
  }],
  insurance: {
    type: Boolean,
    default: false
  },
  depositRequired: {
    type: Boolean,
    default: false
  },
  depositAmount: Number,
  depositPaid: {
    type: Boolean,
    default: false
  },
  finalPrice: Number,
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded'],
    default: 'pending'
  },
  stripePaymentIntentId: String,
  timeline: [{
    status: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    note: String
  }],
  reviews: [{
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rating: {
      quality: { type: Number, min: 1, max: 5 },
      punctuality: { type: Number, min: 1, max: 5 },
      communication: { type: Number, min: 1, max: 5 }
    },
    comment: String,
    tip: { type: Number, default: 0 },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  dispute: {
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String,
    status: {
      type: String,
      enum: ['open', 'resolved', 'escalated'],
      default: 'open'
    },
    resolution: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update updatedAt on save
projectSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Add timeline entry method
projectSchema.methods.addTimelineEntry = function(status, note = '') {
  this.timeline.push({
    status,
    note,
    timestamp: new Date()
  });
};

module.exports = mongoose.model('Project', projectSchema);