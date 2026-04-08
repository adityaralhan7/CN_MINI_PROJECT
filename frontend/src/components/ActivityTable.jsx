import { formatDateTime, formatDuration } from '../utils/format';

function ActivityTable({ activities = [] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-cyan-100 bg-white/90 shadow-panel">
      <table className="min-w-full border-collapse text-sm">
        <thead className="bg-slate-100 text-left text-slate-700">
          <tr>
            <th className="px-4 py-3">Website</th>
            <th className="px-4 py-3">Time</th>
            <th className="px-4 py-3">Duration</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {activities.map((entry) => (
            <tr
              key={entry._id || `${entry.details?.websiteUrl}-${entry.timestamp}`}
              className={`border-b ${entry.details?.status === 'PROHIBITED' ? 'bg-rose-50/90' : 'hover:bg-cyan-50/40'}`}
            >
              <td className="px-4 py-3 font-medium text-slate-800">{entry.details?.websiteUrl || '-'}</td>
              <td className="px-4 py-3">{formatDateTime(entry.timestamp)}</td>
              <td className="px-4 py-3">{formatDuration(entry.details?.durationSeconds || 0)}</td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2 py-1 text-xs font-bold ${
                    entry.details?.status === 'PROHIBITED'
                      ? 'bg-rose-200 text-rose-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {entry.details?.status || '-'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ActivityTable;
