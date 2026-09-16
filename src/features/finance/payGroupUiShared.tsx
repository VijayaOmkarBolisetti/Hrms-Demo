import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { Checkbox } from '@/components/ui';
import { payGroupsCopy } from '@/shared/data';
import { cn } from '@/shared/utils/cn';

const copy = payGroupsCopy;

export function YesNoStatus({ value }: { value: boolean }) {
  if (value) {
    return (
      <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600">
        <CheckCircleIcon className="!text-[16px]" />
        {copy.common.yes}
      </span>
    );
  }
  return <span className="text-sm font-medium text-surface-400">{copy.common.disabled}</span>;
}

export function EnabledDisabledStatus({ enabled }: { enabled: boolean }) {
  if (enabled) {
    return (
      <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600">
        <CheckCircleIcon className="!text-[16px]" />
        {copy.common.enabled}
      </span>
    );
  }
  return <span className="text-sm font-medium text-surface-400">{copy.common.disabled}</span>;
}

export function ConfigStatus({ enabled }: { enabled: boolean }) {
  return <EnabledDisabledStatus enabled={enabled} />;
}

export function OverrideBadge({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
      {copy.common.overrideBadge}
    </span>
  );
}

export function FormulaBlock({ lines }: { lines: string[] }) {
  return (
    <div className="space-y-1.5 rounded-lg border border-surface-200 bg-surface-50/80 px-3 py-3 font-mono text-xs text-surface-700">
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}

export function PayScheduleDetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="grid gap-1 border-b border-surface-100 py-3 sm:grid-cols-[220px_1fr] sm:gap-4">
      <p className="text-sm text-surface-500">{label}</p>
      <div className="text-sm font-medium text-surface-900">{value}</div>
    </div>
  );
}

export function SummarySection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-surface-200 bg-white px-4 py-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-surface-900">{title}</h4>
        <OpenInNewIcon className="!text-[16px] text-brand-600" />
      </div>
      {children}
    </div>
  );
}

export function RemunerationOption({
  label,
  description,
  checked,
  defaultType,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  defaultType?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer gap-3 rounded-xl border px-4 py-3 transition',
        checked ? 'border-brand-200 bg-brand-50/40' : 'border-surface-200 bg-white',
      )}
    >
      <Checkbox
        className="mt-1"
        checked={checked}
        onCheckedChange={onChange}
        aria-label={label}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-sm font-semibold text-surface-900">{label}</span>
          {defaultType && (
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
              {copy.common.defaultBadge}
            </span>
          )}
        </span>
        <span className="mt-1 block text-xs text-surface-500">{description}</span>
      </span>
    </label>
  );
}
