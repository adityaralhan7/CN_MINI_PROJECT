const ActivityLog = require('../models/ActivityLog');
const Session = require('../models/Session');
const { isProhibitedHostname, normalizeWebsiteUrl } = require('../utils/constants');
const { getHostname } = require('../services/scoreEngine');
const { getClientIp } = require('../utils/requestContext');
const { emitAdminChannel, emitSessionChannel } = require('../utils/socketEvents');

const DEDUPE_WINDOW_MS = 10000;

async function createOrMergeActivityLog({
  session,
  websiteUrl,
  domain,
  start,
  end,
  timestamp,
  referrer,
  ipAddress,
  userAgent,
  status,
  eventType,
}) {
  const normalizedWebsiteUrl = normalizeWebsiteUrl(websiteUrl);
  const shouldDedupe = eventType === 'WEB_VISIT' || eventType === 'NETWORK_REQUEST';

  if (shouldDedupe) {
    const recentActivity = await ActivityLog.findOne({
      session: session._id,
      domain,
      eventType,
      startTime: { $gte: new Date(start.getTime() - DEDUPE_WINDOW_MS) },
    }).sort({ endTime: -1 });

    if (recentActivity) {
      const recentEndTime = new Date(recentActivity.endTime).getTime();
      const gapMs = start.getTime() - recentEndTime;

      if (gapMs >= -1000 && gapMs <= DEDUPE_WINDOW_MS) {
        recentActivity.websiteUrl = normalizedWebsiteUrl;
        recentActivity.domain = domain;
        recentActivity.endTime = new Date(Math.max(recentEndTime, end.getTime()));
        recentActivity.durationSeconds = Math.max(
          0,
          Math.round((recentActivity.endTime.getTime() - new Date(recentActivity.startTime).getTime()) / 1000)
        );
        recentActivity.timestamp = timestamp ? new Date(timestamp) : new Date();
        recentActivity.referrer = referrer;
        recentActivity.ipAddress = ipAddress;
        recentActivity.userAgent = userAgent;
        recentActivity.status = status;

        await recentActivity.save();
        return recentActivity;
      }
    }
  }

  return ActivityLog.create({
    session: session._id,
    user: session.user,
    username: session.username,
    websiteUrl: normalizedWebsiteUrl,
    domain,
    startTime: start,
    endTime: end,
    durationSeconds: Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000)),
    timestamp: timestamp ? new Date(timestamp) : new Date(),
    referrer,
    ipAddress,
    userAgent,
    status,
    eventType,
  });
}

async function logActivity(req, res) {
  try {
    const {
      sessionId,
      websiteUrl,
      startTime,
      endTime,
      timestamp,
      referrer = '',
      eventType = 'WEB_VISIT',
    } = req.body;

    if (!sessionId || !startTime || !endTime) {
      return res.status(400).json({
        message: 'sessionId, startTime and endTime are required',
      });
    }

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({ message: 'Invalid startTime or endTime' });
    }

    const normalizedWebsiteUrl = normalizeWebsiteUrl(websiteUrl || 'app://exam-monitor');
    const domain = getHostname(normalizedWebsiteUrl);
    const status = isProhibitedHostname(domain) ? 'PROHIBITED' : 'NORMAL';

    const activity = await createOrMergeActivityLog({
      session,
      websiteUrl: normalizedWebsiteUrl,
      domain,
      start,
      end,
      timestamp,
      referrer,
      ipAddress: getClientIp(req),
      userAgent: req.headers['user-agent'] || 'unknown',
      status,
      eventType,
    });

    const io = req.app.get('io');
    const activityPayload = {
      id: activity._id.toString(),
      sessionId: session._id.toString(),
      username: session.username,
      websiteUrl: activity.websiteUrl,
      status: activity.status,
      eventType: activity.eventType,
      timestamp: activity.timestamp,
      durationSeconds: activity.durationSeconds,
    };

    emitSessionChannel(io, session._id.toString(), 'activity_logged', activityPayload);
    emitAdminChannel(io, 'activity_logged', activityPayload);

    return res.status(201).json({
      message: 'Activity logged',
      activity: {
        id: activity._id,
        websiteUrl: activity.websiteUrl,
        domain: activity.domain,
        status: activity.status,
        eventType: activity.eventType,
        startTime: activity.startTime,
        endTime: activity.endTime,
        durationSeconds: activity.durationSeconds,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to log activity', error: error.message });
  }
}

async function logNetworkActivityAuto(req, res) {
  try {
    const {
      websiteUrl,
      startTime,
      endTime,
      timestamp,
      referrer = 'network-proxy',
      username,
    } = req.body;

    if (!websiteUrl || !startTime || !endTime) {
      return res.status(400).json({
        message: 'websiteUrl, startTime and endTime are required',
      });
    }

    const sessionFilter = {
      userRole: 'student',
      logoutTime: { $exists: false },
    };

    if (username) {
      sessionFilter.username = String(username).trim();
    }

    const session = await Session.findOne(sessionFilter).sort({ loginTime: -1 });
    if (!session) {
      return res.status(404).json({ message: 'No active student session found for auto network logging' });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({ message: 'Invalid startTime or endTime' });
    }

    const domain = getHostname(websiteUrl);
    const status = isProhibitedHostname(domain) ? 'PROHIBITED' : 'NORMAL';

    const activity = await createOrMergeActivityLog({
      session,
      websiteUrl,
      domain,
      start,
      end,
      timestamp,
      referrer,
      ipAddress: getClientIp(req),
      userAgent: req.headers['user-agent'] || 'network-agent',
      status,
      eventType: 'NETWORK_REQUEST',
    });

    const io = req.app.get('io');
    const activityPayload = {
      id: activity._id.toString(),
      sessionId: session._id.toString(),
      username: session.username,
      websiteUrl: activity.websiteUrl,
      status: activity.status,
      eventType: activity.eventType,
      timestamp: activity.timestamp,
      durationSeconds: activity.durationSeconds,
    };

    emitSessionChannel(io, session._id.toString(), 'activity_logged', activityPayload);
    emitAdminChannel(io, 'activity_logged', activityPayload);

    return res.status(201).json({
      message: 'Network activity auto-logged',
      sessionId: session._id,
      username: session.username,
      activityId: activity._id,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to auto-log network activity', error: error.message });
  }
}

module.exports = {
  logActivity,
  logNetworkActivityAuto,
};
