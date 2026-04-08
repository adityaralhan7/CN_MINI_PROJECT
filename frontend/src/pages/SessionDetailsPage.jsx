import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import ActivityTable from '../components/ActivityTable';
import TimelineView from '../components/TimelineView';
import ActivityCharts from '../components/ActivityCharts';
import RiskBadge from '../components/RiskBadge';
import { formatDuration } from '../utils/format';
import { getSocket } from '../services/socket';

function SessionDetailsPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [summary, setSummary] = useState(null);
  const [scoreSummary, setScoreSummary] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get(`/session/${sessionId}/timeline`);
      setSession(response.data.session);
      setTimeline(response.data.timeline);
      setScoreSummary(response.data.scoreSummary || null);

      const user = JSON.parse(localStorage.getItem('examUser') || '{}');
      if (user.role === 'admin' || user.role === 'invigilator' || user.role === 'examiner') {
        const summaryResponse = await api.get(`/admin/session/${sessionId}/activity-summary`);
        setSummary(summaryResponse.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load session details');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const socket = getSocket();
    socket.emit('join_session', sessionId);

    const refresh = (payload) => {
      if (!payload || payload.sessionId === sessionId) {
        loadSession();
      }
    };

    socket.on('activity_logged', refresh);
    socket.on('session_finalized', refresh);

    return () => {
      socket.off('activity_logged', refresh);
      socket.off('session_finalized', refresh);
    };
  }, [loadSession, sessionId]);

  async function downloadReport() {
    try {
      const response = await api.get(`/session/${sessionId}/report/pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `session-report-${sessionId}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch (reportError) {
      setError(reportError.response?.data?.message || 'Unable to download report');
    }
  }

  const activityEntries = useMemo(
    () => timeline.filter((item) => item.type === 'ACTIVITY'),
    [timeline]
  );

  const activeScoreSummary = scoreSummary || summary?.scoreSummary || null;
  const prohibitedUrls = activeScoreSummary?.prohibitedUrls || summary?.prohibitedUrls || [];
  const displayedCheatingScore = session?.cheatingScore ?? activeScoreSummary?.cheatingScore ?? 0;
  const displayedRiskLevel = session?.riskLevel || activeScoreSummary?.riskLevel || 'SAFE';
  const displayedWebsiteCount = session?.totalWebsitesVisited ?? activeScoreSummary?.totalWebsitesVisited ?? 0;

  if (loading) {
    return <div className="p-8 text-center font-semibold text-slate-600">Loading session data...</div>;
  }

  if (error || !session) {
    return (
      <div className="p-8">
        <p className="rounded-xl bg-rose-100 px-4 py-3 font-semibold text-rose-700">{error || 'Session not found'}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="mt-4 rounded-xl bg-brand.ocean px-4 py-2 font-semibold text-white"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => navigate('/dashboard')}
          className="rounded-xl bg-brand.deep px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Dashboard
        </button>
        <button
          onClick={downloadReport}
          className="rounded-xl bg-brand.sun px-4 py-2 text-sm font-semibold text-white"
        >
          Download PDF Audit Report
        </button>
      </div>

      <div className="rounded-3xl border border-cyan-100 bg-white/90 p-6 shadow-panel">
        <h1 className="font-display text-3xl font-extrabold text-brand.deep">Session Details</h1>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-cyan-50 p-4">
            <p className="text-xs font-bold uppercase text-slate-500">Session Duration</p>
            <p className="mt-1 text-lg font-extrabold text-slate-800">
              {formatDuration(session.totalSessionDurationSeconds)}
            </p>
          </div>
          <div className="rounded-xl bg-cyan-50 p-4">
            <p className="text-xs font-bold uppercase text-slate-500">Websites Visited</p>
            <p className="mt-1 text-lg font-extrabold text-slate-800">{displayedWebsiteCount}</p>
          </div>
          <div className="rounded-xl bg-rose-50 p-4">
            <p className="text-xs font-bold uppercase text-rose-500">Cheating Score</p>
            <p className="mt-1 text-3xl font-extrabold text-rose-700">{displayedCheatingScore}</p>
          </div>
          <div className="rounded-xl bg-cyan-50 p-4">
            <p className="text-xs font-bold uppercase text-slate-500">Risk Level</p>
            <div className="mt-2">
              <RiskBadge level={displayedRiskLevel} />
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
          <p className="text-xs font-bold uppercase text-indigo-600">Exam Result</p>
          <p className="mt-1 text-lg font-extrabold text-indigo-900">
            {session.exam?.submitted ? `${session.exam.score} / ${session.exam.totalQuestions}` : 'Not Submitted'}
          </p>
        </div>

        {activeScoreSummary?.scoreBreakdown?.length ? (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="font-bold text-rose-900">How the score was built</p>
            <div className="mt-2 space-y-2 text-sm text-rose-950">
              {activeScoreSummary.scoreBreakdown.map((item, idx) => (
                <div key={`${item.label}-${idx}`} className="rounded-lg bg-white px-3 py-2">
                  <p className="font-semibold">
                    {item.label} (+{item.points})
                  </p>
                  <p>{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {!!session.reasons?.length && !activeScoreSummary?.scoreBreakdown?.length && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="font-bold text-amber-800">Risk Reasons</p>
            <ul className="mt-2 list-disc pl-5 text-sm text-amber-900">
              {session.reasons.map((reason, idx) => (
                <li key={`${reason}-${idx}`}>{reason}</li>
              ))}
            </ul>
          </div>
        )}

        {summary && (
          <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-4">
            <p className="font-bold text-sky-900">Activity Summary</p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Total Logs</p>
                <p className="text-lg font-extrabold text-slate-900">{summary.totalActivities}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Websites Opened</p>
                <p className="text-lg font-extrabold text-slate-900">{summary.websitesOpenedCount}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Tab Switches</p>
                <p className="text-lg font-extrabold text-slate-900">{summary.tabSwitchCount}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Prohibited Visits</p>
                <p className="text-lg font-extrabold text-rose-700">{summary.prohibitedVisitCount}</p>
              </div>
            </div>
            {!!prohibitedUrls.length && (
              <div className="mt-3 rounded-lg bg-white p-3">
                <p className="text-xs font-bold uppercase text-slate-500">Prohibited URLs</p>
                <p className="mt-1 text-sm text-slate-700">{prohibitedUrls.join(', ')}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <TimelineView timeline={timeline} />
      <ActivityCharts activities={activityEntries} />

      <div>
        <h2 className="mb-3 font-display text-xl font-bold text-slate-800">Activity Table</h2>
        <ActivityTable activities={activityEntries} />
      </div>
    </div>
  );
}

export default SessionDetailsPage;
