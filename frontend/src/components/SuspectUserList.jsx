import RiskBadge from './RiskBadge';
import { formatDateTime } from '../utils/format';

function SuspectUserList({ users = [], onSelectUser }) {
  if (!users.length) {
    return (
      <div className="rounded-2xl border border-rose-100 bg-white/80 p-8 text-center shadow-panel">
        <p className="text-sm font-medium text-slate-500">No users found with a cheating score above 50.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-rose-100 bg-white/90 shadow-panel">
      <table className="min-w-full border-collapse text-sm">
        <thead className="bg-gradient-to-r from-rose-700 to-rose-500 text-left text-white">
          <tr>
            <th className="px-4 py-3">Username</th>
            <th className="px-4 py-3 text-center">Max Score</th>
            <th className="px-4 py-3 text-center">Sessions {'>'} 50</th>
            <th className="px-4 py-3">Latest Risk</th>
            <th className="px-4 py-3">Last Activity</th>
            <th className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.username} className="border-b border-rose-50 hover:bg-rose-50/40">
              <td className="px-4 py-3 font-semibold text-slate-800">{user.username}</td>
              <td className="px-4 py-3 text-center">
                <span className="rounded-full bg-rose-100 px-2 py-1 text-xs font-bold text-rose-700">
                  {user.maxScore}
                </span>
              </td>
              <td className="px-4 py-3 text-center text-slate-600">{user.sessionsCount}</td>
              <td className="px-4 py-3">
                <RiskBadge level={user.latestRiskLevel} />
              </td>
              <td className="px-4 py-3 text-slate-500">{formatDateTime(user.lastSessionDate)}</td>
              <td className="px-4 py-3 text-right">
                <button
                  onClick={() => onSelectUser(user.username)}
                  className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-black"
                >
                  View All Sessions
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SuspectUserList;
