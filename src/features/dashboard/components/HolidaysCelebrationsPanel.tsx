import { useMemo, useState } from 'react';
import {
  Button,
  Modal,
} from '@/components/ui';
import { appToday } from '@/shared/data';
import type { Birthday, Holiday } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';

function HolidaysModal({
  open,
  onClose,
  holidays,
}: {
  open: boolean;
  onClose: () => void;
  holidays: Holiday[];
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Holidays"
      description="Upcoming and past company holidays"
      size="md"
      compact
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      {holidays.length === 0 ? (
        <p className="py-8 text-center text-sm text-surface-500">No holidays</p>
      ) : (
        <ul className="divide-y divide-surface-50">
          {holidays.map((h) => (
            <li
              key={h.id}
              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
                  <div>
                    <p className="text-sm font-medium text-surface-800">{h.name}</p>
                    <p className="text-xs text-surface-500">
                      {formatDate(h.date)}
                      {h.scope === 'branch' && h.branchName
                        ? ` · ${h.branchName}`
                        : h.scope === 'org'
                          ? ' · All org'
                          : ''}
                    </p>
                  </div>
              <span className="text-xs text-surface-500">{h.type}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function CelebrationsModal({
  open,
  onClose,
  celebrations,
}: {
  open: boolean;
  onClose: () => void;
  celebrations: Birthday[];
}) {
  const sorted = useMemo(
    () => [...celebrations].sort((a, b) => (a.date > b.date ? 1 : -1)),
    [celebrations],
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Celebrations"
      description="Birthdays and work anniversaries"
      size="md"
      compact
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      {sorted.length === 0 ? (
        <p className="py-8 text-center text-sm text-surface-500">No celebrations</p>
      ) : (
        <ul className="divide-y divide-surface-50">
          {sorted.map((c) => (
            <li key={c.id} className="py-2.5 first:pt-0 last:pb-0">
              <p className="text-sm font-medium text-surface-800">{c.name}</p>
              <p className="text-xs text-surface-500">{formatDate(c.date)}</p>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function SoftSummaryCard({
  title,
  emptyText,
  onViewAll,
}: {
  title: string;
  emptyText: string;
  onViewAll: () => void;
}) {
  return (
    <div className="dashboard-soft-card flex min-h-[108px] flex-col rounded-xl border px-4 py-4.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-brand-800">{title}</p>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-medium text-surface-500 hover:text-brand-700 hover:underline"
        >
          View All
        </button>
      </div>
      <p className="mt-3 flex flex-1 items-center text-sm text-surface-500">{emptyText}</p>
    </div>
  );
}

export function HolidaysCelebrationsPanel({
  holidays,
  birthdays,
}: {
  holidays: Holiday[];
  birthdays: Birthday[];
}) {
  const [holidaysOpen, setHolidaysOpen] = useState(false);
  const [celebrationsOpen, setCelebrationsOpen] = useState(false);

  const today = appToday;
  const upcomingHolidays = holidays.filter((h) => h.date >= today);
  const todayCelebrations = birthdays.filter((b) => b.date === today);

  return (
    <>
      <div className="grid gap-3">
        <SoftSummaryCard
          title="Holidays"
          emptyText={upcomingHolidays.length === 0 ? 'No holidays' : `${upcomingHolidays.length} upcoming`}
          onViewAll={() => setHolidaysOpen(true)}
        />
        <SoftSummaryCard
          title="Celebrations"
          emptyText={
            todayCelebrations.length === 0
              ? 'No celebration today'
              : `${todayCelebrations.length} today`
          }
          onViewAll={() => setCelebrationsOpen(true)}
        />
      </div>

      <HolidaysModal
        open={holidaysOpen}
        onClose={() => setHolidaysOpen(false)}
        holidays={holidays}
      />
      <CelebrationsModal
        open={celebrationsOpen}
        onClose={() => setCelebrationsOpen(false)}
        celebrations={birthdays}
      />
    </>
  );
}
