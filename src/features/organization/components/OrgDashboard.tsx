import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  LogOut,
  Plus,
  Receipt,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Avatar,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import {
  getOrgModuleUiCopy,
  useOrgDashboardQuery,
  useSession,
} from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';

type ListItem = {
  id: string;
  name: string;
  position: string;
  location: string;
  meta: string;
};

const countIcons: Record<string, ReactNode> = {
  users: <Users className="h-4 w-4 text-brand-600" />,
  check: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
  clock: <Clock className="h-4 w-4 text-amber-600" />,
  briefcase: <Briefcase className="h-4 w-4 text-sky-600" />,
};

const metricTone: Record<string, string> = {
  orange: 'bg-orange-50 text-orange-600',
  green: 'bg-emerald-50 text-emerald-600',
  pink: 'bg-pink-50 text-pink-600',
  amber: 'bg-amber-50 text-amber-600',
  blue: 'bg-sky-50 text-sky-600',
  purple: 'bg-violet-50 text-violet-600',
};

const metricIcons: Record<string, ReactNode> = {
  documents: <FileText className="h-5 w-5" />,
  expenses: <Wallet className="h-5 w-5" />,
  probations: <UserCheck className="h-5 w-5" />,
  onboarding: <UserPlus className="h-5 w-5" />,
  notice: <Clock className="h-5 w-5" />,
  exit: <LogOut className="h-5 w-5" />,
};

function roleLine(position: string, location?: string) {
  if (!location) return position;
  return `${position} - ${location}`;
}

function PeopleListCard({
  title,
  total,
  items,
  viewAllLabel,
}: {
  title: string;
  total?: number;
  items: ListItem[];
  viewAllLabel: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>
            {title}
            {typeof total === 'number' ? ` (${total})` : ''}
          </CardTitle>
          <button
            type="button"
            className="text-xs font-medium text-brand-700 hover:underline"
          >
            {viewAllLabel}
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 && (
          <p className="text-xs text-surface-400">No items</p>
        )}
        {items.map((item) => (
          <div key={item.id} className="flex items-start gap-3">
            <Avatar name={item.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-surface-900">
                {item.name}
              </p>
              <p className="truncate text-xs text-surface-500">
                {roleLine(item.position, item.location)}
              </p>
            </div>
            <span className="shrink-0 pt-0.5 text-right text-[11px] font-medium uppercase tracking-wide text-surface-400">
              {item.meta}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function OrgDashboard() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const { data, isLoading } = useOrgDashboardQuery(session);

  const lists = useMemo(() => {
    if (!data) return null;
    const mapMeta = (date: string) => formatDate(date).toUpperCase();
    return {
      exits: data.exits.map((e) => ({
        id: e.id,
        name: e.name,
        position: e.position,
        location: e.location,
        meta: mapMeta(e.lastDay),
      })),
      onboarding: data.onboarding.map((e) => ({
        id: e.id,
        name: e.name,
        position: e.position,
        location: e.location,
        meta: mapMeta(e.joiningDate),
      })),
      probation: data.probation.map((e) => ({
        id: e.id,
        name: e.name,
        position: e.position,
        location: e.location,
        meta: mapMeta(e.endsOn),
      })),
      notice: data.notice.map((e) => ({
        id: e.id,
        name: e.name,
        position: e.position,
        location: e.location,
        meta: mapMeta(e.lastDay),
      })),
      birthdays: data.birthdays.map((e) => ({
        id: e.id,
        name: e.name,
        position: e.position,
        location: e.location,
        meta: mapMeta(e.date),
      })),
      anniversaries: data.anniversaries.map((e) => ({
        id: e.id,
        name: e.name,
        position: e.position,
        location: e.location,
        meta: mapMeta(e.date),
      })),
    };
  }, [data]);

  if (isLoading || !data || !lists) {
    return <p className="text-sm text-surface-500">Loading dashboard…</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(240px,300px)_1fr]">
      <div className="space-y-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>{copy.dashboard.countsTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.employeeCounts.map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-50">
                  {countIcons[c.icon] ?? <Users className="h-4 w-4 text-surface-500" />}
                </span>
                <p className="flex-1 text-sm text-surface-700">{c.label}</p>
                <p className="text-sm font-semibold text-surface-900">{c.value}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {data.bulkActionGroups.map((group) => (
          <Card key={group.id}>
            <CardContent className="space-y-2 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-surface-500">
                {group.title}
              </p>
              {group.links.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  className="flex items-start gap-2 text-sm font-medium text-sky-700 hover:underline"
                >
                  <Plus className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{link.label}</span>
                </a>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-5">
        <div>
          <h3 className="mb-3 text-sm font-semibold text-surface-800">
            {copy.dashboard.pendingTitle}
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {data.pendingMetrics.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-surface-200 bg-white px-3 py-3 text-center"
              >
                <div
                  className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full ${metricTone[m.tone] ?? 'bg-surface-50 text-surface-600'}`}
                >
                  {metricIcons[m.id] ?? <Receipt className="h-5 w-5" />}
                </div>
                <p className="text-xs text-surface-500">{m.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-surface-900">{m.value}</p>
              </div>
            ))}
          </div>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{copy.dashboard.loginTrendTitle}</CardTitle>
              <span className="rounded-md border border-surface-200 bg-surface-50 px-2.5 py-1 text-xs text-surface-600">
                {copy.dashboard.loginRangeLabel}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.loginChartData}>
                  <defs>
                    <linearGradient id="loginFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#86efac" stopOpacity={0.55} />
                      <stop offset="100%" stopColor="#86efac" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#22c55e"
                    fill="url(#loginFill)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <PeopleListCard
            title={copy.dashboard.sections.exits}
            total={data.sectionTotals.exits}
            items={lists.exits}
            viewAllLabel={copy.dashboard.viewAll}
          />
          <PeopleListCard
            title={copy.dashboard.sections.onboarding}
            total={data.sectionTotals.onboarding}
            items={lists.onboarding}
            viewAllLabel={copy.dashboard.viewAll}
          />
          <PeopleListCard
            title={copy.dashboard.sections.probation}
            total={data.sectionTotals.probation}
            items={lists.probation}
            viewAllLabel={copy.dashboard.viewAll}
          />
          <PeopleListCard
            title={copy.dashboard.sections.notice}
            total={data.sectionTotals.notice}
            items={lists.notice}
            viewAllLabel={copy.dashboard.viewAll}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <PeopleListCard
            title={copy.dashboard.sections.birthdays}
            items={lists.birthdays}
            viewAllLabel={copy.dashboard.viewAll}
          />
          <PeopleListCard
            title={copy.dashboard.sections.anniversaries}
            items={lists.anniversaries}
            viewAllLabel={copy.dashboard.viewAll}
          />
        </div>

        <p className="text-xs text-surface-400">
          Need to add people?{' '}
          <Link to="/employees/new" className="text-brand-700 hover:underline">
            {copy.buttons.addEmployee}
          </Link>
        </p>
      </div>
    </div>
  );
}
