const express = require('express');
const { login, logout } = require('../controllers/authController');
const { logActivity, logNetworkActivityAuto } = require('../controllers/activityController');
const { getSessionsByUsername, getSessionActivitySummary } = require('../controllers/adminController');
const { getSessionTimeline } = require('../controllers/sessionController');
const { getSessionReportPdf } = require('../controllers/reportController');
const { getExamQuestions, submitExam } = require('../controllers/examController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/login', login);
router.post('/activity', requireAuth, logActivity);
router.post('/activity/network', logNetworkActivityAuto);
router.post('/logout', requireAuth, logout);
router.get('/exam/questions', requireAuth, getExamQuestions);
router.post('/exam/submit', requireAuth, submitExam);
router.get('/admin/user/:username', requireAuth, requireAdmin, getSessionsByUsername);
router.get('/admin/suspect-users', requireAuth, requireAdmin, getSuspectUsers);
router.get('/admin/session/:sessionId/activity-summary', requireAuth, requireAdmin, getSessionActivitySummary);
router.get('/session/:id/timeline', requireAuth, getSessionTimeline);
router.get('/session/:id/report/pdf', requireAuth, getSessionReportPdf);

module.exports = router;
