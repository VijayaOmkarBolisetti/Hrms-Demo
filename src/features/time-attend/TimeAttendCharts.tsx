import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getAttendanceAnalytics,
  getLeaveAnalytics,
  timeAttendArrivalChart,
  timeAttendLeaveByType,
  timeAttendLeaveDailySeries,
  timeAttendWfhChart,
  useSession,
  type TimeAttendAnalyticsGroupBy,
} from '@/shared/data';

function ChartLegend({
  items,
}: {
  items: Array<{ key: string; label: string; color: string }>;
}) {
  return (
    <div className="mb-3 flex flex-wrap gap-3">
      {items.map((item) => (
        <span key={item.key} className="inline-flex items-center gap-1.5 text-xs text-surface-600">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export function ArrivalStackedChart() {
  const { legend, series } = timeAttendArrivalChart;
  return (
    <div className="h-72 w-full min-h-[280px]">
      <ChartLegend items={legend} />
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={32} />
          <Tooltip />
          {legend.map((item) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              name={item.label}
              stackId="arrival"
              fill={item.color}
              radius={item.key === 'holiday' ? [4, 4, 0, 0] : 0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WfhStackedChart() {
  const { legend, series } = timeAttendWfhChart;
  return (
    <div className="h-72 w-full min-h-[280px]">
      <ChartLegend items={legend} />
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={32} />
          <Tooltip />
          {legend.map((item) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              name={item.label}
              stackId="wfh"
              fill={item.color}
              radius={item.key === 'holiday' ? [4, 4, 0, 0] : 0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HoursLeaderboardChart({
  metricId = 'most-hours',
  groupBy = 'department',
}: {
  metricId?: string;
  groupBy?: TimeAttendAnalyticsGroupBy;
}) {
  const { session } = useSession();
  const data = getAttendanceAnalytics(metricId, groupBy, session);
  return (
    <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
      <ul className="space-y-3 text-sm">
        {data.leaderboard.map((row) => (
          <li key={row.name} className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-surface-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: row.color }} />
              {row.name}
            </span>
            <span className="font-semibold text-surface-800">{row.value}</span>
          </li>
        ))}
      </ul>
      <div className="h-64 w-full min-h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={28}
              domain={[0, data.yMax]}
            />
            <Tooltip />
            <Legend />
            {data.leaderboard.map((row) => (
              <Line
                key={row.name}
                type="monotone"
                dataKey={row.name}
                stroke={row.color}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function LeaveDailyBarChart() {
  return (
    <div className="h-64 w-full min-h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={timeAttendLeaveDailySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
          <Tooltip />
          <Bar dataKey="count" name="Employees on leave" fill="#f87171" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LeaveByTypePieChart() {
  return (
    <div className="h-64 w-full min-h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={timeAttendLeaveByType}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={48}
            outerRadius={80}
            paddingAngle={2}
          >
            {timeAttendLeaveByType.map((slice) => (
              <Cell key={slice.name} fill={slice.color} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LeaveAnalyticsChart({
  metricId = 'most',
  groupBy = 'department',
}: {
  metricId?: string;
  groupBy?: TimeAttendAnalyticsGroupBy;
}) {
  const { session } = useSession();
  const data = getLeaveAnalytics(metricId, groupBy, session);
  return (
    <div className="grid gap-4 lg:grid-cols-[200px_1fr]">
      <ul className="space-y-2.5 text-sm">
        {data.chart.map((row) => (
          <li key={row.name} className="flex justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-surface-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: row.color }} />
              {row.name}
            </span>
            <span className="font-semibold text-surface-800">{row.days}d</span>
          </li>
        ))}
      </ul>
      <div className="h-56 w-full min-h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
            <Tooltip />
            <Bar dataKey="days" name="Days" radius={[6, 6, 0, 0]}>
              {data.chart.map((row) => (
                <Cell key={row.name} fill={row.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** @deprecated Prefer LeaveAnalyticsChart */
export function LeaveByDepartmentChart() {
  return <LeaveAnalyticsChart metricId="most" groupBy="department" />;
}
