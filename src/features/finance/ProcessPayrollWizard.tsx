import { useEffect, useMemo, useState } from 'react';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import LockIcon from '@mui/icons-material/Lock';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { Button } from '@/components/ui';
import { formatInrPlain } from '@/features/finance/payrollFormatters';
import type { Employee } from '@/shared/types';
import { cn } from '@/shared/utils/cn';

/* ——— Payslip maths (demo, deterministic per employee) ——— */
export interface PayslipRow {
  emp: Employee;
  gross: number;
  basic: number;
  hra: number;
  special: number;
  pf: number;
  pt: number;
  tds: number;
  deductions: number;
  net: number;
  employerPf: number;
  payableDays: number;
  lopDays: number;
}

export function computePayslips(emps: Employee[], calendarDays: number): PayslipRow[] {
  return emps.map((emp, i) => {
    const seed = [...emp.id].reduce((a, c) => a + c.charCodeAt(0), 0);
    const gross = 30000 + ((seed * 37 + i * 1300) % 40) * 1000;
    const lopDays = i === 1 ? 2 : 0;
    const payable = calendarDays - lopDays;
    const g = Math.round((gross * payable) / calendarDays);
    const basic = Math.round(g * 0.5);
    const hra = Math.round(g * 0.2);
    const special = g - basic - hra;
    const pf = Math.min(1800, Math.round(basic * 0.12));
    const pt = 200;
    const tds = g > 50000 ? Math.round(g * 0.04) : 0;
    const deductions = pf + pt + tds;
    return {
      emp, gross: g, basic, hra, special, pf, pt, tds, deductions,
      net: g - deductions, employerPf: pf, payableDays: payable, lopDays,
    };
  });
}

export function payrollTotals(rows: PayslipRow[]) {
  const sum = (f: (r: PayslipRow) => number) => rows.reduce((a, r) => a + f(r), 0);
  return {
    cost: sum((r) => r.gross + r.employerPf),
    deductions: sum((r) => r.deductions),
    contributions: sum((r) => r.employerPf),
    net: sum((r) => r.net),
  };
}

const STAGES = [
  { t: 'Review inputs', d: 'Confirm changed data' },
  { t: 'Validations', d: 'Fix or accept warnings' },
  { t: 'Process', d: 'Calculate salaries' },
  { t: 'Review payslips', d: 'Check every employee' },
  { t: 'Lock payroll', d: 'Finalise & release' },
] as const;

const PROCESS_LOG = [
  'Fetching attendance & leave data',
  'Calculating payable days & LOP',
  'Applying salary structure, revisions & arrears',
  'Adding bonus, reimbursements & adhoc payments',
  'Computing PF, ESI, PT, LWF & TDS',
  'Generating payslips & net pay',
];

type StepInfo = { id: string; title: string; lastChange?: string };

export function ProcessPayrollWizard({
  open, onClose, cycleLabel, rangeLabel, calendarDays, employees, steps,
  processed, locked, onProcessed, onLocked, initialStage,
}: {
  initialStage?: number;
  open: boolean;
  onClose: () => void;
  cycleLabel: string;
  rangeLabel: string;
  calendarDays: number;
  employees: Employee[];
  steps: StepInfo[];
  processed: boolean;
  locked: boolean;
  onProcessed: () => void;
  onLocked: () => void;
}) {
  const [stage, setStage] = useState(0);
  const [reviewed, setReviewed] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState(0);
  const [verified, setVerified] = useState<Record<string, boolean>>({});
  const [slip, setSlip] = useState<PayslipRow | null>(null);
  const [confirmLock, setConfirmLock] = useState(false);
  const [openWarn, setOpenWarn] = useState<string | null>('bank');
  const [resolved, setResolved] = useState<Record<string, string>>({});
  const [bank, setBank] = useState({ acc: '', ifsc: '' });

  const rows = useMemo(() => computePayslips(employees, calendarDays), [employees, calendarDays]);
  const totals = useMemo(() => payrollTotals(rows), [rows]);

  useEffect(() => {
    if (!open) return;
    setStage(initialStage ?? (locked ? 4 : processed ? 3 : 0));
    setReviewed({});
    setVerified(locked ? Object.fromEntries(rows.map((r) => [r.emp.id, true])) : {});
    setProgress(0);
    setSlip(null);
    setConfirmLock(false);
    setOpenWarn('bank');
    setResolved({});
    setBank({ acc: '', ifsc: '' });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || stage !== 2) return;
    setProgress(0);
    const t = setInterval(() => setProgress((p) => Math.min(p + 1, PROCESS_LOG.length)), 650);
    return () => clearInterval(t);
  }, [open, stage]);

  useEffect(() => {
    if (stage === 2 && progress >= PROCESS_LOG.length) {
      const t = setTimeout(() => { onProcessed(); setStage(3); }, 600);
      return () => clearTimeout(t);
    }
  }, [stage, progress]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  const pending = steps.filter((s) => s.lastChange && !reviewed[s.id]);
  const verifiedCount = rows.filter((r) => verified[r.emp.id]).length;
  const allVerified = verifiedCount === rows.length;
  const busy = stage === 2 && progress < PROCESS_LOG.length;

  const nm = (r?: PayslipRow) => (r ? `${r.emp.firstName} ${r.emp.lastName}` : 'Employee');
  const warnings = [
    { id: 'bank', level: 'error' as const, title: 'Missing bank details', text: '1 employee has no bank account — salary cannot be paid by bank transfer.', who: rows[0], detail: 'Bank account number and IFSC are not on file.' },
    { id: 'lop', level: 'warn' as const, title: 'Loss of Pay changed', text: '1 employee has LOP days that differ from last month.', who: rows[1] ?? rows[0], detail: 'LOP: 2 days this month vs 0 last month. Salary reduced by 2/31 of gross.' },
    { id: 'prorata', level: 'warn' as const, title: 'Pro-rata salary', text: '1 new joiner will be paid for a partial month.', who: rows[rows.length - 1], detail: 'Joined mid-cycle. Salary is calculated only for days worked.' },
  ];
  const blocking = false;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-surface-50">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-surface-200 bg-white px-6 py-3">
        <div>
          <p className="text-base font-semibold text-surface-900">Process Payroll · {cycleLabel}</p>
          <p className="text-xs text-surface-500">{rangeLabel} · {employees.length} employees</p>
        </div>
        <div className="flex items-center gap-3">
          {locked && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <LockIcon className="!text-[14px]" /> Locked
            </span>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-lg p-2 text-surface-500 hover:bg-surface-100 disabled:opacity-40"
            aria-label="Close"
          >
            <CloseIcon />
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Stepper rail */}
        <aside className="hidden w-64 shrink-0 border-r border-surface-200 bg-white p-5 md:block">
          <ol className="space-y-1">
            {STAGES.map((s, i) => {
              const done = i < stage || (locked && i === 4);
              const active = i === stage;
              return (
                <li key={s.t} onClick={() => { if (busy || i === 2) return; if (locked ? i >= 3 : i < stage) setStage(i); }} className={cn('flex items-start gap-3 rounded-xl px-3 py-3', active && 'bg-brand-50', ((locked && i >= 3) || (!locked && i < stage && i !== 2)) && 'cursor-pointer hover:bg-surface-50')}>
                  <span
                    className={cn(
                      'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                      done ? 'bg-emerald-600 text-white' : active ? 'bg-brand-600 text-white' : 'bg-surface-100 text-surface-500',
                    )}
                  >
                    {done ? '✓' : i + 1}
                  </span>
                  <div>
                    <p className={cn('text-sm font-semibold', active ? 'text-brand-700' : 'text-surface-800')}>{s.t}</p>
                    <p className="text-[11px] text-surface-500">{s.d}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </aside>

        {/* Content */}
        <main className="min-w-0 flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-4xl space-y-4">
            {stage === 0 && (
              <>
                <Heading title="Review payroll inputs" sub="Steps with recent changes must be confirmed before processing." />
                <div className="grid gap-3 sm:grid-cols-2">
                  {steps.map((s, i) => {
                    const needs = !!s.lastChange;
                    const ok = !needs || reviewed[s.id];
                    return (
                      <div key={s.id} className={cn('rounded-2xl border bg-white p-4 shadow-sm', ok ? 'border-surface-200' : 'border-amber-300')}>
                        <div className="flex items-start gap-3">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                            {ok ? <CheckCircleIcon className="!text-[18px] text-emerald-600" /> : i + 1}
                          </span>
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-surface-900">{s.title}</p>
                            <p className="mt-0.5 text-xs text-surface-500">
                              {needs ? `Last changes: ${s.lastChange}` : 'No recent changes'}
                            </p>
                            {needs && !reviewed[s.id] && (
                              <Button size="sm" className="mt-3" onClick={() => setReviewed((r) => ({ ...r, [s.id]: true }))}>
                                Mark as reviewed
                              </Button>
                            )}
                            {needs && reviewed[s.id] && <p className="mt-2 text-xs font-medium text-emerald-600">Reviewed</p>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {stage === 1 && (
              <>
                <Heading title="Validations" sub={`${warnings.length} items need your attention. Fix them, ignore them, or check the payslip first.`} />
                <div className="space-y-3">
                  {warnings.map((w) => {
                    const isOpen = openWarn === w.id;
                    const done = resolved[w.id];
                    return (
                      <div key={w.id} className={cn('overflow-hidden rounded-2xl border bg-white shadow-sm', done ? 'border-emerald-200' : w.level === 'error' ? 'border-red-200' : 'border-amber-200')}>
                        <button type="button" onClick={() => setOpenWarn(isOpen ? null : w.id)} className="flex w-full items-start gap-3 p-4 text-left hover:bg-surface-50/60">
                          <span className={cn('rounded-full p-1.5', done ? 'bg-emerald-50 text-emerald-600' : w.level === 'error' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600')}>
                            {done ? <CheckCircleIcon className="!text-[20px]" /> : w.level === 'error' ? <ErrorOutlineIcon className="!text-[20px]" /> : <WarningAmberIcon className="!text-[20px]" />}
                          </span>
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-surface-900">{w.title}</p>
                            <p className="text-xs text-surface-600">{done ? done : w.text}</p>
                          </div>
                          <span className="text-xs font-medium text-brand-700">{isOpen ? 'Hide details' : 'View details'}</span>
                        </button>
                        {isOpen && (
                          <div className="border-t border-surface-100 bg-surface-50/50 p-4">
                            <p className="mb-2 text-[11px] font-semibold uppercase text-surface-500">Affected employee</p>
                            <div className="flex items-center justify-between rounded-xl border border-surface-200 bg-white px-3 py-2.5">
                              <div>
                                <p className="text-sm font-medium text-surface-900">{nm(w.who)}</p>
                                <p className="text-[11px] text-surface-500">{w.who?.emp.employeeId} · {w.who?.emp.designation} · {w.who?.emp.department}</p>
                              </div>
                              <span className="text-xs text-surface-600">{w.detail}</span>
                            </div>
                            {!done && w.id === 'bank' && (
                              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                                <input className="rounded-lg border border-surface-300 px-3 py-2 text-sm" placeholder="Account number" value={bank.acc} onChange={(e) => setBank({ ...bank, acc: e.target.value })} />
                                <input className="rounded-lg border border-surface-300 px-3 py-2 text-sm" placeholder="IFSC code" value={bank.ifsc} onChange={(e) => setBank({ ...bank, ifsc: e.target.value })} />
                                <Button size="sm" disabled={!bank.acc || !bank.ifsc} onClick={() => setResolved((r) => ({ ...r, bank: `Bank details added for ${nm(w.who)}.` }))}>Save details</Button>
                              </div>
                            )}
                            <div className="mt-3 flex flex-wrap gap-2">
                              {w.who && (
                                <Button size="sm" variant="outline" onClick={() => setSlip(w.who!)}>
                                  <ReceiptLongIcon className="!text-[15px]" /> View payslip
                                </Button>
                              )}
                              {!done && (
                                <Button size="sm" variant="outline" onClick={() => setResolved((r) => ({ ...r, [w.id]: 'Ignored — payroll will continue without this fix.' }))}>
                                  Ignore
                                </Button>
                              )}
                              {!done && w.id !== 'bank' && (
                                <Button size="sm" variant="outline" onClick={() => setStage(0)}>Go fix inputs</Button>
                              )}
                              {done && (
                                <Button size="sm" variant="outline" onClick={() => setResolved((r) => { const n = { ...r }; delete n[w.id]; return n; })}>Undo</Button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {stage === 2 && (
              <>
                <Heading title="Processing payroll" sub={`Calculating salaries for ${employees.length} employees…`} />
                <div className="rounded-2xl border border-surface-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 h-2 overflow-hidden rounded-full bg-surface-100">
                    <div className="h-full rounded-full bg-brand-600 transition-all duration-500" style={{ width: `${(progress / PROCESS_LOG.length) * 100}%` }} />
                  </div>
                  <ul className="space-y-2.5 text-sm">
                    {PROCESS_LOG.map((l, i) => (
                      <li key={l} className={cn('flex items-center gap-2.5', i < progress ? 'text-surface-900' : 'text-surface-400')}>
                        {i < progress ? <CheckCircleIcon className="!text-[18px] text-emerald-600" /> : <span className="h-[18px] w-[18px] rounded-full border-2 border-surface-300" />}
                        {l}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}

            {stage === 3 && (
              <>
                <Heading title="Review payslips" sub={locked ? "Locked payslips — open any employee to view details." : "Open each employee's payslip, check the numbers and mark it verified."} />
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <Stat label="Total payroll cost" v={formatInrPlain(totals.cost)} />
                  <Stat label="Total deductions" v={formatInrPlain(totals.deductions)} />
                  <Stat label="Employer contributions" v={formatInrPlain(totals.contributions)} />
                  <Stat label="Net pay" v={formatInrPlain(totals.net)} />
                </div>
                <div className="overflow-hidden rounded-2xl border border-surface-200 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-surface-200 px-4 py-3">
                    <p className="text-sm font-semibold">{locked ? `${rows.length} payslips · payroll locked` : `${verifiedCount} of ${rows.length} verified`}</p>
                    {!locked && (
                      <Button size="sm" variant="outline" onClick={() => setVerified(Object.fromEntries(rows.map((r) => [r.emp.id, true])))}>
                        Verify all
                      </Button>
                    )}
                  </div>
                  <table className="w-full text-sm">
                    <thead className="bg-surface-50 text-left text-[11px] uppercase text-surface-500">
                      <tr>
                        <th className="px-4 py-2">Employee</th>
                        <th className="px-4 py-2 text-right">Gross</th>
                        <th className="px-4 py-2 text-right">Deductions</th>
                        <th className="px-4 py-2 text-right">Net pay</th>
                        <th className="px-4 py-2">Status</th>
                        <th className="px-4 py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.emp.id} className="border-t border-surface-100 hover:bg-surface-50/60">
                          <td className="px-4 py-3">
                            <p className="font-medium text-surface-900">{r.emp.firstName} {r.emp.lastName}</p>
                            <p className="text-[11px] text-surface-500">{r.emp.employeeId} · {r.emp.designation}</p>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatInrPlain(r.gross)}</td>
                          <td className="px-4 py-3 text-right tabular-nums text-red-600">{formatInrPlain(r.deductions)}</td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatInrPlain(r.net)}</td>
                          <td className="px-4 py-3">
                            {verified[r.emp.id]
                              ? <span className="text-xs font-medium text-emerald-600">Verified</span>
                              : <span className="text-xs text-amber-600">Pending</span>}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button size="sm" variant="outline" onClick={() => setSlip(r)}>
                              <ReceiptLongIcon className="!text-[15px]" /> Payslip
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {stage === 4 && (
              <>
                <Heading title={locked ? 'Payroll locked' : 'Lock payroll'} sub={locked ? 'This cycle is final. Payslips are ready for release.' : 'Locking finalises salaries for this cycle. Inputs can no longer be changed.'} />
                <div className="rounded-2xl border border-surface-200 bg-white p-6 text-center shadow-sm">
                  <span className={cn('mx-auto flex h-14 w-14 items-center justify-center rounded-full', locked ? 'bg-emerald-50 text-emerald-600' : 'bg-brand-50 text-brand-600')}>
                    <LockIcon fontSize="large" />
                  </span>
                  <p className="mt-3 text-2xl font-bold tabular-nums">{formatInrPlain(totals.net)}</p>
                  <p className="text-xs text-surface-500">Net pay · {rows.length} employees</p>
                  {!locked && (
                    <label className="mx-auto mt-5 flex max-w-md cursor-pointer items-start gap-2 text-left text-sm text-surface-700">
                      <input type="checkbox" className="mt-1" checked={confirmLock} onChange={(e) => setConfirmLock(e.target.checked)} />
                      I have reviewed all payslips and want to lock payroll for {cycleLabel}.
                    </label>
                  )}
                  {locked && <p className="mt-4 text-sm font-medium text-emerald-700">Payroll for {cycleLabel} is locked.</p>}
                </div>
              </>
            )}
          </div>
        </main>

        {/* Payslip drawer */}
        {slip && (
          <div className="absolute inset-0 z-10 flex justify-end bg-surface-900/30" onClick={() => setSlip(null)}>
            <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-lg font-semibold">{slip.emp.firstName} {slip.emp.lastName}</p>
                  <p className="text-xs text-surface-500">{slip.emp.employeeId} · {slip.emp.designation} · Payslip {cycleLabel}</p>
                </div>
                <button type="button" onClick={() => setSlip(null)} className="rounded-lg p-1 hover:bg-surface-100"><CloseIcon /></button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <Mini k="Payable days" v={`${slip.payableDays} / ${calendarDays}`} />
                <Mini k="LOP days" v={String(slip.lopDays)} />
              </div>
              <Section title="Earnings" items={[['Basic', slip.basic], ['HRA', slip.hra], ['Special allowance', slip.special]]} total={['Gross earnings', slip.gross]} />
              <Section title="Deductions" items={[['Provident Fund', slip.pf], ['Professional Tax', slip.pt], ['TDS', slip.tds]]} total={['Total deductions', slip.deductions]} red />
              <div className="mt-4 flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3">
                <span className="text-sm font-semibold text-brand-800">Net pay</span>
                <span className="text-lg font-bold tabular-nums text-brand-800">{formatInrPlain(slip.net)}</span>
              </div>
              <Button
                className="mt-4 w-full"
                onClick={() => { if (!locked) setVerified((v) => ({ ...v, [slip.emp.id]: true })); setSlip(null); }}
              >
                {verified[slip.emp.id] ? (locked ? 'Close' : 'Verified ✓') : 'Mark as verified'}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="flex items-center justify-between border-t border-surface-200 bg-white px-6 py-3">
        <p className="text-xs text-surface-500">
          {stage === 0 && pending.length > 0 && `${pending.length} step(s) still need review`}
          {stage === 1 && `${warnings.filter((w) => !resolved[w.id]).length} warning(s) open — you can ignore them and continue`}
          {stage === 3 && !locked && !allVerified && `${rows.length - verifiedCount} payslip(s) not verified yet`}
        </p>
        <div className="flex gap-2">
          {stage === 0 && (<><Button variant="outline" size="sm" onClick={onClose}>Cancel</Button><Button size="sm" disabled={pending.length > 0} onClick={() => setStage(1)}>Continue</Button></>)}
          {stage === 1 && (<><Button variant="outline" size="sm" onClick={() => setStage(0)}>Back</Button><Button size="sm" disabled={blocking} onClick={() => setStage(2)}>Process payroll</Button></>)}
          {stage === 3 && locked && (<><Button variant="outline" size="sm" onClick={() => setStage(4)}>Lock summary</Button><Button size="sm" onClick={onClose}>Done</Button></>)}
          {stage === 3 && !locked && (<><Button variant="outline" size="sm" onClick={() => setStage(1)}>Back</Button><Button variant="outline" size="sm" onClick={onClose}>Save & close</Button><Button size="sm" disabled={!allVerified} onClick={() => setStage(4)}>Continue to lock</Button></>)}
          {stage === 4 && !locked && (<><Button variant="outline" size="sm" onClick={() => setStage(3)}>Back</Button><Button size="sm" disabled={!confirmLock} onClick={() => { onLocked(); }}><LockIcon className="!text-[16px]" /> Lock payroll</Button></>)}
          {stage === 4 && locked && (<><Button variant="outline" size="sm" onClick={() => setStage(3)}>View payslips</Button><Button size="sm" onClick={onClose}>Done</Button></>)}
        </div>
      </footer>
    </div>
  );
}

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h2 className="text-xl font-semibold text-surface-900">{title}</h2>
      <p className="text-sm text-surface-500">{sub}</p>
    </div>
  );
}
function Stat({ label, v }: { label: string; v: string }) {
  return (
    <div className="rounded-2xl border border-surface-200 bg-white p-3 shadow-sm">
      <p className="text-[11px] uppercase text-surface-400">{label}</p>
      <p className="mt-1 text-base font-semibold tabular-nums">{v}</p>
    </div>
  );
}
function Mini({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-lg bg-surface-50 px-3 py-2">
      <p className="text-surface-500">{k}</p>
      <p className="font-semibold text-surface-900">{v}</p>
    </div>
  );
}
function Section({ title, items, total, red }: { title: string; items: [string, number][]; total: [string, number]; red?: boolean }) {
  return (
    <div className="mt-5">
      <p className="mb-2 text-xs font-semibold uppercase text-surface-500">{title}</p>
      <div className="divide-y divide-surface-100 rounded-xl border border-surface-200 text-sm">
        {items.map(([k, v]) => (
          <div key={k} className="flex justify-between px-3 py-2"><span>{k}</span><span className="tabular-nums">{formatInrPlain(v)}</span></div>
        ))}
        <div className={cn('flex justify-between bg-surface-50 px-3 py-2 font-semibold', red && 'text-red-600')}>
          <span>{total[0]}</span><span className="tabular-nums">{formatInrPlain(total[1])}</span>
        </div>
      </div>
    </div>
  );
}
