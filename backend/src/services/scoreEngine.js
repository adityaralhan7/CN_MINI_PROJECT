const {
  isProhibitedHostname,
  normalizeHostname,
  normalizeWebsiteUrl,
} = require('../utils/constants');

const SCORE_DEDUPE_WINDOW_MS = 10000;

function getHostname(inputUrl) {
  try {
    return normalizeHostname(new URL(inputUrl).hostname);
  } catch (error) {
    return normalizeHostname(inputUrl);
  }
}

function collapseDuplicateLogs(activityLogs) {
  const sortedLogs = [...activityLogs].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  const dedupedLogs = [];

  sortedLogs.forEach((log) => {
    const currentLog = {
      ...log,
      websiteUrl: normalizeWebsiteUrl(log.websiteUrl),
    };

    const previousLog = dedupedLogs[dedupedLogs.length - 1];
    if (!previousLog) {
      dedupedLogs.push(currentLog);
      return;
    }

    const previousHostname = getHostname(previousLog.websiteUrl);
    const currentHostname = getHostname(currentLog.websiteUrl);
    const previousEnd = new Date(previousLog.endTime).getTime();
    const currentStart = new Date(currentLog.startTime).getTime();
    const gapSeconds = (currentStart - previousEnd) / 1000;

    if (previousHostname === currentHostname && gapSeconds >= 0 && gapSeconds <= SCORE_DEDUPE_WINDOW_MS / 1000) {
      previousLog.endTime = new Date(Math.max(previousEnd, new Date(currentLog.endTime).getTime()));
      previousLog.durationSeconds = Math.max(
        0,
        Math.round((new Date(previousLog.endTime).getTime() - new Date(previousLog.startTime).getTime()) / 1000)
      );
      previousLog.timestamp = new Date(
        Math.max(
          new Date(previousLog.timestamp).getTime(),
          new Date(currentLog.timestamp || currentLog.endTime).getTime()
        )
      );
      previousLog.status =
        previousLog.status === 'PROHIBITED' || currentLog.status === 'PROHIBITED'
          ? 'PROHIBITED'
          : previousLog.status;
      return;
    }

    dedupedLogs.push(currentLog);
  });

  return dedupedLogs;
}

function isRapidSwitch(previousLog, currentLog) {
  const previousEnd = new Date(previousLog.endTime).getTime();
  const currentStart = new Date(currentLog.startTime).getTime();
  const gapSeconds = (currentStart - previousEnd) / 1000;
  return gapSeconds >= 0 && gapSeconds <= 30;
}

function hasInactivityGap(previousLog, currentLog) {
  const previousEnd = new Date(previousLog.endTime).getTime();
  const currentStart = new Date(currentLog.startTime).getTime();
  const gapSeconds = (currentStart - previousEnd) / 1000;
  return gapSeconds >= 300;
}

function evaluateCheatingScore(activityLogs) {
  let score = 0;
  const reasons = [];
  const scoreBreakdown = [];

  const uniqueSites = new Set();
  const prohibitedUrls = new Set();
  let prohibitedHits = 0;
  let rapidSwitchCount = 0;
  let inactivityGapCount = 0;

  const sortedLogs = collapseDuplicateLogs(activityLogs);

  for (let index = 0; index < sortedLogs.length; index += 1) {
    const log = sortedLogs[index];
    const hostname = getHostname(log.websiteUrl);
    uniqueSites.add(hostname);

    if (isProhibitedHostname(hostname) || log.status === 'PROHIBITED') {
      prohibitedHits += 1;
      prohibitedUrls.add(normalizeWebsiteUrl(log.websiteUrl));
    }

    if (index > 0) {
      const previousLog = sortedLogs[index - 1];

      if (isRapidSwitch(previousLog, log)) {
        rapidSwitchCount += 1;
      }

      if (hasInactivityGap(previousLog, log)) {
        inactivityGapCount += 1;
      }
    }
  }

  if (prohibitedHits > 0) {
    score += 30;
    const detail = `Detected ${prohibitedHits} prohibited visit(s)`;
    reasons.push(`${detail} (+30)`);
    scoreBreakdown.push({
      label: 'Prohibited website access',
      points: 30,
      detail,
    });
  }

  if (uniqueSites.size > 10) {
    score += 20;
    const detail = `Visited more than 10 unique websites (${uniqueSites.size})`;
    reasons.push(`${detail} (+20)`);
    scoreBreakdown.push({
      label: 'Excessive website variety',
      points: 20,
      detail,
    });
  }

  if (rapidSwitchCount >= 4) {
    score += 15;
    const detail = `Rapid tab/site switching detected (${rapidSwitchCount} transitions)`;
    reasons.push(`${detail} (+15)`);
    scoreBreakdown.push({
      label: 'Rapid tab switching',
      points: 15,
      detail,
    });
  }

  if (inactivityGapCount >= 2) {
    score += 10;
    const detail = `Inactivity gaps detected (${inactivityGapCount} long gaps)`;
    reasons.push(`${detail} (+10)`);
    scoreBreakdown.push({
      label: 'Extended inactivity gaps',
      points: 10,
      detail,
    });
  }

  let riskLevel = 'SAFE';
  if (score >= 45 && score < 70) {
    riskLevel = 'MEDIUM';
  }
  if (score >= 70) {
    riskLevel = 'HIGH';
  }

  return {
    cheatingScore: score,
    riskLevel,
    reasons,
    scoreBreakdown,
    totalWebsitesVisited: uniqueSites.size,
    prohibitedVisitCount: prohibitedHits,
    prohibitedUrls: Array.from(prohibitedUrls),
    activityCount: sortedLogs.length,
  };
}

module.exports = {
  evaluateCheatingScore,
  getHostname,
};
