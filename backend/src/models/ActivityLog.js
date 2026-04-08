const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
      index: true,
    },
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
    websiteUrl: {
      type: String,
      required: true,
      trim: true,
    },
    domain: {
      type: String,
      required: true,
      index: true,
    },
    startTime: {
      type: Date,
      required: true,
    },
    endTime: {
      type: Date,
      required: true,
    },
    durationSeconds: {
      type: Number,
      required: true,
      min: 0,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    referrer: {
      type: String,
      default: '',
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['NORMAL', 'PROHIBITED'],
      default: 'NORMAL',
      index: true,
    },
    eventType: {
      type: String,
      enum: [
        'WEB_VISIT',
        'TAB_SWITCH',
        'TAB_HIDDEN',
        'TAB_VISIBLE',
        'WINDOW_BLUR',
        'WINDOW_FOCUS',
        'NETWORK_REQUEST',
      ],
      default: 'WEB_VISIT',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('ActivityLog', activityLogSchema);
