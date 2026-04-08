const Session = require('../models/Session');
const ActivityLog = require('../models/ActivityLog');
const { evaluateCheatingScore } = require('../services/scoreEngine');

async function getSessionTimeline(req, res) {
  try {
    const { id } = req.params;

    const session = await Session.findById(id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const activities = await ActivityLog.find({ session: session._id }).sort({ timestamp: 1 });
    const scoreSummary = evaluateCheatingScore(activities);

    const timeline = [
      {
        type: 'LOGIN',
        timestamp: session.loginTime,
        details: {
          username: session.username,
          ipAddress: session.ipAddress,
          deviceInfo: session.deviceInfo,
        },
      },
      ...activities.map((activity) => ({
        type: 'ACTIVITY',
        timestamp: activity.timestamp,
        details: {
          websiteUrl: activity.websiteUrl,
          domain: activity.domain,
          status: activity.status,
          eventType: activity.eventType,
          startTime: activity.startTime,
          endTime: activity.endTime,
          durationSeconds: activity.durationSeconds,
          referrer: activity.referrer,
        },
      })),
    ];

    if (session.logoutTime) {
      timeline.push({
        type: 'LOGOUT',
        timestamp: session.logoutTime,
        details: {
          totalSessionDurationSeconds: session.totalSessionDurationSeconds,
          cheatingScore: session.cheatingScore,
          riskLevel: session.riskLevel,
        },
      });
    }

    timeline.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    return res.status(200).json({
      session,
      timeline,
      activityCount: activities.length,
      scoreSummary,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch timeline', error: error.message });
  }
}

module.exports = {
  getSessionTimeline,
};
