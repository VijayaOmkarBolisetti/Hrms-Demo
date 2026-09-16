import { useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import { Button, Tabs } from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  getMyTimesheetEntries,
  getTimesheetProjectOptions,
  myTimesheetSummary,
  projects,
  timesheetReportStats,
  useSession,
} from '@/shared/data';
import type { TimesheetEntry } from '@/shared/types';
import { fullName } from '@/shared/utils/cn';
import { usePathTab } from '@/shared/hooks/useRoutedTab';
import {
  LogTimeModal,
  MyTimesheetsPanel,
  TimesheetReportsPanel,
} from './components';

export function TimesheetsPage() {
  const { session } = useSession();
  const [tab, setTab] = usePathTab({
    basePath: '/timesheets',
    validIds: ['mine', 'reports'],
    defaultId: 'mine',
  });
  const [logOpen, setLogOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [extraEntries, setExtraEntries] = useState<TimesheetEntry[]>([]);

  const projectOptions = useMemo(
    () => getTimesheetProjectOptions(session),
    [session],
  );

  const myEntries = useMemo(() => {
    const base = getMyTimesheetEntries(session);
    return [...extraEntries.filter((e) => e.employeeId === session.user.id), ...base];
  }, [session, extraEntries]);

  const mySummary = useMemo(() => {
    if (myEntries.length === 0) return myTimesheetSummary;
    return {
      submitted: myEntries.filter((e) => e.status === 'Submitted').length,
      approved: myEntries.filter((e) => e.status === 'Approved').length,
      revised: myEntries.filter((e) => e.status === 'Revised').length,
      pendingLabel: myTimesheetSummary.pendingLabel,
      pendingCount: myEntries.filter((e) => e.status === 'Pending').length,
    };
  }, [myEntries]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const handleLogSubmit = (payload: {
    mode: 'daily' | 'weekly';
    date: string;
    rows: { projectId: string; description: string; hours: number }[];
  }) => {
    const name = fullName(session.user.firstName, session.user.lastName);
    const created: TimesheetEntry[] = payload.rows.map((r, i) => {
      const project = projects.find((p) => p.id === r.projectId);
      return {
        id: `local-ts-${Date.now()}-${i}`,
        date: payload.date,
        employeeId: session.user.id,
        employeeName: name,
        project: project?.name ?? 'Project',
        projectId: r.projectId,
        description: r.description,
        hours: r.hours,
        status: 'Submitted',
      };
    });
    setExtraEntries((prev) => [...created, ...prev]);
    setLogOpen(false);
    showToast(
      payload.mode === 'weekly'
        ? 'Weekly timesheet submitted (mock)'
        : 'Timesheet submitted (mock)',
    );
    setTab('mine');
  };

  const tabItems = [
    {
      id: 'mine',
      label: 'My Timesheets',
      content: <MyTimesheetsPanel summary={mySummary} entries={myEntries} />,
    },
    {
      id: 'reports',
      label: 'Reports',
      content: <TimesheetReportsPanel stats={timesheetReportStats} />,
    },
  ];

  return (
    <PageLayout>
      {toast && (
        <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
          {toast}
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-surface-900">
          Timesheet Management
        </h1>
        <Button leftIcon={<AddIcon className="!text-[18px]" />} onClick={() => setLogOpen(true)}>
          Log Times
        </Button>
      </div>

      <Tabs activeId={tab} onChange={setTab} variant="underline" items={tabItems} />

      <LogTimeModal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        onSubmit={handleLogSubmit}
        projectOptions={projectOptions}
      />
    </PageLayout>
  );
}
