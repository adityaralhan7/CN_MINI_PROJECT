import { formatDateTime } from '../utils/format';

function TimelineView({ timeline = [] }) {
  return (
    <div className="rounded-2xl border border-cyan-100 bg-white/90 p-5 shadow-panel">
      <h3 className="mb-4 text-lg font-bold text-slate-800">Session Timeline</h3>
      <div className="space-y-3">
        {timeline.map((item, idx) => {
          const isProhibited = item.type === 'ACTIVITY' && item.details?.status === 'PROHIBITED';
          return (
            <div key={`${item.type}-${idx}`} className="flex items-start gap-3">
              <div className={`mt-1 h-3 w-3 rounded-full ${isProhibited ? 'bg-rose-600' : 'bg-brand.ocean'}`} />
              <div>
                <p className={`font-semibold ${isProhibited ? 'text-rose-700' : 'text-slate-800'}`}>
                  {formatDateTime(item.timestamp)}{' '}
                  {item.type === 'LOGIN' && 'Login'}
                  {item.type === 'LOGOUT' && 'Logout'}
                  {item.type === 'ACTIVITY' && item.details?.websiteUrl}
                </p>
                {item.type === 'ACTIVITY' && (
                  <p className="text-xs text-slate-500">{item.details?.status} | {item.details?.durationSeconds}s</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default TimelineView;
