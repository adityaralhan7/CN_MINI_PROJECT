const UAParser = require('ua-parser-js');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return String(forwarded).split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function getDeviceInfo(userAgent) {
  const parser = new UAParser(userAgent || '');
  const result = parser.getResult();

  return {
    browser: result.browser.name || 'Unknown Browser',
    os: result.os.name ? `${result.os.name} ${result.os.version || ''}`.trim() : 'Unknown OS',
    deviceType: result.device.type || 'Desktop',
  };
}

module.exports = {
  getClientIp,
  getDeviceInfo,
};
