import { useEffect, useState } from 'react';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Button, Card, CardContent, Checkbox, Drawer, Modal, Select, ToggleCard } from '@/components/ui';
import {
  formatPayGroupsCopy,
  payGroupsCopy,
  type PayGroupPayScheduleConfig,
} from '@/shared/data';
import {
  EnabledDisabledStatus,
  PayScheduleDetailRow,
  RemunerationOption,
  YesNoStatus,
} from './payGroupUiShared';

const copy = payGroupsCopy.paySchedule;
const common = payGroupsCopy.common;

function LopExplainPopover({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-surface-900/40" onClick={onClose} />
      <div className="relative z-10 max-w-md rounded-xl border border-surface-200 bg-white p-5 shadow-xl">
        <h4 className="text-sm font-semibold text-surface-900">{copy.lopExplainTitle}</h4>
        <p className="mt-3 text-sm leading-relaxed text-surface-600">{copy.lopExplainBody}</p>
        <div className="mt-4 rounded-lg bg-surface-50 p-3 text-xs text-surface-600">
          {copy.lopExplainLines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p className="mt-2 font-semibold text-surface-800">{copy.lopExplainFormula}</p>
        </div>
        <div className="mt-4 flex justify-end">
          <Button size="sm" onClick={onClose}>
            {common.gotIt}
          </Button>
        </div>
      </div>
    </div>
  );
}

function AttendanceCutoffDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.attendanceCutoffTitle}
      width="max-w-md"
      footer={
        <Button variant="outline" onClick={onClose}>
          {common.close}
        </Button>
      }
    >
      <div className="space-y-4 text-sm text-surface-600">
        <p>{copy.attendanceCutoffBody}</p>
        <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
          <p className="text-xs font-semibold uppercase text-surface-400">
            {copy.attendanceCutoffExampleTitle}
          </p>
          <p className="mt-2">{copy.attendanceCutoffExampleBody}</p>
        </div>
        <div className="space-y-2">
          <p className="font-semibold text-surface-800">{copy.attendanceCutoffTimelineTitle}</p>
          {copy.attendanceCutoffTimeline.map((item, index) => (
            <div
              key={item}
              className={
                index === 0
                  ? 'rounded-lg border border-brand-100 bg-brand-50/40 px-3 py-2 text-xs'
                  : index === 1
                    ? 'rounded-lg border border-emerald-100 bg-emerald-50/40 px-3 py-2 text-xs'
                    : 'rounded-lg border border-amber-100 bg-amber-50/40 px-3 py-2 text-xs'
              }
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </Drawer>
  );
}

function ChangeEndDateModal({
  open,
  onClose,
  schedule,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  schedule: PayGroupPayScheduleConfig;
  onSave: (patch: Partial<PayGroupPayScheduleConfig>) => void;
}) {
  const [newEndDate, setNewEndDate] = useState(schedule.newCycleEndDate);
  const [cutoffDifferent, setCutoffDifferent] = useState(schedule.attendanceCutoffDifferent);
  const [cutoffInfoOpen, setCutoffInfoOpen] = useState(false);

  useEffect(() => {
    setNewEndDate(schedule.newCycleEndDate);
    setCutoffDifferent(schedule.attendanceCutoffDifferent);
  }, [schedule, open]);

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={copy.changeEndDateTitle}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={onClose}>
              {common.cancel}
            </Button>
            <Button
              onClick={() => {
                onSave({ newCycleEndDate: newEndDate, attendanceCutoffDifferent: cutoffDifferent });
                onClose();
              }}
            >
              {common.update}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-900">
            {formatPayGroupsCopy(copy.changeEndDateWarning, { period: schedule.lastPayrollRunTill })}
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase text-surface-400">
              {copy.lastFinalizedLabel}
            </p>
            <p className="mt-1 text-sm font-medium text-surface-900">
              {schedule.lastPayrollRunTill}
            </p>
          </div>

          <Select
            label={copy.newCycleEndDateLabel}
            value={newEndDate}
            onChange={(e) => setNewEndDate(e.target.value)}
            options={copy.newCycleEndDateOptions}
          />

          <div className="flex items-start gap-2 text-sm text-surface-700">
            <Checkbox
              className="mt-1"
              checked={cutoffDifferent}
              onCheckedChange={setCutoffDifferent}
              aria-label={copy.attendanceCutoffCheckbox}
            />
            <span>
              {copy.attendanceCutoffCheckbox}{' '}
              <button
                type="button"
                className="font-semibold text-brand-700 hover:underline"
                onClick={() => setCutoffInfoOpen(true)}
              >
                {copy.learnMore}
              </button>
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-surface-200">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-surface-50 text-xs uppercase text-surface-500">
                <tr>
                  {copy.cycleTableHeaders.map((header) => (
                    <th key={header} className="px-4 py-2">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {copy.cycleTableRows.map((row) => (
                  <tr key={row.unit}>
                    <td className="px-4 py-3 font-medium text-surface-700">{row.unit}</td>
                    <td className="px-4 py-3">{row.jul}</td>
                    <td className="px-4 py-3">{row.aug}</td>
                    <td className="px-4 py-3">{row.sep}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      <AttendanceCutoffDrawer open={cutoffInfoOpen} onClose={() => setCutoffInfoOpen(false)} />
    </>
  );
}

function UpdatePayScheduleDrawer({
  open,
  onClose,
  schedule,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  schedule: PayGroupPayScheduleConfig;
  onSave: (next: PayGroupPayScheduleConfig) => void;
}) {
  const [draft, setDraft] = useState(schedule);
  const [changeDateOpen, setChangeDateOpen] = useState(false);
  const [lopExplainOpen, setLopExplainOpen] = useState(false);

  useEffect(() => {
    setDraft(schedule);
  }, [schedule, open]);

  const patch = (patchValue: Partial<PayGroupPayScheduleConfig>) =>
    setDraft((prev) => ({ ...prev, ...patchValue }));

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        title={copy.drawerTitle}
        width="max-w-xl"
        footer={
          <>
            <Button variant="outline" onClick={onClose}>
              {common.cancel}
            </Button>
            <Button
              onClick={() => {
                onSave(draft);
                onClose();
              }}
            >
              {common.update}
            </Button>
          </>
        }
      >
        <div className="space-y-6">
          <section>
            <div className="mb-3 flex items-start justify-between gap-3">
              <h4 className="text-sm font-semibold text-surface-900">{copy.settingsSectionTitle}</h4>
              <button
                type="button"
                className="text-xs font-semibold text-brand-700 hover:underline"
                onClick={() => setChangeDateOpen(true)}
              >
                {copy.changeEndDate}
              </button>
            </div>
            <p className="mb-4 text-xs text-surface-500">
              {formatPayGroupsCopy(copy.payrollRunTill, { period: draft.lastPayrollRunTill })}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase text-surface-400">
                  {copy.runningPayrollSince}
                </p>
                <p className="mt-1 text-sm font-medium text-surface-800">
                  {draft.runningPayrollSince}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-surface-400">
                  {copy.payScheduleEndDate}
                </p>
                <p className="mt-1 text-sm font-medium text-surface-800">
                  {draft.payScheduleEndDate}
                </p>
              </div>
            </div>
          </section>

          <section>
            <h4 className="mb-3 text-sm font-semibold text-surface-900">{copy.payableDaysTitle}</h4>
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-xs text-amber-900">
              {copy.lopWarning}{' '}
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => setLopExplainOpen(true)}
              >
                {copy.explainHow}
              </button>
            </div>

            <div className="space-y-4">
              <Select
                label={copy.payDaysLabel}
                value={draft.payDaysInMonth}
                onChange={(e) => patch({ payDaysInMonth: e.target.value })}
                options={copy.payDaysOptions}
              />
              <ToggleCard
                label={copy.weeklyOffsLabel}
                description={copy.weeklyOffsHint}
                checked={draft.weeklyOffsPaid}
                onChange={(next) => patch({ weeklyOffsPaid: next })}
              />
              <ToggleCard
                label={copy.holidaysLabel}
                description={copy.holidaysHint}
                checked={draft.holidaysPaid}
                onChange={(next) => patch({ holidaysPaid: next })}
              />
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-center gap-2">
              <h4 className="text-sm font-semibold text-surface-900">{copy.remunerationTitle}</h4>
              <InfoOutlinedIcon className="!text-[16px] text-surface-400" />
            </div>
            <p className="mb-3 text-xs text-surface-500">{copy.remunerationHint}</p>
            <div className="space-y-3">
              {copy.remunerationTypes.map((type) => (
                <RemunerationOption
                  key={type.id}
                  label={type.label}
                  description={type.description}
                  checked={
                    type.id === 'annual'
                      ? draft.annualRemuneration
                      : type.id === 'monthly'
                        ? draft.monthlyRemuneration
                        : type.id === 'daily'
                          ? draft.dailyRemuneration
                          : draft.hourlyRemuneration
                  }
                  defaultType={type.isDefault}
                  onChange={(next) => {
                    if (type.id === 'annual') patch({ annualRemuneration: next });
                    if (type.id === 'monthly') patch({ monthlyRemuneration: next });
                    if (type.id === 'daily') patch({ dailyRemuneration: next });
                    if (type.id === 'hourly') patch({ hourlyRemuneration: next });
                  }}
                />
              ))}
            </div>
          </section>
        </div>
      </Drawer>

      <ChangeEndDateModal
        open={changeDateOpen}
        onClose={() => setChangeDateOpen(false)}
        schedule={draft}
        onSave={(patchValue) => patch(patchValue)}
      />
      <LopExplainPopover open={lopExplainOpen} onClose={() => setLopExplainOpen(false)} />
    </>
  );
}

export function PayScheduleTabContent({
  schedule,
  onSaveSchedule,
}: {
  schedule: PayGroupPayScheduleConfig;
  onSaveSchedule: (next: PayGroupPayScheduleConfig) => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const labels = copy.detailLabels;

  return (
    <>
      <Card className="border-surface-200/80 shadow-sm">
        <CardContent className="pt-2">
          <div className="mb-2 flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
              {copy.updateButton}
            </Button>
          </div>
          <PayScheduleDetailRow label={labels.runningSince} value={schedule.runningPayrollSince} />
          <PayScheduleDetailRow label={labels.endDate} value={schedule.payScheduleEndDate} />
          <PayScheduleDetailRow label={labels.payDays} value={schedule.payDaysInMonth} />
          <PayScheduleDetailRow
            label={labels.weeklyOffs}
            value={<YesNoStatus value={schedule.weeklyOffsPaid} />}
          />
          <PayScheduleDetailRow
            label={labels.holidays}
            value={<YesNoStatus value={schedule.holidaysPaid} />}
          />
          <PayScheduleDetailRow
            label={labels.annual}
            value={<EnabledDisabledStatus enabled={schedule.annualRemuneration} />}
          />
          <PayScheduleDetailRow
            label={labels.monthly}
            value={<EnabledDisabledStatus enabled={schedule.monthlyRemuneration} />}
          />
          <PayScheduleDetailRow
            label={labels.daily}
            value={<EnabledDisabledStatus enabled={schedule.dailyRemuneration} />}
          />
          <PayScheduleDetailRow
            label={labels.hourly}
            value={<EnabledDisabledStatus enabled={schedule.hourlyRemuneration} />}
          />
          <PayScheduleDetailRow label={labels.lopDeduction} value={schedule.lopDeduction} />
          <PayScheduleDetailRow
            label={labels.piece}
            value={<EnabledDisabledStatus enabled={schedule.pieceRemuneration} />}
          />
        </CardContent>
      </Card>

      <UpdatePayScheduleDrawer
        open={editOpen}
        onClose={() => setEditOpen(false)}
        schedule={schedule}
        onSave={onSaveSchedule}
      />
    </>
  );
}
