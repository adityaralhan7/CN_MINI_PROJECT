import { Link } from 'react-router-dom';
import RiskBadge from './RiskBadge';
import { formatDateTime, formatDuration } from '../utils/format';

function SessionList({ sessions = [] }) {
  if (!sessions.length) {
    return (
      <div className="rounded-2xl border border-cyan-100 bg-white/80 p-6 text-sm text-slate-500 shadow-panel">
        No sessions found for this user.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-cyan-100 bg-white/90 shadow-panel">
      <table className="min-w-full border-collapse text-sm">
        <thead className="bg-gradient-to-r from-brand.deep to-brand.ocean text-left text-white">
          <tr>
            <th className="px-4 py-3">Login Time</th>
            <th className="px-4 py-3">Duration</th>
            <th className="px-4 py-3">Websites</th>
            <th className="px-4 py-3">Cheating Score</th>
            <th className="px-4 py-3">Risk</th>
            <th className="px-4 py-3">Action</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => (
            <tr key={session._id} className="border-b border-cyan-50 hover:bg-cyan-50/40">
              <td className="px-4 py-3">{formatDateTime(session.loginTime)}</td>
              <td className="px-4 py-3">{formatDuration(session.totalSessionDurationSeconds)}</td>
              <td className="px-4 py-3">{session.totalWebsitesVisited || 0}</td>
              <td className="px-4 py-3 font-bold text-rose-700">{session.cheatingScore || 0}</td>
              <td className="px-4 py-3">
                <RiskBadge level={session.riskLevel} />
              </td>
              <td className="px-4 py-3">
                <Link
                  to={`/session/${session._id}`}
                  className="rounded-lg bg-brand.ocean px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand.deep"
                >
                  View Details
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SessionList;
