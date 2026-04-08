const PDFDocument = require('pdfkit');
const Session = require('../models/Session');
const ActivityLog = require('../models/ActivityLog');
const { evaluateCheatingScore } = require('../services/scoreEngine');
const { normalizeWebsiteUrl } = require('../utils/constants');

async function getSessionReportPdf(req, res) {
  try {
    const { id } = req.params;
    const session = await Session.findById(id);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const activities = await ActivityLog.find({ session: session._id }).sort({ timestamp: 1 });
    const scoreSummary = evaluateCheatingScore(activities);
    const prohibitedActivities = activities.filter((activity) => activity.status === 'PROHIBITED');
    const prohibitedUrls = scoreSummary.prohibitedUrls.length
      ? scoreSummary.prohibitedUrls
      : Array.from(new Set(prohibitedActivities.map((activity) => normalizeWebsiteUrl(activity.websiteUrl))));

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=session-report-${session._id.toString()}.pdf`
    );

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    doc.pipe(res);

    doc.fontSize(18).text('Smart Secure Exam Monitoring Report', { underline: true });
    doc.moveDown(0.7);
    doc.fontSize(10).fillColor('#666666').text('Note: This report shows ONLY prohibited website access (if any). General website activity is logged but not displayed here.');
    doc.fillColor('#000000');
    doc.moveDown(0.7);

    doc.fontSize(12).text(`Session ID: ${session._id}`);
    doc.text(`Username: ${session.username}`);
    doc.text(`Role: ${session.userRole || 'student'}`);
    doc.text(`Login Time: ${new Date(session.loginTime).toLocaleString()}`);
    doc.text(`Logout Time: ${session.logoutTime ? new Date(session.logoutTime).toLocaleString() : 'Active (not yet logged out)'}`);
    doc.text(`Duration: ${session.totalSessionDurationSeconds || 0} seconds`);
    doc.text(`Cheating Score: ${session.cheatingScore || scoreSummary.cheatingScore || 0}`);
    doc.text(`Risk Level: ${session.riskLevel || scoreSummary.riskLevel || 'SAFE'}`);
    doc.text(`Prohibited Website URLs: ${prohibitedUrls.length}`);
    doc.moveDown(0.7);

    doc.fontSize(13).text('Session Analytics', { underline: true });
    doc.fontSize(11).text(`Total Activities Logged: ${activities.length}`);
    doc.text(`Total Unique Sites Visited: ${scoreSummary.totalWebsitesVisited || 0}`);
    doc.text(`Prohibited Site Visits: ${scoreSummary.prohibitedVisitCount || 0}`);
    doc.moveDown(0.7);

    doc.fontSize(13).text('Cheating Score Explanation', { underline: true });
    if (!scoreSummary.scoreBreakdown || scoreSummary.scoreBreakdown.length === 0) {
      doc.fontSize(11).text('No cheating indicators were strong enough to add points.');
    } else {
      scoreSummary.scoreBreakdown.forEach((item, index) => {
        doc.fontSize(11).text(`${index + 1}. ${item.label} (+${item.points}) - ${item.detail}`);
      });
    }
    if (!scoreSummary.scoreBreakdown || scoreSummary.scoreBreakdown.length === 0) {
      doc.fontSize(11).fillColor('#008000').text('✓ No suspicious behavior detected');
    }
    doc.fillColor('#000000');
    doc.moveDown(0.7);

    doc.moveDown(0.8);
    doc.fontSize(13).text('Prohibited Website URLs', { underline: true });
    doc.moveDown(0.4);

    if (!prohibitedUrls.length) {
      doc.fontSize(11).text('No prohibited website access detected.');
    } else {
      prohibitedUrls.forEach((websiteUrl, index) => {
        doc.fontSize(11).text(`${index + 1}. ${websiteUrl}`);
      });
    }

    doc.moveDown(0.8);
    doc.fontSize(13).text('Prohibited Activity Log', { underline: true });
    doc.moveDown(0.4);

    if (!prohibitedActivities.length) {
      doc.fontSize(11).text('No prohibited activity rows to display.');
    } else {
      prohibitedActivities.forEach((activity, index) => {
        const line = `${index + 1}. ${new Date(activity.timestamp).toLocaleString()} | ${normalizeWebsiteUrl(activity.websiteUrl)} | ${activity.durationSeconds}s | ${activity.status}`;
        doc.fontSize(9).fillColor('#b91c1c').text(line);
      });
    }

    doc.moveDown(0.8);
    doc.fontSize(13).text('Full Activity Timeline', { underline: true });
    doc.moveDown(0.4);

    if (!activities.length) {
      doc.fontSize(11).text('No activities recorded during this session.');
    } else {
      activities.forEach((activity, index) => {
        const statusColor = activity.status === 'PROHIBITED' ? '#b91c1c' : '#0f172a';
        const line = `${index + 1}. ${new Date(activity.timestamp).toLocaleString()} | ${normalizeWebsiteUrl(activity.websiteUrl)} | ${activity.durationSeconds}s | [${activity.eventType}]`;
        doc.fontSize(9).fillColor(statusColor).text(line);
      });
    }
    doc.fillColor('#000000');

    doc.end();
    return undefined;
  } catch (error) {
    return res.status(500).json({ message: 'Failed to generate session PDF report', error: error.message });
  }
}

module.exports = {
  getSessionReportPdf,
};
