const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    username: {
      type: String,
      required: true,
      index: true,
    },
    userRole: {
      type: String,
      enum: ['student', 'invigilator', 'examiner', 'admin'],
      default: 'student',
    },
    loginTime: {
      type: Date,
      required: true,
      default: Date.now,
    },
    logoutTime: {
      type: Date,
    },
    totalSessionDurationSeconds: {
      type: Number,
      default: 0,
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
    deviceInfo: {
      browser: { type: String, default: 'Unknown' },
      os: { type: String, default: 'Unknown' },
      deviceType: { type: String, default: 'Desktop' },
    },
    cheatingScore: {
      type: Number,
      default: 0,
    },
    riskLevel: {
      type: String,
      enum: ['SAFE', 'MEDIUM', 'HIGH'],
      default: 'SAFE',
    },
    reasons: {
      type: [String],
      default: [],
    },
    totalWebsitesVisited: {
      type: Number,
      default: 0,
    },
    activityCount: {
      type: Number,
      default: 0,
    },
    prohibitedVisitCount: {
      type: Number,
      default: 0,
    },
    exam: {
      submitted: {
        type: Boolean,
        default: false,
      },
      submittedAt: {
        type: Date,
      },
      score: {
        type: Number,
        default: 0,
      },
      totalQuestions: {
        type: Number,
        default: 0,
      },
      answers: {
        type: [
          {
            questionId: { type: String, required: true },
            question: { type: String, required: true },
            selectedOption: { type: String, default: '' },
            correctOption: { type: String, required: true },
            isCorrect: { type: Boolean, required: true },
          },
        ],
        default: [],
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Session', sessionSchema);
