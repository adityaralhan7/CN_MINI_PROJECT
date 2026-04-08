import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';

const CHART_COLORS = ['#0f766e', '#14b8a6', '#f59e0b', '#0ea5e9', '#f97316', '#22c55e', '#eab308'];

function buildChartData(activities) {
  const durationMap = {};
  const frequencyMap = {};

  activities.forEach((entry) => {
    const website = entry.details?.websiteUrl || 'Unknown';
    durationMap[website] = (durationMap[website] || 0) + (entry.details?.durationSeconds || 0);
    frequencyMap[website] = (frequencyMap[website] || 0) + 1;
  });

  const timeSpent = Object.entries(durationMap)
    .map(([website, duration]) => ({ website, duration }))
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 8);

  const frequency = Object.entries(frequencyMap)
    .map(([website, count]) => ({ website, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return { timeSpent, frequency };
}

function ActivityCharts({ activities = [] }) {
  const { timeSpent, frequency } = buildChartData(activities);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-cyan-100 bg-white/90 p-4 shadow-panel">
        <h3 className="mb-3 text-lg font-bold text-slate-800">Time Spent per Website</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={timeSpent}
                dataKey="duration"
                nameKey="website"
                cx="50%"
                cy="50%"
                outerRadius={95}
                label
              >
                {timeSpent.map((_, index) => (
                  <Cell key={`pie-cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-cyan-100 bg-white/90 p-4 shadow-panel">
        <h3 className="mb-3 text-lg font-bold text-slate-800">Activity Frequency</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={frequency} margin={{ top: 10, right: 10, left: 0, bottom: 50 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="website" angle={-25} textAnchor="end" interval={0} height={70} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export default ActivityCharts;
