import { useEffect, useMemo, useRef, useState } from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LaunchIcon from '@mui/icons-material/Launch';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import {
  Button,
  Card,
  CardContent,
  Checkbox,
  Drawer,
  SearchBox,
  Select,
  ToggleCard,
} from '@/components/ui';
import {
  formatTaxesDeductionsCopy,
  payGroupsCopy,
  taxesDeductionsCopy,
  taxesDeductionsContextMenuActions,
  taxesDeductionsDayOptions,
  taxesDeductionsEmployeeColumns,
  taxesDeductionsEmployeeFilters,
  taxesDeductionsEmployeeRows,
  taxesDeductionsInvestmentFilterOptions,
  taxesDeductionsInvestmentRows,
  taxesDeductionsItDefaults,
  taxesDeductionsMonthOptions,
  taxesDeductionsProofEmployeeRows,
  taxesDeductionsSummary,
  taxesDeductionsTaxRegimeDefaults,
  type InvestmentDeductionRow,
  type ItDeclarationSettings,
  type TaxRegimeSettings,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

const summary = taxesDeductionsSummary;
const copy = taxesDeductionsCopy;
const common = payGroupsCopy.common;
const columns = taxesDeductionsEmployeeColumns;

function TaxesDrawerFooter({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex justify-end gap-2">
      <Button variant="outline" onClick={onClose}>
        {common.cancel}
      </Button>
      <Button onClick={onClose}>{common.update}</Button>
    </div>
  );
}

type TaxesPanel =
  | 'learn-how'
  | 'it-due-date'
  | 'it-employee-level'
  | 'proof-employee-level'
  | 'tax-regime'
  | 'investment-visibility'
  | null;

const contextMenuActions = taxesDeductionsContextMenuActions as Record<string, TaxesPanel>;

function CheckRow({ text, checked = true }: { text: string; checked?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-sm text-surface-700">
      <CheckCircleOutlineIcon
        className={cn('!text-[16px]', checked ? 'text-emerald-500' : 'text-surface-300')}
      />
      {text}
    </div>
  );
}

function InlineSelect({
  value,
  onChange,
  options,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'mx-1 inline-block rounded border border-surface-200 bg-white px-2 py-0.5 text-sm text-surface-800',
        className,
      )}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

function ContextMenu({ onSelect }: { onSelect: (action: TaxesPanel) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const items = Object.keys(contextMenuActions);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-surface-500 hover:bg-surface-100"
      >
        <MoreVertIcon className="!text-[20px]" />
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-20 min-w-[260px] rounded-xl border border-surface-200 bg-white py-1 shadow-lg">
          {items.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setOpen(false);
                const action = contextMenuActions[item];
                if (action) onSelect(action);
              }}
              className="w-full px-4 py-2.5 text-left text-sm text-surface-700 hover:bg-surface-50"
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function LearnHowDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.learnHowDrawerTitle}
      description={copy.learnHowDrawerDescription}
      width="max-w-md"
      footer={<Button onClick={onClose}>{common.update}</Button>}
    >
      <ul className="space-y-3 text-sm text-surface-700">
        {copy.learnHowPoints.map((point) => (
          <li key={point} className="flex gap-2">
            <LaunchIcon className="!text-[16px] mt-0.5 shrink-0 text-brand-600" />
            {point}
          </li>
        ))}
      </ul>
    </Drawer>
  );
}

function EmployeeLevelDrawer({
  open,
  onClose,
  variant,
}: {
  open: boolean;
  onClose: () => void;
  variant: 'declaration' | 'proof';
}) {
  const isDeclaration = variant === 'declaration';
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  const sourceRows = isDeclaration ? taxesDeductionsEmployeeRows : taxesDeductionsProofEmployeeRows;

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return sourceRows;
    return sourceRows.filter(
      (row) =>
        row.name.toLowerCase().includes(needle) ||
        row.employeeNumber.toLowerCase().includes(needle) ||
        row.department.toLowerCase().includes(needle),
    );
  }, [query, sourceRows]);

  const toggleRow = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isDeclaration ? copy.itEmployeeDrawerTitle : copy.proofEmployeeDrawerTitle}
      description={
        isDeclaration ? copy.itEmployeeDrawerDescription : copy.proofEmployeeDrawerDescription
      }
      width="max-w-2xl"
      footer={<TaxesDrawerFooter onClose={onClose} />}
    >
      <div className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-2">
          {taxesDeductionsEmployeeFilters.map((filterLabel) => (
            <Select
              key={filterLabel}
              label={filterLabel}
              value="all"
              onChange={() => undefined}
              options={[{ label: copy.filterAllLabel, value: 'all' }]}
            />
          ))}
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder={copy.searchPlaceholder} />
        <div className="flex items-start gap-2 rounded-lg border border-sky-100 bg-sky-50 px-3 py-2.5 text-sm text-sky-800">
          <InfoOutlinedIcon className="!text-[18px] shrink-0" />
          {isDeclaration ? copy.itEmployeeBanner : copy.proofEmployeeBanner}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="soft">
            {isDeclaration ? copy.unlockDeclaration : copy.unlockProof}
          </Button>
          <Button size="sm" variant="outline">
            {isDeclaration ? copy.lockDeclaration : copy.lockProof}
          </Button>
        </div>
        <div className="overflow-x-auto rounded-xl border border-surface-200">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface-50 text-[11px] uppercase text-surface-500">
              <tr>
                <th className="px-3 py-2">
                  <Checkbox
                    checked={selected.length === rows.length && rows.length > 0}
                    onCheckedChange={(checked) =>
                      setSelected(checked ? rows.map((r) => r.id) : [])
                    }
                  />
                </th>
                <th className="px-3 py-2">{columns.employee}</th>
                <th className="px-3 py-2">{columns.joiningDate}</th>
                <th className="px-3 py-2">{columns.employmentStatus}</th>
                <th className="px-3 py-2">{columns.department}</th>
                <th className="px-3 py-2">{columns.location}</th>
                <th className="px-3 py-2">{columns.status}</th>
                <th className="px-3 py-2">
                  {isDeclaration ? columns.lastDateDeclaration : columns.lastDateProof}
                </th>
                <th className="px-3 py-2">{columns.actions}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-surface-100">
                  <td className="px-3 py-2">
                    <Checkbox
                      checked={selected.includes(row.id)}
                      onCheckedChange={() => toggleRow(row.id)}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <p className="font-medium text-brand-700">{row.name}</p>
                    <p className="text-xs text-surface-500">{row.employeeNumber}</p>
                  </td>
                  <td className="px-3 py-2">{row.joiningDate}</td>
                  <td className="px-3 py-2">{row.employmentStatus}</td>
                  <td className="px-3 py-2">{row.department}</td>
                  <td className="px-3 py-2">{row.location}</td>
                  <td className="px-3 py-2">
                    <span
                      className={cn(
                        'font-medium',
                        row.status === 'Unlocked' || row.status === copy.actions.na
                          ? 'text-emerald-600'
                          : 'text-surface-500',
                      )}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-3 py-2">{row.lastDate}</td>
                  <td className="px-3 py-2 text-brand-700">{row.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Drawer>
  );
}

function ItDueDateDrawer({
  open,
  onClose,
  onOpenEmployeeLevel,
  onOpenProofEmployeeLevel,
}: {
  open: boolean;
  onClose: () => void;
  onOpenEmployeeLevel: () => void;
  onOpenProofEmployeeLevel: () => void;
}) {
  const [draft, setDraft] = useState<ItDeclarationSettings>(taxesDeductionsItDefaults);

  useEffect(() => {
    if (open) setDraft(taxesDeductionsItDefaults);
  }, [open]);

  const patch = (patchValue: Partial<ItDeclarationSettings>) =>
    setDraft((prev) => ({ ...prev, ...patchValue }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.itDueDateModalTitle}
      width="max-w-xl"
      footer={<TaxesDrawerFooter onClose={onClose} />}
    >
      <div className="space-y-6">
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-surface-900">{copy.itDueDateSectionTitle}</h4>
            <button
              type="button"
              onClick={onOpenEmployeeLevel}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              {copy.manageItEmployeeLevel}
              <OpenInNewIcon className="!text-[14px]" />
            </button>
          </div>
          <div className="space-y-4 rounded-xl border border-surface-200 bg-surface-50/60 p-4 text-sm text-surface-700">
            <div>
              <p className="mb-2 font-medium text-surface-800">{copy.forAllEmployees}</p>
              <p>
                Employees can declare from
                <InlineSelect
                  value={draft.fromDay}
                  onChange={(v) => patch({ fromDay: v })}
                  options={taxesDeductionsDayOptions}
                />
                to
                <InlineSelect
                  value={draft.toDay}
                  onChange={(v) => patch({ toDay: v })}
                  options={taxesDeductionsDayOptions}
                />
                of every month but before the cutoff date in the financial year.
              </p>
              <p className="mt-2">
                Cutoff date for declaration changes in financial year is
                <InlineSelect
                  value={draft.fyCutoffMonth}
                  onChange={(v) => patch({ fyCutoffMonth: v })}
                  options={taxesDeductionsMonthOptions}
                />
                <InlineSelect
                  value={draft.fyCutoffDay}
                  onChange={(v) => patch({ fyCutoffDay: v })}
                  options={taxesDeductionsDayOptions}
                />
              </p>
            </div>
            <div>
              <p className="mb-2 font-medium text-surface-800">{copy.forJoiningAfterCutoff}</p>
              <p>
                Employees can declare upto
                <input
                  type="number"
                  value={draft.joiningDays}
                  onChange={(e) => patch({ joiningDays: e.target.value })}
                  className="mx-1 w-14 rounded border border-surface-200 px-2 py-0.5 text-sm"
                />
                days within date of joining, or by
                <InlineSelect
                  value={draft.joiningCutoffMonth}
                  onChange={(v) => patch({ joiningCutoffMonth: v })}
                  options={taxesDeductionsMonthOptions}
                />
                <InlineSelect
                  value={draft.joiningCutoffDay}
                  onChange={(v) => patch({ joiningCutoffDay: v })}
                  options={taxesDeductionsDayOptions}
                />
                , whichever is earlier.
              </p>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={draft.approvalRequired}
                onCheckedChange={(checked) => patch({ approvalRequired: checked })}
              />
              {copy.approvalRequired}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={draft.allowAfterJan22}
                onCheckedChange={(checked) => patch({ allowAfterJan22: checked })}
              />
              {copy.allowAfterJan22}
            </label>
            {draft.allowAfterJan22 ? (
              <label className="ml-6 flex items-center gap-2 text-sm">
                <Checkbox
                  checked={draft.approvalAfterJan22}
                  onCheckedChange={(checked) => patch({ approvalAfterJan22: checked })}
                />
                {copy.approvalAfterJan22}
              </label>
            ) : null}
            <ToggleCard
              label={copy.reminderEmails}
              description={copy.reminderEmailsHint}
              checked={draft.reminderEmails}
              onChange={(checked) => patch({ reminderEmails: checked })}
            />
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-surface-900">{copy.proofSectionTitle}</h4>
            <button
              type="button"
              onClick={onOpenProofEmployeeLevel}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              {copy.manageProofEmployeeLevel}
              <OpenInNewIcon className="!text-[14px]" />
            </button>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={draft.proofRequired}
              onCheckedChange={(checked) => patch({ proofRequired: checked })}
            />
            {copy.proofRequired}
          </label>
          {draft.proofRequired ? (
            <p className="mt-3 text-sm text-surface-700">
              IT declaration Proof submission by employees are due on
              <InlineSelect
                value={draft.proofDueMonth}
                onChange={(v) => patch({ proofDueMonth: v })}
                options={taxesDeductionsMonthOptions}
              />
              <InlineSelect
                value={draft.proofDueDay}
                onChange={(v) => patch({ proofDueDay: v })}
                options={taxesDeductionsDayOptions}
              />
              of the Financial Year.
            </p>
          ) : null}
        </section>
      </div>
    </Drawer>
  );
}

function TaxRegimeDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [draft, setDraft] = useState<TaxRegimeSettings>(taxesDeductionsTaxRegimeDefaults);

  useEffect(() => {
    if (open) setDraft(taxesDeductionsTaxRegimeDefaults);
  }, [open]);

  const patch = (patchValue: Partial<TaxRegimeSettings>) =>
    setDraft((prev) => ({ ...prev, ...patchValue }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.taxRegimeModalTitle}
      width="max-w-lg"
      footer={<TaxesDrawerFooter onClose={onClose} />}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-lg border border-sky-100 bg-sky-50 px-3 py-2.5 text-sm text-sky-800">
          <InfoOutlinedIcon className="!text-[18px] shrink-0" />
          {copy.taxRegimeBanner}
        </div>
        <h4 className="text-xs font-bold uppercase tracking-wide text-surface-500">
          {copy.changeTaxRegime}
        </h4>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={draft.allowChange}
            onCheckedChange={(checked) => patch({ allowChange: checked })}
          />
          {copy.allowChangeRegime}
        </label>
        {draft.allowChange ? (
          <div className="space-y-3 rounded-xl border border-surface-200 p-4 text-sm text-surface-700">
            <div className="grid gap-3 sm:grid-cols-[180px_1fr] sm:items-center">
              <span className="font-medium text-surface-800">For Existing Employee</span>
              <p>
                {copy.existingEmployeeCutoff}
                <InlineSelect
                  value={draft.existingCutoffMonth}
                  onChange={(v) => patch({ existingCutoffMonth: v })}
                  options={taxesDeductionsMonthOptions}
                />
                <InlineSelect
                  value={draft.existingCutoffDay}
                  onChange={(v) => patch({ existingCutoffDay: v })}
                  options={taxesDeductionsDayOptions}
                />
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-[180px_1fr] sm:items-center">
              <span className="font-medium text-surface-800">For New Employee</span>
              <p>
                <input
                  type="number"
                  value={draft.newJoiningDays}
                  onChange={(e) => patch({ newJoiningDays: e.target.value })}
                  className="mx-1 w-14 rounded border border-surface-200 px-2 py-0.5 text-sm"
                />
                {copy.newEmployeeRule}
                <InlineSelect
                  value={draft.newJoiningMonth}
                  onChange={(v) => patch({ newJoiningMonth: v })}
                  options={taxesDeductionsMonthOptions}
                />
                <InlineSelect
                  value={draft.newJoiningDay}
                  onChange={(v) => patch({ newJoiningDay: v })}
                  options={taxesDeductionsDayOptions}
                />
                {copy.newEmployeeRuleSuffix}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </Drawer>
  );
}

function InvestmentVisibilityDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [rows, setRows] = useState<InvestmentDeductionRow[]>(taxesDeductionsInvestmentRows);
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) {
      setRows(taxesDeductionsInvestmentRows);
      setSelected([]);
      setQuery('');
    }
  }, [open]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter(
      (row) =>
        row.name.toLowerCase().includes(needle) ||
        row.section.toLowerCase().includes(needle),
    );
  }, [rows, query]);

  const toggleVisible = (id: string) =>
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, visible: !row.visible } : row)),
    );

  const setBulkVisible = (visible: boolean) => {
    setRows((prev) =>
      prev.map((row) => (selected.includes(row.id) ? { ...row, visible } : row)),
    );
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.investmentModalTitle}
      width="max-w-2xl"
      footer={<TaxesDrawerFooter onClose={onClose} />}
    >
      <div className="space-y-4">
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
          {copy.investmentBanner}
        </div>
        <div>
          <h4 className="text-sm font-semibold text-surface-900">{copy.investmentSubtitle}</h4>
          <p className="mt-1 text-sm text-surface-600">{copy.investmentDescription}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            label={copy.filterSection}
            value="all"
            onChange={() => undefined}
            options={taxesDeductionsInvestmentFilterOptions.section}
          />
          <Select
            label={copy.filterVisibility}
            value="all"
            onChange={() => undefined}
            options={taxesDeductionsInvestmentFilterOptions.visibility}
          />
          <SearchBox value={query} onChange={setQuery} placeholder={copy.searchPlaceholder} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setBulkVisible(false)}>
            {copy.hideDeductions}
          </Button>
          <Button size="sm" variant="soft" onClick={() => setBulkVisible(true)}>
            {copy.showDeductions}
          </Button>
          <span className="ml-auto text-xs text-surface-500">
            {formatTaxesDeductionsCopy(copy.selectedCount, {
              selected: selected.length,
              total: rows.length,
            })}
          </span>
        </div>
        <div className="overflow-x-auto rounded-xl border border-surface-200">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface-50 text-[11px] uppercase text-surface-500">
              <tr>
                <th className="px-3 py-2">
                  <Checkbox
                    checked={selected.length === filtered.length && filtered.length > 0}
                    onCheckedChange={(checked) =>
                      setSelected(checked ? filtered.map((r) => r.id) : [])
                    }
                  />
                </th>
                <th className="px-3 py-2">Section</th>
                <th className="px-3 py-2">Deduction Name</th>
                <th className="px-3 py-2">Max Limit</th>
                <th className="px-3 py-2">Visibility</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id} className="border-t border-surface-100">
                  <td className="px-3 py-2">
                    <Checkbox
                      checked={selected.includes(row.id)}
                      onCheckedChange={() =>
                        setSelected((prev) =>
                          prev.includes(row.id)
                            ? prev.filter((id) => id !== row.id)
                            : [...prev, row.id],
                        )
                      }
                    />
                  </td>
                  <td className="px-3 py-2">{row.section}</td>
                  <td className="px-3 py-2">{row.name}</td>
                  <td className="px-3 py-2">{row.maxLimit}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={row.visible}
                      onClick={() => toggleVisible(row.id)}
                      className={cn(
                        'relative inline-flex h-5 w-9 rounded-full transition',
                        row.visible ? 'bg-brand-600' : 'bg-surface-200',
                      )}
                    >
                      <span
                        className={cn(
                          'absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition',
                          row.visible && 'translate-x-4',
                        )}
                      />
                    </button>
                    <span className="ml-2 text-xs text-surface-600">
                      {row.visible ? copy.visible : copy.hidden}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Drawer>
  );
}

export function TaxesDeductionsTab() {
  const [subTab, setSubTab] = useState<'income-tax' | 'professional-tax'>('income-tax');
  const [panel, setPanel] = useState<TaxesPanel>(null);

  const openEmployeeLevel = () => {
    setPanel('it-employee-level');
  };
  const openProofEmployeeLevel = () => {
    setPanel('proof-employee-level');
  };

  return (
    <>
      <div className="space-y-4">
        <div className="flex w-fit gap-1 rounded-xl border border-surface-200 bg-surface-50 p-1">
          {(['income-tax', 'professional-tax'] as const).map((id) => {
            const label =
              id === 'income-tax' ? copy.incomeTaxTab : copy.professionalTaxTab;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={cn(
                  'rounded-lg px-4 py-1.5 text-sm font-medium transition-all',
                  subTab === id
                    ? 'bg-white shadow-sm text-surface-900'
                    : 'text-surface-500 hover:text-surface-700',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        {subTab === 'income-tax' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
              <InfoOutlinedIcon className="!text-[18px] shrink-0 text-sky-500" />
              <span>
                {copy.incomeTaxBannerPrefix}
                <button
                  type="button"
                  className="font-semibold underline hover:text-sky-900"
                  onClick={() => setPanel('learn-how')}
                >
                  {copy.incomeTaxBannerLink}
                </button>
              </span>
            </div>

            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-surface-900">
                    {summary.itDeclarationsTitle}
                  </h4>
                  <ContextMenu onSelect={setPanel} />
                </div>
                <div className="mt-4 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-surface-400">
                      {summary.monthlyDeclarationWindow}
                    </p>
                    <p className="mt-0.5 text-sm text-surface-800">
                      {summary.itDueWindowValue}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-surface-400">
                      {summary.fyyCutOffDate}
                    </p>
                    <p className="mt-0.5 text-sm text-surface-800">
                      {summary.itFyCutoffValue}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-xs text-surface-500">
                    {summary.forEmployeesJoiningAfter}
                  </p>
                  <p className="mt-0.5 text-sm text-surface-700">
                    {summary.itJoiningRule}
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  <CheckRow text={summary.itRequiresApprovalBefore} />
                  <CheckRow text={summary.itRequiresApprovalAfter} />
                  <CheckRow text={summary.itReminderEmails} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4">
                <h4 className="text-sm font-semibold text-surface-900">
                  {summary.itProofSubmissionTitle}
                </h4>
                <div className="mt-3">
                  <CheckRow text={summary.itProofSubmissionRule} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4">
                <h4 className="text-sm font-semibold text-surface-900">
                  {summary.taxRegimeTitle}
                </h4>
                <div className="mt-4 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-surface-400">
                      {summary.employeesAllowedChangeRegime}
                    </p>
                    <p className="mt-0.5 text-sm text-surface-800">
                      {summary.taxRegimeAllowedValue}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-surface-400">
                      {summary.taxRegimeCutoffDate}
                    </p>
                    <p className="mt-0.5 text-sm text-surface-800">
                      {summary.taxRegimeCutoffValue}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-xs text-surface-500">
                    {summary.forEmployeesJoiningAfter}
                  </p>
                  <p className="mt-0.5 text-sm text-surface-700">
                    {summary.taxRegimeDueRule}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {subTab === 'professional-tax' && (
          <Card>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                <CheckCircleOutlineIcon className="!text-[18px] text-emerald-500" />
                {summary.ptEnabledTitle}
              </div>
              <div className="rounded-lg border border-surface-200 bg-surface-50 px-4 py-3 text-sm text-surface-700">
                {summary.ptMaxLimit}
              </div>
              <div className="flex items-start gap-2 text-sm text-amber-700">
                <WarningAmberIcon className="!text-[17px] mt-0.5 shrink-0 text-amber-500" />
                <span>
                  {summary.ptFilingNotePrefix}
                  <button type="button" className="font-semibold text-brand-700 underline">
                    {copy.filingDetailsLink}
                  </button>
                  {summary.ptFilingNoteSuffix}
                </span>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <LearnHowDrawer open={panel === 'learn-how'} onClose={() => setPanel(null)} />
      <ItDueDateDrawer
        open={panel === 'it-due-date'}
        onClose={() => setPanel(null)}
        onOpenEmployeeLevel={openEmployeeLevel}
        onOpenProofEmployeeLevel={openProofEmployeeLevel}
      />
      <EmployeeLevelDrawer
        open={panel === 'it-employee-level'}
        onClose={() => setPanel(null)}
        variant="declaration"
      />
      <EmployeeLevelDrawer
        open={panel === 'proof-employee-level'}
        onClose={() => setPanel(null)}
        variant="proof"
      />
      <TaxRegimeDrawer open={panel === 'tax-regime'} onClose={() => setPanel(null)} />
      <InvestmentVisibilityDrawer
        open={panel === 'investment-visibility'}
        onClose={() => setPanel(null)}
      />
    </>
  );
}
