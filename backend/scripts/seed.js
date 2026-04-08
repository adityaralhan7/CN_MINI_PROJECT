require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const ActivityLog = require('../src/models/ActivityLog');
const { evaluateCheatingScore } = require('../src/services/scoreEngine');
const { PROHIBITED_DOMAINS } = require('../src/utils/constants');

const SAFE_SITES = [
  'https://examportal.edu/dashboard',
  'https://examportal.edu/questions',
  'https://docs.python.org/3/',
  'https://developer.mozilla.org/',
  'https://wikipedia.org/',
  'https://stackoverflow.com/questions',
  'https://geeksforgeeks.org/',
  'https://khanacademy.org/',
  'https://coursera.org/',
  'https://leetcode.com/',
  'https://github.com/',
  'https://medium.com/',
  'https://www.npmjs.com/',
  'https://www.mongodb.com/docs/',
  'https://react.dev/',
];

const PROHIBITED_SITES = [
  'https://chat.openai.com/',
  'https://gemini.google.com/',
];

const USERS = [
  'rahul', 'aditi', 'sneha', 'vivek', 'nisha', 'manav', 'riya', 'sumit', 'kavya', 'karan',
  'ananya', 'ishan', 'rutuja', 'arjun', 'meera', 'harshit', 'tanya', 'dev', 'pooja', 'neel',
];

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(array) {
  return array[randomInt(0, array.length - 1)];
}

function createActivities({ sessionId, userId, username, sessionStart, cheatingPattern }) {
  const activityCount = cheatingPattern ? randomInt(12, 22) : randomInt(5, 10);
  const activities = [];
  let cursor = new Date(sessionStart);

  for (let i = 0; i < activityCount; i += 1) {
    let url = pick(SAFE_SITES);

    if (cheatingPattern && Math.random() < 0.2) {
      url = pick(PROHIBITED_SITES);
    }

    const start = new Date(cursor);

    const visitDurationSeconds = cheatingPattern ? randomInt(8, 70) : randomInt(40, 220);
    const end = new Date(start.getTime() + visitDurationSeconds * 1000);

    const quickSwitchGap = cheatingPattern ? randomInt(0, 20) : randomInt(25, 90);
    const inactivityGap = cheatingPattern && Math.random() < 0.15 ? randomInt(320, 700) : 0;

    cursor = new Date(end.getTime() + (quickSwitchGap + inactivityGap) * 1000);

    const domain = new URL(url).hostname;
    const status = PROHIBITED_DOMAINS.includes(domain) ? 'PROHIBITED' : 'NORMAL';

    activities.push({
      session: sessionId,
      user: userId,
      username,
      websiteUrl: url,
      domain,
      startTime: start,
      endTime: end,
      durationSeconds: visitDurationSeconds,
      timestamp: start,
      referrer: i === 0 ? 'direct' : activities[i - 1].websiteUrl,
      ipAddress: `192.168.1.${randomInt(2, 250)}`,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      status,
    });
  }

  return activities;
}

async function runSeed() {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Session.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);

    const allUsers = await User.insertMany(
      USERS.map((username) => ({
        username,
        role: 'student',
      }))
    );

    await User.create({ username: 'admin', role: 'admin' });

    const targetSessionCount = 120;
    const sessionsToInsert = [];
    const activitiesToInsert = [];

    for (let i = 0; i < targetSessionCount; i += 1) {
      const user = pick(allUsers);
      const cheatingPattern = Math.random() < 0.45;

      const loginTime = new Date(Date.now() - randomInt(1, 20) * 24 * 60 * 60 * 1000);
      loginTime.setHours(randomInt(9, 17), randomInt(0, 59), randomInt(0, 59), 0);

      const ipAddress = `10.0.0.${randomInt(2, 240)}`;

      const sessionDoc = new Session({
        user: user._id,
        username: user.username,
        userRole: user.role,
        loginTime,
        ipAddress,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        deviceInfo: {
          browser: 'Chrome',
          os: 'Windows 10',
          deviceType: 'Desktop',
        },
      });

      const activities = createActivities({
        sessionId: sessionDoc._id,
        userId: user._id,
        username: user.username,
        sessionStart: loginTime,
        cheatingPattern,
      });

      const logoutTime = new Date(activities[activities.length - 1].endTime.getTime() + randomInt(30, 180) * 1000);
      const score = evaluateCheatingScore(activities);

      sessionDoc.logoutTime = logoutTime;
      sessionDoc.totalSessionDurationSeconds = Math.round((logoutTime.getTime() - loginTime.getTime()) / 1000);
      sessionDoc.cheatingScore = score.cheatingScore;
      sessionDoc.riskLevel = score.riskLevel;
      sessionDoc.reasons = score.reasons;
      sessionDoc.totalWebsitesVisited = score.totalWebsitesVisited;
      sessionDoc.prohibitedVisitCount = score.prohibitedVisitCount;
      sessionDoc.activityCount = score.activityCount;

      sessionsToInsert.push(sessionDoc);
      activitiesToInsert.push(...activities);
    }

    await Session.insertMany(sessionsToInsert);
    await ActivityLog.insertMany(activitiesToInsert);

    console.log('Seed completed successfully');
    console.log(`Users: ${allUsers.length + 1}`);
    console.log(`Sessions: ${sessionsToInsert.length}`);
    console.log(`Activities: ${activitiesToInsert.length}`);
  } catch (error) {
    console.error('Seed failed:', error.message);
  } finally {
    await mongoose.connection.close();
  }
}

runSeed();
