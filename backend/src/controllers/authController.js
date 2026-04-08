const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Session = require('../models/Session');
const ActivityLog = require('../models/ActivityLog');
const { evaluateCheatingScore } = require('../services/scoreEngine');
const { getClientIp, getDeviceInfo } = require('../utils/requestContext');
const { emitAdminChannel, emitSessionChannel } = require('../utils/socketEvents');

const ALLOWED_ROLES = ['student', 'invigilator', 'examiner', 'admin'];

async function login(req, res) {
  try {
    const { username, role } = req.body;

    if (!username || !String(username).trim()) {
      return res.status(400).json({ message: 'username is required' });
    }

    const normalizedUsername = String(username).trim().toLowerCase();
    const resolvedRole = normalizedUsername === 'admin'
      ? 'admin'
      : ALLOWED_ROLES.includes(role)
        ? role
        : 'student';

    let user = await User.findOne({ username: normalizedUsername });
    if (!user) {
      user = await User.create({ username: normalizedUsername, role: resolvedRole });
    }

    const userAgent = req.headers['user-agent'] || 'unknown';
    const ipAddress = getClientIp(req);
    const deviceInfo = getDeviceInfo(userAgent);

    const session = await Session.create({
      user: user._id,
      username: user.username,
      userRole: user.role,
      loginTime: new Date(),
      ipAddress,
      userAgent,
      deviceInfo,
    });

    const io = req.app.get('io');
    emitAdminChannel(io, 'session_started', {
      sessionId: session._id.toString(),
      username: user.username,
      role: user.role,
      loginTime: session.loginTime,
    });

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        username: user.username,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    return res.status(201).json({
      message: 'Login successful, monitoring session started',
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
      },
      session: {
        id: session._id,
        loginTime: session.loginTime,
        ipAddress: session.ipAddress,
        deviceInfo: session.deviceInfo,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Login failed', error: error.message });
  }
}

async function logout(req, res) {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ message: 'sessionId is required' });
    }

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.logoutTime) {
      return res.status(400).json({ message: 'Session already ended' });
    }

    session.logoutTime = new Date();
    session.totalSessionDurationSeconds = Math.max(
      0,
      Math.round((session.logoutTime.getTime() - session.loginTime.getTime()) / 1000)
    );

    const activityLogs = await ActivityLog.find({ session: session._id }).sort({ startTime: 1 });
    const scoreResult = evaluateCheatingScore(activityLogs);

    session.cheatingScore = scoreResult.cheatingScore;
    session.riskLevel = scoreResult.riskLevel;
    session.reasons = scoreResult.reasons;
    session.totalWebsitesVisited = scoreResult.totalWebsitesVisited;
    session.activityCount = scoreResult.activityCount;
    session.prohibitedVisitCount = scoreResult.prohibitedVisitCount;

    await session.save();

    const io = req.app.get('io');
    emitSessionChannel(io, session._id.toString(), 'session_finalized', {
      sessionId: session._id.toString(),
      cheatingScore: session.cheatingScore,
      riskLevel: session.riskLevel,
      reasons: session.reasons,
      scoreSummary: scoreResult,
    });
    emitAdminChannel(io, 'session_finalized', {
      sessionId: session._id.toString(),
      username: session.username,
      cheatingScore: session.cheatingScore,
      riskLevel: session.riskLevel,
    });

    return res.status(200).json({
      message: 'Logout successful, session finalized',
      session: {
        id: session._id,
        loginTime: session.loginTime,
        logoutTime: session.logoutTime,
        totalSessionDurationSeconds: session.totalSessionDurationSeconds,
        cheatingScore: session.cheatingScore,
        riskLevel: session.riskLevel,
        reasons: session.reasons,
        scoreSummary: scoreResult,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Logout failed', error: error.message });
  }
}

module.exports = {
  login,
  logout,
};
