const mongoose = require('mongoose');

const authorApplicationSchema = new mongoose.Schema({
  // Applicant (may or may not be a registered user)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },

  // Personal Info
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
  },
  phone: {
    type: String,
    trim: true,
  },

  // Academic Details
  qualification: {
    type: String,
    required: [true, 'Qualification is required'],
    trim: true,
  },
  specialization: {
    type: String,
    trim: true,
  },
  institution: {
    type: String,
    trim: true,
  },
  experience: {
    type: String,
    required: [true, 'Experience is required'],
    trim: true,
  },

  // Portfolio / Previous Work
  portfolio: {
    type: String,
    trim: true,
  },
  previousPublications: {
    type: String,
    trim: true,
  },

  // Document Upload
  documentPath: {
    type: String, // path to uploaded document (CV, certificate, etc.)
  },
  documentOriginalName: {
    type: String,
  },

  // Application Status
  status: {
    type: String,
    enum: ['pending', 'under_review', 'approved', 'rejected'],
    default: 'pending',
  },

  // Admin Review
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  reviewedAt: {
    type: Date,
  },
  adminNotes: {
    type: String,
    trim: true,
  },
  rejectionReason: {
    type: String,
    trim: true,
  },

  submittedAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

authorApplicationSchema.index({ status: 1, submittedAt: -1 });
authorApplicationSchema.index({ email: 1 });

module.exports = mongoose.model('AuthorApplication', authorApplicationSchema);
