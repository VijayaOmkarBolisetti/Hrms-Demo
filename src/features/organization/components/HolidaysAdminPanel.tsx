import { useMemo, useState } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DatePicker,
  Input,
  Select,
} from '@/components/ui';
import {
  getHolidayLists,
  getHolidaysForList,
  ORG_HOLIDAY_LIST_ID,
  removeHoliday,
  upsertHoliday,
  useSession,
  type HolidayListDef,
} from '@/shared/data';
import type { Holiday } from '@/shared/types';
import { cn, formatDate } from '@/shared/utils/cn';

const HOLIDAY_TYPES: Holiday['type'][] = ['National', 'Regional', 'Optional', 'Company'];

export function HolidaysAdminPanel({ compact = false }: { compact?: boolean }) {
  const { session } = useSession();
  const lists = useMemo(() => getHolidayLists(session), [session]);
  const defaultListId =
    session.isBranchAdmin && session.branchId
      ? lists[0]?.id ?? ORG_HOLIDAY_LIST_ID
      : ORG_HOLIDAY_LIST_ID;

  const [listId, setListId] = useState(defaultListId);
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState('');
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [type, setType] = useState<Holiday['type']>('Company');

  const selectedList: HolidayListDef | undefined =
    lists.find((l) => l.id === listId) ?? lists[0];

  const holidays = useMemo(() => {
    void tick;
    if (!selectedList) return [];
    return getHolidaysForList(selectedList.id, session, { includeOrgInBranch: false });
  }, [selectedList, session, tick]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const addHoliday = () => {
    if (!name.trim() || !date) {
      showToast('Enter holiday name and date');
      return;
    }
    if (!selectedList) {
      showToast('Select a holiday list');
      return;
    }

    if (selectedList.scope === 'org') {
      if (!session.isOrgAdmin) {
        showToast('Only org admin can add company-wide holidays');
        return;
      }
      upsertHoliday({
        id: `holiday-${Date.now()}`,
        name: name.trim(),
        date,
        type,
        organizationId: session.organization.id,
        scope: 'org',
      });
      showToast(`Added to ${selectedList.label}`);
    } else {
      const branchId = selectedList.branchId;
      if (!branchId) {
        showToast('Invalid branch list');
        return;
      }
      upsertHoliday({
        id: `holiday-${Date.now()}`,
        name: name.trim(),
        date,
        type,
        organizationId: session.organization.id,
        scope: 'branch',
        branchId,
        branchName: selectedList.branchName,
      });
      showToast(`Added to ${selectedList.label}`);
    }

    setName('');
    setDate('');
    setType('Company');
    setTick((n) => n + 1);
  };

  const onDelete = (id: string) => {
    removeHoliday(id, session);
    setTick((n) => n + 1);
    showToast('Holiday removed');
  };

  const body = (
    <div className="space-y-4">
      {toast ? (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
          {toast}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <div className="overflow-hidden rounded-xl border border-surface-200 bg-white">
          <p className="border-b border-surface-100 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-surface-400">
            Holiday lists
          </p>
          <ul className="divide-y divide-surface-100">
            {lists.map((list) => (
              <li key={list.id}>
                <button
                  type="button"
                  onClick={() => setListId(list.id)}
                  className={cn(
                    'flex w-full flex-col items-start px-3 py-3 text-left transition',
                    selectedList?.id === list.id ? 'bg-brand-50' : 'hover:bg-surface-50',
                  )}
                >
                  <span className="text-sm font-semibold text-surface-800">{list.label}</span>
                  <span className="text-xs text-surface-500">
                    {list.scope === 'org' ? 'All organization' : list.branchName ?? 'Branch'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <div>
            <h4 className="font-display text-base font-semibold text-surface-900">
              {selectedList?.label ?? 'Holidays'}
            </h4>
            <p className="text-sm text-surface-500">
              {selectedList?.scope === 'org'
                ? 'Holidays in this list apply to every branch and appear in onboarding as the org holiday list.'
                : 'Holidays in this list apply only to this branch and appear when that branch is selected in onboarding.'}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Holiday name"
            />
            <DatePicker label="Date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Select
              label="Type"
              options={HOLIDAY_TYPES.map((t) => ({ label: t, value: t }))}
              value={type}
              onChange={(e) => setType(e.target.value as Holiday['type'])}
            />
          </div>
          <Button onClick={addHoliday}>Add holiday</Button>

          <ul className="divide-y divide-surface-100 rounded-xl border border-surface-100">
            {holidays.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-surface-500">
                No holidays in this list yet
              </li>
            ) : (
              holidays.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-surface-800">{h.name}</p>
                    <p className="text-xs text-surface-500">
                      {formatDate(h.date)} · {h.type} ·{' '}
                      {h.scope === 'org' ? 'All org' : h.branchName ?? 'Branch'}
                    </p>
                  </div>
                  <button
                    type="button"
                    title="Delete"
                    onClick={() => onDelete(h.id)}
                    className="rounded-lg p-1.5 text-surface-400 transition hover:bg-danger-50 hover:text-danger-600"
                  >
                    <DeleteOutlineIcon className="!text-[18px]" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );

  if (compact) return body;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Holiday lists</CardTitle>
        <CardDescription>
          Maintain separate holiday lists per branch. These lists are assigned in Add Employee → Work
          Details.
        </CardDescription>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
