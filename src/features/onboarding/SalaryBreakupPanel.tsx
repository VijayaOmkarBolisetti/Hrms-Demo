import {
  compensationCopy,
  compensationSalaryBreakup,
  formatAmount,
  formatInr,
  type CompensationPfCalculationMode,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

export function SalaryBreakupPanel({
  annual,
  joiningDate,
  structurePresetId,
  pfEligible,
  esiEligible,
  pfCalculationMode = 'formula',
  pfFixedAmount,
  bonusIncluded,
  bonusAnnual,
  detailed,
  onDetailedChange,
}: {
  annual: number;
  joiningDate: string;
  structurePresetId: string;
  pfEligible: boolean;
  esiEligible: boolean;
  pfCalculationMode?: CompensationPfCalculationMode;
  pfFixedAmount?: number;
  bonusIncluded: boolean;
  bonusAnnual: number;
  detailed: boolean;
  onDetailedChange: (value: boolean) => void;
}) {
  const copy = compensationCopy;
  const safeBonus =
    bonusIncluded && bonusAnnual > 0 ? Math.min(bonusAnnual, Math.max(0, annual)) : 0;
  const regularAnnual = Math.max(0, annual - safeBonus);

  const breakup = compensationSalaryBreakup({
    annualCtc: regularAnnual > 0 ? regularAnnual : annual,
    structurePresetId,
    pfEligible,
    esiEligible,
    pfCalculationMode,
    pfFixedAmount: pfFixedAmount ?? copy.defaultPfFixedAmount,
  });

  const earningsTotalMonthly = breakup.monthly + Math.round(safeBonus / 12);
  const earningsTotalAnnual = breakup.annual + safeBonus;
  const netMonthly = Math.max(0, earningsTotalMonthly - (breakup.monthly - breakup.netMonthly));
  const netAnnual = Math.max(0, earningsTotalAnnual - (breakup.annual - breakup.netAnnual));

  return (
    <aside className="h-fit overflow-hidden rounded-2xl border border-surface-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-surface-100 bg-surface-50 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-surface-900">Salary Breakup</h3>
          <p className="mt-0.5 text-[10px] font-semibold tracking-wide text-surface-500 uppercase">
            Effective {joiningDate || '—'}
          </p>
          {breakup.structureName ? (
            <p className="mt-1 text-[10px] text-surface-500">{breakup.structureName}</p>
          ) : null}
        </div>
        <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-surface-600">
          Detailed
          <button
            type="button"
            role="switch"
            aria-checked={detailed}
            onClick={() => onDetailedChange(!detailed)}
            className={cn(
              'relative h-5 w-9 rounded-full transition',
              detailed ? 'bg-brand-500' : 'bg-surface-300',
            )}
          >
            <span
              className={cn(
                'absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition',
                detailed && 'translate-x-4',
              )}
            />
          </button>
        </label>
      </div>

      <div className="p-4">
        {!detailed ? (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between text-surface-600">
              <span>{copy.regularSalary}</span>
              <span className="font-semibold tabular-nums text-surface-900">
                {formatInr(regularAnnual)}
              </span>
            </div>
            <div className="flex items-center justify-between text-surface-600">
              <span>{copy.bonus}</span>
              <span className="font-semibold tabular-nums text-surface-900">
                {formatInr(safeBonus)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-surface-100 pt-3 font-bold text-surface-900">
              <span>{copy.totalSummary}</span>
              <span className="tabular-nums">{formatInr(annual)}</span>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-[1.2fr_1fr_1fr] gap-2 pb-2 text-[10px] font-semibold tracking-wide text-surface-500 uppercase">
              <span>Details</span>
              <span className="text-right">Monthly</span>
              <span className="text-right">Annually</span>
            </div>

            <p className="pt-1 text-[10px] font-semibold tracking-wide text-surface-500 uppercase">
              {copy.earningsHeading}
            </p>
            {breakup.earnings.map((row) => (
              <div
                key={row.key}
                className="grid grid-cols-[1.2fr_1fr_1fr] gap-2 text-xs text-surface-700"
              >
                <span>{row.label}</span>
                <span className="text-right tabular-nums">{formatAmount(row.monthly)}</span>
                <span className="text-right tabular-nums">{formatAmount(row.annual)}</span>
              </div>
            ))}
            {safeBonus > 0 ? (
              <div className="grid grid-cols-[1.2fr_1fr_1fr] gap-2 text-xs text-surface-700">
                <span>{copy.bonus}</span>
                <span className="text-right tabular-nums">
                  {formatAmount(Math.round(safeBonus / 12))}
                </span>
                <span className="text-right tabular-nums">{formatAmount(safeBonus)}</span>
              </div>
            ) : null}

            <div className="mt-1 grid grid-cols-[1.2fr_1fr_1fr] gap-2 border-t border-surface-100 pt-2 text-xs font-semibold text-surface-900">
              <span>{copy.totalLabel}</span>
              <span className="text-right tabular-nums">{formatInr(earningsTotalMonthly)}</span>
              <span className="text-right tabular-nums">{formatInr(earningsTotalAnnual)}</span>
            </div>

            {breakup.deductions.length > 0 && (
              <>
                <p className="pt-3 text-[10px] font-semibold tracking-wide text-surface-500 uppercase">
                  {copy.deductionsHeading}
                </p>
                {breakup.deductions.map((row) => (
                  <div
                    key={row.key}
                    className="grid grid-cols-[1.2fr_1fr_1fr] gap-2 text-xs text-surface-700"
                  >
                    <span>{row.label}</span>
                    <span className="text-right tabular-nums">{formatAmount(row.monthly)}</span>
                    <span className="text-right tabular-nums">{formatAmount(row.annual)}</span>
                  </div>
                ))}
              </>
            )}

            {esiEligible && !breakup.esiStatus.eligible ? (
              <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900">
                {breakup.esiStatus.warningBody}
              </p>
            ) : null}

            <div className="mt-2 grid grid-cols-[1.2fr_1fr_1fr] gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-xs font-bold text-brand-900">
              <span>{copy.netPayLabel}</span>
              <span className="text-right tabular-nums">{formatInr(netMonthly)}</span>
              <span className="text-right tabular-nums">{formatInr(netAnnual)}</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
