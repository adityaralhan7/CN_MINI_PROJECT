const Session = require('../models/Session');
const ActivityLog = require('../models/ActivityLog');
const { evaluateCheatingScore } = require('../services/scoreEngine');
const { normalizeWebsiteUrl } = require('../utils/constants');

async function getSessionsByUsername(req, res) {
  try {
    const username = String(req.params.username || '').trim().toLowerCase();

    if (!username) {
      return res.status(400).json({ message: 'username is required' });
    }

    const sessions = await Session.find({ username }).sort({ loginTime: -1 });

    return res.status(200).json({
      username,
      totalSessions: sessions.length,
      sessions,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch user sessions', error: error.message });
  }
}

module.exports = {
  getSessionsByUsername,
  async getSessionActivitySummary(req, res) {
    try {
      const { sessionId } = req.params;

      const session = await Session.findById(sessionId);
      if (!session) {
        return res.status(404).json({ message: 'Session not found' });
      }

      const activities = await ActivityLog.find({ session: session._id }).sort({ timestamp: 1 });
      const scoreSummary = evaluateCheatingScore(activities);

      const visitedWebsites = new Set();
      const prohibitedUrls = new Set();
      let eventSwitchCount = 0;
      let previousSwitchTimestamp = null;

      const switchAwayEvents = ['TAB_SWITCH'];

      activities.forEach((activity) => {
        if (activity.domain && activity.domain !== 'exam-monitor') {
          visitedWebsites.add(activity.domain);
        }

        if (activity.status === 'PROHIBITED') {
          prohibitedUrls.add(normalizeWebsiteUrl(activity.websiteUrl));
        }

        if (switchAwayEvents.includes(activity.eventType)) {
          eventSwitchCount += 1;
        }

      });

      const tabSwitchCount = eventSwitchCount;

      return res.status(200).json({
        sessionId: session._id,
        username: session.username,
        totalActivities: activities.length,
        websitesOpenedCount: visitedWebsites.size,
        websitesOpened: Array.from(visitedWebsites),
        tabSwitchCount,
        prohibitedVisitCount: scoreSummary.prohibitedVisitCount,
        prohibitedUrls: scoreSummary.prohibitedUrls.length > 0 ? scoreSummary.prohibitedUrls : Array.from(prohibitedUrls),
        scoreSummary,
      });
    } catch (error) {
      return res.status(500).json({ message: 'Failed to fetch activity summary', error: error.message });
    }
  },
  async getSuspectUsers(req, res) {
    try {
      // Find all sessions where cheatingScore > 50
      const suspectSessions = await Session.find({ cheatingScore: { $gt: 50 } })
        .sort({ cheatingScore: -1 })
        .select('username cheatingScore riskLevel createdAt');

      // Group by username to get unique users
      const userMap = new Map();
      suspectSessions.forEach((session) => {
        if (!userMap.has(session.username)) {
          userMap.set(session.username, {
            username: session.username,
            maxScore: session.cheatingScore,
            sessionsCount: 0,
            latestRiskLevel: session.riskLevel,
            lastSessionDate: session.createdAt,
          });
        }
        const userData = userMap.get(session.username);
        userData.sessionsCount += 1;
        if (session.cheatingScore > userData.maxScore) {
          userData.maxScore = session.cheatingScore;
        }
        if (new Date(session.createdAt) > new Date(userData.lastSessionDate)) {
          userData.lastSessionDate = session.createdAt;
          userData.latestRiskLevel = session.riskLevel;
        }
      });

      const users = Array.from(userMap.values());

      return res.status(200).json({
        totalSuspects: users.length,
        users,
      });
    } catch (error) {
      return res.status(500).json({ message: 'Failed to fetch suspect users', error: error.message });
    }
  },
};

