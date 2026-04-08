import api from '../services/api';

export async function sendActivity({
  sessionId,
  websiteUrl,
  startTime,
  endTime,
  eventType = 'WEB_VISIT',
  referrer = '',
}) {
  if (!sessionId || !startTime || !endTime) return;

  try {
    await api.post('/activity', {
      sessionId,
      websiteUrl,
      startTime,
      endTime,
      timestamp: new Date().toISOString(),
      referrer,
      eventType,
    });
  } catch (error) {
    console.error('Activity logging failed:', error?.response?.data?.message || error.message);
  }
}
