import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTable,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/ui';
import {
  buildCompensationForecastRows,
  compensationAdjustmentTypes,
  compensationAdjustmentsStorageKey,
  compensationDomainsCopy,
  getCompensationDomainsBaseForecast,
  getVisibleEmployees,
  toEmployeeSelectOptions,
  prevCompensationMonthKey,
  useSession,
  type CompensationAdjustment,
  type CompensationAdjustmentType,
  type CompensationForecastRow,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';
import { cn } from '@/shared/utils/cn';
import { formatInrPlain } from '@/features/finance/payrollFormatters';

function readCompensationAdjustments(key: string): CompensationAdjustment[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw) as CompensationAdjustment[];
  } catch {
    return [];
  }
}

export function CompensationDomainsPanel() {
  const { session } = useSession();
  const copy = compensationDomainsCopy;
  const canManage = session.isOrgAdmin || session.isBranchAdmin;
  const storageKey = compensationAdjustmentsStorageKey(session);
  const baseRows = useMemo(() => getCompensationDomainsBaseForecast(session), [session]);
  const monthOptions = useMemo(
    () => baseRows.map((row) => ({ label: row.monthLabel, value: row.monthKey })),
    [baseRows],
  );
  const employeeOptions = useMemo(
    () => [
      { label: copy.employeePlaceholder, value: '' },
      ...toEmployeeSelectOptions(getVisibleEmployees(session), {
        showEmployeeId: true,
      }),
    ],
    [copy.employeePlaceholder, session],
  );

  const [adjustments, setAdjustments] = useState<CompensationAdjustment[]>(() =>
    readCompensationAdjustments(storageKey),
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [monthKey, setMonthKey] = useState(baseRows[0]?.monthKey ?? '');
  const [adjustmentType, setAdjustmentType] = useState<CompensationAdjustmentType>('bonus');
  const [employeeId, setEmployeeId] = useState('');
  const [compensationCountImpact, setCompensationCountImpact] = useState('0');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setAdjustments(readCompensationAdjustments(storageKey));
  }, [storageKey]);

  const rows = useMemo(
    () => buildCompensationForecastRows(baseRows, adjustments),
    [baseRows, adjustments],
  );

  const notesRows = rows.filter((row) => row.increaseReasons.length > 0);

  const columns: TableColumn<CompensationForecastRow>[] = [
    { key: 'month', header: copy.columns.month, render: (r) => r.monthLabel },
    {
      key: 'estimated',
      header: copy.columns.estimatedAmount,
      render: (r) => (
        <span className="font-semibold tabular-nums">{formatInrPlain(r.estimatedAmount)}</span>
      ),
    },
    {
      key: 'count',
      header: copy.columns.compensationCount,
      render: (r) => (
        <span
          className={cn(
            r.compensationCountDelta !== 0 && 'font-semibold text-brand-700',
          )}
        >
          {r.compensationCount}
          {r.compensationCountDelta !== 0 ? ` (${r.compensationCountDelta > 0 ? '+' : ''}${r.compensationCountDelta})` : ''}
        </span>
      ),
    },
    {
      key: 'fixed',
      header: copy.columns.fixedPay,
      render: (r) => (
        <span className={cn('tabular-nums', r.adjustmentFixedPay !== 0 && 'font-semibold text-brand-700')}>
          {formatInrPlain(r.fixedPay)}
        </span>
      ),
    },
    {
      key: 'bonus',
      header: copy.columns.bonusVariablePay,
      render: (r) => (
        <span className={cn('tabular-nums', r.adjustmentBonus !== 0 && 'font-semibold text-brand-700')}>
          {formatInrPlain(r.bonusVariablePay)}
        </span>
      ),
    },
    {
      key: 'other',
      header: copy.columns.other,
      render: (r) => (
        <span className={cn('tabular-nums', r.adjustmentOther !== 0 && 'font-semibold text-brand-700')}>
          {formatInrPlain(r.other)}
        </span>
      ),
    },
  ];

  const resetForm = () => {
    setEditingId(null);
    setMonthKey(baseRows[0]?.monthKey ?? '');
    setAdjustmentType('bonus');
    setEmployeeId('');
    setCompensationCountImpact('0');
    setAmount('');
    setReason('');
    setIsRecurring(false);
    setFormError('');
  };

  const openEditModal = (adjId: string) => {
    const adj = adjustments.find((a) => a.id === adjId);
    if (!adj) return;
    setEditingId(adjId);
    setMonthKey(adj.monthKey);
    setAdjustmentType(adj.type);
    setEmployeeId(adj.employeeId ?? '');
    setCompensationCountImpact(String(adj.compensationCountImpact ?? 0));
    setAmount(String(Math.abs(adj.amountInr)));
    setReason(adj.reason);
    setIsRecurring(adj.isRecurring ?? adj.type === 'new_joiner');
    setFormError('');
    setModalOpen(true);
  };

  const deleteAdjustment = (adjId: string) => {
    const updated = adjustments.filter((a) => a.id !== adjId);
    setAdjustments(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch { /* ignore */ }
  };

  useEffect(() => {
    if (editingId) return;
    if (adjustmentType === 'new_joiner') {
      setCompensationCountImpact('1');
      setIsRecurring(true);
    } else if (adjustmentType === 'employee_exit') {
      setCompensationCountImpact('-1');
      setIsRecurring(false);
    } else if (compensationCountImpact === '1' || compensationCountImpact === '-1') {
      setCompensationCountImpact('0');
    }
  }, [adjustmentType, editingId]);

  const saveAdjustment = () => {
    setFormError('');
    const parsedAmount = Number(amount.replace(/,/g, ''));
    const parsedCountImpact = Number(compensationCountImpact || '0');
    if (!monthKey) {
      setFormError('Please select a month.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!Number.isFinite(parsedCountImpact)) {
      setFormError('Please enter a valid compensation count impact.');
      return;
    }
    if (reason.trim().length < 3) {
      setFormError('Reason must be at least 3 characters.');
      return;
    }

    const selectedEmployee = employeeOptions.find((option) => option.value === employeeId);
    const signedAmount =
      adjustmentType === 'employee_exit' ? -Math.abs(parsedAmount) : Math.abs(parsedAmount);

    const next: CompensationAdjustment = {
      id: editingId ?? `adj-${Date.now()}`,
      monthKey,
      type: adjustmentType,
      amountInr: Math.round(signedAmount),
      reason: reason.trim(),
      isRecurring,
      employeeId: employeeId || undefined,
      employeeName: employeeId ? selectedEmployee?.label.split(' (')[0] : undefined,
      compensationCountImpact: parsedCountImpact || undefined,
    };

    let updated: CompensationAdjustment[];
    if (editingId) {
      const original = adjustments.find((a) => a.id === editingId);
      const isOriginalRecurring = original?.isRecurring ?? original?.type === 'new_joiner';
      const monthChanged = original && original.monthKey !== monthKey;

      if (isOriginalRecurring && isRecurring && monthChanged && original) {
        const isMoveForward = monthKey > original.monthKey;
        if (isMoveForward) {
          // new start is later: cap original up to month before the new start
          const cappedOriginal: CompensationAdjustment = {
            ...original,
            endMonthKey: prevCompensationMonthKey(monthKey),
          };
          updated = [
            ...adjustments.filter((a) => a.id !== editingId),
            cappedOriginal,
            next,
          ];
        } else {
          // new start is earlier: new record starts from earlier month, discard original
          updated = [...adjustments.filter((a) => a.id !== editingId), next];
        }
      } else {
        updated = adjustments.map((a) => (a.id === editingId ? next : a));
      }
    } else {
      updated = [...adjustments, next];
    }
    setAdjustments(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
    setModalOpen(false);
    resetForm();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-semibold text-surface-900">{copy.pageTitle}</h3>
          <p className="mt-1 text-sm text-surface-500">{copy.pageSubtitle}</p>
        </div>
        {canManage && (
          <Button
            size="sm"
            leftIcon={<AddIcon className="!text-[16px]" />}
            onClick={() => {
              resetForm();
              setModalOpen(true);
            }}
          >
            {copy.addAdjustmentButton}
          </Button>
        )}
      </div>

      <DataTable columns={columns} data={rows} emptyTitle="No forecast data" />

      <Card className="border-surface-200/80 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{copy.increaseNotesTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {notesRows.length === 0 ? (
            <p className="text-sm text-surface-500">{copy.increaseNotesEmpty}</p>
          ) : (
            notesRows.map((row) => (
              <div
                key={row.monthKey}
                className="rounded-xl border border-amber-100 bg-amber-50/60 px-4 py-3 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-surface-900">{row.monthLabel}</p>
                  <p className="text-sm font-bold tabular-nums text-brand-700">
                    {formatInrPlain(row.estimatedAmount)}
                  </p>
                </div>

                {row.oneTimeReasons.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-surface-400">
                      One-time adjustments
                    </p>
                    <ul className="space-y-1.5">
                      {row.oneTimeReasons.map((item) => (
                        <li key={item.adjId} className="flex items-start justify-between gap-2">
                          <span className="flex items-start gap-2 text-sm text-surface-700">
                            <span className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                            {item.label}
                          </span>
                          {canManage && (
                            <span className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(item.adjId)}
                                className="rounded p-0.5 text-surface-400 hover:bg-surface-100 hover:text-brand-600 transition-colors"
                                title="Edit"
                              >
                                <EditOutlinedIcon className="!text-[15px]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteAdjustment(item.adjId)}
                                className="rounded p-0.5 text-surface-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                                title="Delete"
                              >
                                <DeleteOutlineIcon className="!text-[15px]" />
                              </button>
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {row.joinMonthReasons.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-surface-400">
                      {copy.recurringNotesSection}
                    </p>
                    <ul className="space-y-1.5">
                      {row.joinMonthReasons.map((item) => (
                        <li key={item.adjId} className="flex items-start justify-between gap-2">
                          <span className="flex items-start gap-2 text-sm text-surface-700">
                            <span className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-green-500" />
                            {item.label}
                          </span>
                          {canManage && (
                            <span className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(item.adjId)}
                                className="rounded p-0.5 text-surface-400 hover:bg-surface-100 hover:text-brand-600 transition-colors"
                                title="Edit"
                              >
                                <EditOutlinedIcon className="!text-[15px]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteAdjustment(item.adjId)}
                                className="rounded p-0.5 text-surface-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                                title="Delete"
                              >
                                <DeleteOutlineIcon className="!text-[15px]" />
                              </button>
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {row.recurringReasons.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-surface-400">
                      {copy.carriedForwardNotesSection}
                    </p>
                    <ul className="space-y-1.5">
                      {row.recurringReasons.map((item) => (
                        <li key={item.adjId} className="flex items-start justify-between gap-2">
                          <span className="flex items-start gap-2 text-sm text-surface-500 italic">
                            <span className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-brand-400" />
                            {item.label}
                          </span>
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => openEditModal(item.adjId)}
                              className="shrink-0 rounded p-0.5 text-surface-400 hover:bg-surface-100 hover:text-brand-600 transition-colors"
                              title="Edit original join entry"
                            >
                              <EditOutlinedIcon className="!text-[15px]" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingId ? copy.editModalTitle : copy.modalTitle}
        description={copy.modalDescription}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              {copy.cancelButton}
            </Button>
            <Button onClick={saveAdjustment}>{copy.saveButton}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label={copy.monthLabel}
            value={monthKey}
            onChange={(e) => setMonthKey(e.target.value)}
            options={monthOptions}
          />
          <Select
            label={copy.typeLabel}
            value={adjustmentType}
            onChange={(e) => setAdjustmentType(e.target.value as CompensationAdjustmentType)}
            options={compensationAdjustmentTypes}
          />
          <div>
            <p className="mb-1.5 text-sm font-medium text-surface-700">{copy.recurrenceLabel}</p>
            <div className="flex rounded-xl border border-surface-200 bg-surface-50 p-1">
              <button
                type="button"
                onClick={() => setIsRecurring(false)}
                className={cn(
                  'flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  !isRecurring
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-surface-600 hover:text-surface-900',
                )}
              >
                {copy.recurrenceOneTime}
              </button>
              <button
                type="button"
                onClick={() => setIsRecurring(true)}
                className={cn(
                  'flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isRecurring
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-surface-600 hover:text-surface-900',
                )}
              >
                {copy.recurrenceRecurring}
              </button>
            </div>
            <p className="mt-1.5 text-xs text-surface-500">
              {isRecurring ? copy.recurrenceRecurringHint : copy.recurrenceOneTimeHint}
            </p>
          </div>
          <Select
            label={copy.employeeLabel}
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            options={employeeOptions}
          />
          <Input
            label={copy.headcountImpactLabel}
            type="number"
            value={compensationCountImpact}
            onChange={(e) => setCompensationCountImpact(e.target.value)}
            placeholder="0"
          />
          <Input
            label={copy.amountLabel}
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="50000"
          />
          <Textarea
            label={copy.reasonLabel}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={copy.reasonPlaceholder}
            rows={3}
          />
          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
