import { useMemo, useState } from 'react';
import { PageLayout } from '@/layouts';
import {
  appToday,
  birthdays,
  canManageAnnouncements,
  dashboardNews,
  getVisibleAnnouncements,
  getVisibleAttendance,
  getVisibleHolidays,
  getVisibleLeaveRequests,
  hasModuleAccess,
  seedAnnouncements,
  useModuleAccessRevision,
  useSession,
} from '@/shared/data';
import type { Announcement } from '@/shared/types';
import { fullName } from '@/shared/utils/cn';
import {
  AnnouncementFormModal,
  AnnouncementsPanel,
  HolidaysCelebrationsPanel,
  LeaveIntimationModal,
  LeaveWfhQuickActions,
  NewsUpdatesCard,
  PresenceSnapshotCards,
  WeeklyHoursCard,
  type LeaveIntimatePayload,
} from './components';

export function DashboardPage() {
  const { session } = useSession();
  useModuleAccessRevision();
  const firstName = session.user.firstName;
  const canAnnounce = canManageAnnouncements(session);
  const timesheetsEnabled = hasModuleAccess(session, 'timesheets');

  const [items, setItems] = useState<Announcement[]>(() => [...seedAnnouncements]);
  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<Announcement['priority']>('Medium');
  const [toast, setToast] = useState('');
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leavePreset, setLeavePreset] = useState('Casual Leave');

  const visible = useMemo(
    () => getVisibleAnnouncements(session, items),
    [session, items],
  );
  const visibleHolidays = useMemo(() => getVisibleHolidays(session), [session]);

  const todayAttendance = useMemo(
    () => getVisibleAttendance(session).filter((r) => r.date === appToday),
    [session],
  );
  const wfhToday = todayAttendance.filter((r) => r.status === 'Work From Home');
  const leaveToday = todayAttendance.filter((r) => r.status === 'On Leave');

  const myUpcomingLeaves = useMemo(() => {
    return getVisibleLeaveRequests(session)
      .filter(
        (r) =>
          r.employeeId === session.user.id &&
          r.fromDate >= appToday &&
          (r.status === 'Approved' || r.status === 'Pending'),
      )
      .sort((a, b) => (a.fromDate > b.fromDate ? 1 : -1));
  }, [session]);

  const openIntimate = () => {
    setLeavePreset('Casual Leave');
    setLeaveOpen(true);
  };

  const submitLeave = (payload: LeaveIntimatePayload) => {
    if (!payload.from || !payload.to || payload.reason.trim().length < 3) {
      setToast('Fill type, dates, and a short reason');
      setTimeout(() => setToast(''), 2000);
      return;
    }
    if (payload.intimateVia === 'project' && !payload.intimateTargetId) {
      setToast('Select a project to intimate');
      setTimeout(() => setToast(''), 2000);
      return;
    }
    setLeaveOpen(false);
    const viaLabel =
      payload.intimateVia === 'project'
        ? `project ${payload.intimateTargetName}`
        : `branch ${payload.intimateTargetName}`;
    setToast(
      payload.leaveType === 'Work From Home'
        ? `WFH submitted · intimated via ${viaLabel} (mock)`
        : `Leave submitted · intimated via ${viaLabel} (mock)`,
    );
    setTimeout(() => setToast(''), 2800);
  };

  const openCreate = () => {
    setEditId(null);
    setTitle('');
    setBody('');
    setPriority('Medium');
    setCreateOpen(true);
  };

  const openEdit = (a: Announcement) => {
    setEditId(a.id);
    setTitle(a.title);
    setBody(a.body);
    setPriority(a.priority);
    setCreateOpen(true);
  };

  const submitAnnouncement = () => {
    if (!title.trim() || !body.trim()) return;
    const authorName = fullName(session.user.firstName, session.user.lastName);

    if (editId) {
      setItems((prev) =>
        prev.map((a) =>
          a.id === editId
            ? { ...a, title: title.trim(), body: body.trim(), priority }
            : a,
        ),
      );
      setToast('Announcement updated');
    } else {
      const isOrg = session.isOrgAdmin;
      const next: Announcement = {
        id: `announcement-${Date.now()}`,
        title: title.trim(),
        body: body.trim(),
        author: authorName,
        authorId: session.user.id,
        date: appToday,
        priority,
        scope: isOrg ? 'org' : 'branch',
        branchId: isOrg ? undefined : session.branchId ?? session.user.branchId,
        branchName: isOrg ? undefined : session.branchName ?? session.user.branch,
        image:
          'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=200&h=140&fit=crop',
      };
      setItems((prev) => [next, ...prev]);
      setToast(
        isOrg
          ? `Published to all ${session.organization.name} employees`
          : `Published to ${session.branchName || 'your branch'} only`,
      );
    }
    setCreateOpen(false);
    setTimeout(() => setToast(''), 2400);
  };

  const removeAnnouncement = (id: string) => {
    setItems((prev) => prev.filter((a) => a.id !== id));
    setToast('Announcement removed');
    setTimeout(() => setToast(''), 2000);
  };

  const canEditItem = (a: Announcement) => {
    if (!canAnnounce) return false;
    if (session.isOrgAdmin) return true;
    return a.scope === 'branch' && a.branchId === (session.branchId ?? session.user.branchId);
  };

  return (
    <PageLayout className="dashboard-wrapper max-w-[1520px]! pt-2 lg:pt-3">
      {toast && (
        <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
          {toast}
        </div>
      )}

      <h1 className="mb-2.5 font-display text-lg font-semibold text-surface-900 sm:text-xl">
        Welcome, <span className="text-brand-700">{firstName}</span>
      </h1>

      <div className="grid items-start gap-x-5 gap-y-4 lg:grid-cols-12 lg:gap-x-6">
        <section className="space-y-3 lg:col-span-3">
          {timesheetsEnabled ? <WeeklyHoursCard /> : null}
          <LeaveWfhQuickActions onIntimate={openIntimate} />
          <PresenceSnapshotCards wfhToday={wfhToday} leaveToday={leaveToday} />
        </section>

        <section className="self-start lg:col-span-6">
          <AnnouncementsPanel
            items={visible}
            canAnnounce={canAnnounce}
            canEditItem={canEditItem}
            onCreate={openCreate}
            onEdit={openEdit}
            onDelete={removeAnnouncement}
          />
        </section>

        <section className="space-y-3 lg:col-span-3">
          <NewsUpdatesCard items={dashboardNews} />
          <HolidaysCelebrationsPanel holidays={visibleHolidays} birthdays={birthdays} />
        </section>
      </div>

      <LeaveIntimationModal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        onSubmit={submitLeave}
        upcomingLeaves={myUpcomingLeaves}
        initialType={leavePreset}
      />

      <AnnouncementFormModal
        open={createOpen}
        editId={editId}
        title={title}
        body={body}
        priority={priority}
        onTitleChange={setTitle}
        onBodyChange={setBody}
        onPriorityChange={setPriority}
        onClose={() => setCreateOpen(false)}
        onSubmit={submitAnnouncement}
        isOrgAdmin={session.isOrgAdmin}
        organizationName={session.organization.name}
        branchName={session.branchName ?? session.user.branch}
      />
    </PageLayout>
  );
}
