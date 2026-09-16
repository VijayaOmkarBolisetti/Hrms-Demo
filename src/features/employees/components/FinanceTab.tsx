import { useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import HistoryIcon from '@mui/icons-material/History';
import type {
  BankDetails,
  BonusItem,
  DeductionItem,
  Employee,
  MonthlySalaryItem,
  SalaryRevision,
} from '@/shared/types';
import {
  canEditProfileFinanceTab,
  compensationCopy,
  getBankDetails,
  getBonuses,
  getDeductions,
  getEmployeeCompensation,
  getMonthlySalary,
  getSalaryRevisions,
  patchEmployeeFinanceOverride,
  useSession,
} from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';
import { Button } from '@/components/ui';
import { EmptyBlock, InfoField, InfoGrid, ProfileSection } from './ProfileShared';
import {
  AddBonusModal,
  AddDeductionModal,
  AddMonthlySalaryModal,
  AddSalaryRevisionModal,
  EditBankDetailsModal,
} from './FinanceTabModals';

function formatMoney(amount: number, currency = 'INR') {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString('en-IN')}`;
  }
}

function revisionChangeLabel(revisions: SalaryRevision[], index: number) {
  const current = revisions[index];
  const previous = revisions[index + 1];
  if (!current || !previous || !previous.ctc) return null;
  const pct = ((current.ctc - previous.ctc) / previous.ctc) * 100;
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

type ModalKind = 'bank' | 'revision' | 'monthly' | 'bonus' | 'deduction' | null;

export function FinanceTab({ employee }: { employee: Employee }) {
  const { session } = useSession();
  const canEdit = canEditProfileFinanceTab(session, employee.id);
  const [tick, setTick] = useState(0);
  const [modal, setModal] = useState<ModalKind>(null);
  const refresh = () => setTick((n) => n + 1);

  const bank = useMemo(() => getBankDetails(employee), [employee, tick]);
  const revisions = useMemo(() => getSalaryRevisions(employee.id), [employee.id, tick]);
  const monthly = useMemo(() => getMonthlySalary(employee.id), [employee.id, tick]);
  const bonuses = useMemo(() => getBonuses(employee.id), [employee.id, tick]);
  const deductions = useMemo(() => getDeductions(employee.id), [employee.id, tick]);
  const compensation = useMemo(
    () => getEmployeeCompensation(employee.id),
    [employee.id, tick],
  );
  const copy = compensationCopy;

  const saveBank = (next: BankDetails) => {
    if (!canEdit) return;
    patchEmployeeFinanceOverride(employee.id, { bank: next });
    refresh();
  };

  const saveRevision = (item: Omit<SalaryRevision, 'id'>) => {
    if (!canEdit) return;
    const next: SalaryRevision[] = [
      { ...item, id: `${employee.id}-rev-${Date.now()}` },
      ...revisions,
    ];
    patchEmployeeFinanceOverride(employee.id, { salaryRevisions: next });
    refresh();
  };

  const removeRevision = (id: string) => {
    if (!canEdit) return;
    patchEmployeeFinanceOverride(employee.id, {
      salaryRevisions: revisions.filter((r) => r.id !== id),
    });
    refresh();
  };

  const saveMonthly = (item: Omit<MonthlySalaryItem, 'id'>) => {
    if (!canEdit) return;
    const next: MonthlySalaryItem[] = [
      { ...item, id: `${employee.id}-ms-${Date.now()}` },
      ...monthly,
    ];
    patchEmployeeFinanceOverride(employee.id, { monthlySalary: next });
    refresh();
  };

  const removeMonthly = (id: string) => {
    if (!canEdit) return;
    patchEmployeeFinanceOverride(employee.id, {
      monthlySalary: monthly.filter((m) => m.id !== id),
    });
    refresh();
  };

  const saveBonus = (item: Omit<BonusItem, 'id'>) => {
    if (!canEdit) return;
    const next: BonusItem[] = [{ ...item, id: `${employee.id}-bon-${Date.now()}` }, ...bonuses];
    patchEmployeeFinanceOverride(employee.id, { bonuses: next });
    refresh();
  };

  const removeBonus = (id: string) => {
    if (!canEdit) return;
    patchEmployeeFinanceOverride(employee.id, {
      bonuses: bonuses.filter((b) => b.id !== id),
    });
    refresh();
  };

  const saveDeduction = (item: Omit<DeductionItem, 'id'>) => {
    if (!canEdit) return;
    const next: DeductionItem[] = [
      { ...item, id: `${employee.id}-ded-${Date.now()}` },
      ...deductions,
    ];
    patchEmployeeFinanceOverride(employee.id, { deductions: next });
    refresh();
  };

  const removeDeduction = (id: string) => {
    if (!canEdit) return;
    patchEmployeeFinanceOverride(employee.id, {
      deductions: deductions.filter((d) => d.id !== id),
    });
    refresh();
  };

  return (
    <div className="space-y-4">
      {compensation?.payrollEnabled ? (
        <ProfileSection title="Compensation">
          <InfoGrid cols={4}>
            <InfoField label="Annual CTC" value={formatMoney(compensation.annualCtc)} />
            <InfoField label="Salary Structure" value={compensation.structureName} />
            <InfoField
              label="PF"
              value={
                compensation.pfEligible
                  ? compensation.pfCalculationMode === 'fixed'
                    ? `Fixed · ${formatMoney(compensation.pfFixedAmount || copy.defaultPfFixedAmount)} / month`
                    : `Statutory formula · ${formatMoney(compensation.pfMonthly)} / month`
                  : 'Not eligible'
              }
            />
            <InfoField
              label="ESI"
              value={compensation.esiEligible ? 'Eligible' : 'Not eligible'}
            />
          </InfoGrid>
        </ProfileSection>
      ) : null}

      <ProfileSection
        title="Bank Details"
        onEdit={canEdit ? () => setModal('bank') : undefined}
      >
        <InfoGrid cols={5}>
          <InfoField label="Bank Name" value={bank.bankName || '—'} />
          <InfoField label="Account Number" value={bank.accountNumber || '—'} />
          <InfoField label="Name of Account" value={bank.accountHolder || '—'} />
          <InfoField label="IFSC Code" value={bank.ifsc || '—'} />
          <InfoField label="PF Number" value={bank.pfNumber || '—'} />
          <InfoField label="UAN" value={bank.uan || '—'} />
        </InfoGrid>
      </ProfileSection>

      <div className="grid gap-4 lg:grid-cols-2">
        <ProfileSection
          title="Salary Revisions"
          actions={
            canEdit ? (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<AddIcon className="!text-[16px]" />}
                onClick={() => setModal('revision')}
              >
                Add
              </Button>
            ) : undefined
          }
        >
          {revisions.length === 0 ? (
            <EmptyBlock message="No salary revisions available." />
          ) : (
            <div className="space-y-2">
              {revisions.map((r, index) => {
                const change = revisionChangeLabel(revisions, index);
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl border border-surface-100 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-xs text-surface-500">{formatDate(r.effectiveDate)}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-surface-800">
                          CTC · {formatMoney(r.ctc, r.currency)}
                        </p>
                        {change ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            {change}
                          </span>
                        ) : index === revisions.length - 1 ? (
                          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                            Initial
                          </span>
                        ) : null}
                      </div>
                    </div>
                    {canEdit ? (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          className="rounded-md p-1 text-brand-600 hover:bg-brand-50"
                          onClick={() => setModal('revision')}
                          aria-label="Add salary revision"
                        >
                          <EditOutlinedIcon className="!text-[16px]" />
                        </button>
                        <button
                          type="button"
                          className="rounded-md p-1 text-danger-600 hover:bg-danger-50"
                          onClick={() => removeRevision(r.id)}
                          aria-label="Delete salary revision"
                        >
                          <DeleteOutlineIcon className="!text-[16px]" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </ProfileSection>

        <ProfileSection
          title="Monthly Salary"
          actions={
            canEdit ? (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<AddIcon className="!text-[16px]" />}
                onClick={() => setModal('monthly')}
              >
                Add
              </Button>
            ) : undefined
          }
        >
          {monthly.length === 0 ? (
            <EmptyBlock message="No monthly salary data available. Click the + button to add salary details." />
          ) : (
            <div className="space-y-2">
              {monthly.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-surface-100 px-3 py-2.5"
                >
                  <div>
                    <p className="text-xs text-surface-500">{m.month}</p>
                    <p className="mt-0.5 text-sm font-semibold text-surface-800">
                      {formatMoney(m.amount, m.currency)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-success-600">{m.status}</span>
                    {canEdit ? (
                      <>
                        <button
                          type="button"
                          className="rounded-md p-1 text-brand-600 hover:bg-brand-50"
                          onClick={() => setModal('monthly')}
                          aria-label="Add monthly salary"
                        >
                          <EditOutlinedIcon className="!text-[16px]" />
                        </button>
                        <button
                          type="button"
                          className="rounded-md p-1 text-danger-600 hover:bg-danger-50"
                          onClick={() => removeMonthly(m.id)}
                          aria-label="Delete monthly salary"
                        >
                          <DeleteOutlineIcon className="!text-[16px]" />
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ProfileSection>
      </div>

      <ProfileSection
        title="Bonus"
        actions={
          canEdit ? (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<AddIcon className="!text-[16px]" />}
              onClick={() => setModal('bonus')}
            >
              Add
            </Button>
          ) : undefined
        }
      >
        {bonuses.length === 0 ? (
          <EmptyBlock message="No bonus data available. Click the + button to add bonus details." />
        ) : (
          <div className="space-y-2">
            {bonuses.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-surface-100 px-3 py-2.5"
              >
                <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] text-surface-500">Date</p>
                    <p className="text-sm font-medium text-surface-800">{formatDate(b.date)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-surface-500">Amount</p>
                    <p className="text-sm font-semibold text-surface-800">
                      {formatMoney(b.amount, b.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-surface-500">Bonus Type</p>
                    <p className="text-sm font-medium text-surface-800">{b.title}</p>
                  </div>
                </div>
                {canEdit ? (
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      className="rounded-md p-1 text-brand-600 hover:bg-brand-50"
                      onClick={() => setModal('bonus')}
                      aria-label="Add bonus"
                    >
                      <EditOutlinedIcon className="!text-[16px]" />
                    </button>
                    <button
                      type="button"
                      className="rounded-md p-1 text-danger-600 hover:bg-danger-50"
                      onClick={() => removeBonus(b.id)}
                      aria-label="Delete bonus"
                    >
                      <DeleteOutlineIcon className="!text-[16px]" />
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </ProfileSection>

      <ProfileSection
        title="Deductions"
        actions={
          canEdit ? (
            <>
              <Button variant="outline" size="sm" leftIcon={<HistoryIcon className="!text-[16px]" />}>
                Show History
              </Button>
              <Button
                size="sm"
                leftIcon={<AddIcon className="!text-[16px]" />}
                onClick={() => setModal('deduction')}
              >
                Add Deduction
              </Button>
            </>
          ) : undefined
        }
      >
        {deductions.length === 0 ? (
          <EmptyBlock message="No active deductions. Click 'Add Deduction' to create one." />
        ) : (
          <div className="space-y-2">
            {deductions.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-xl border border-surface-100 px-3 py-2.5"
              >
                <div>
                  <p className="text-sm font-medium text-surface-800">{d.title}</p>
                  <p className="text-xs text-surface-500">
                    {d.type} · since {formatDate(d.startDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-surface-800">
                    {formatMoney(d.amount, d.currency)}
                  </p>
                  {canEdit ? (
                    <button
                      type="button"
                      className="rounded-md p-1 text-danger-600 hover:bg-danger-50"
                      onClick={() => removeDeduction(d.id)}
                      aria-label="Delete deduction"
                    >
                      <DeleteOutlineIcon className="!text-[16px]" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </ProfileSection>

      {canEdit ? (
        <>
          <EditBankDetailsModal
            open={modal === 'bank'}
            onClose={() => setModal(null)}
            bank={bank}
            onSave={saveBank}
          />
          <AddSalaryRevisionModal
            open={modal === 'revision'}
            onClose={() => setModal(null)}
            onSave={saveRevision}
          />
          <AddMonthlySalaryModal
            open={modal === 'monthly'}
            onClose={() => setModal(null)}
            onSave={saveMonthly}
          />
          <AddBonusModal
            open={modal === 'bonus'}
            onClose={() => setModal(null)}
            onSave={saveBonus}
          />
          <AddDeductionModal
            open={modal === 'deduction'}
            onClose={() => setModal(null)}
            employee={employee}
            onSave={saveDeduction}
          />
        </>
      ) : null}
    </div>
  );
}
