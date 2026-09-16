import { useEffect, useState } from 'react';
import { Button, Checkbox, Input, Modal, Select, Textarea } from '@/components/ui';
import {
  createEmptySalaryComponent,
  formatSalaryComponentsCopy,
  salaryComponentsCopy,
  salaryComponentTypeOptions,
  salaryEarningSectionOptions,
  type SalaryComponent,
  type SalaryComponentKind,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

const copy = salaryComponentsCopy;
const options = copy.options;
const modals = copy.modals;
const explainHelp = (
  copy as typeof copy & {
    explainHelp: Record<string, { title: string; body: string }>;
  }
).explainHelp;

function ExplainModal({
  open,
  explainKey,
  onClose,
}: {
  open: boolean;
  explainKey: string | null;
  onClose: () => void;
}) {
  const content = explainKey ? explainHelp[explainKey] : null;

  return (
    <Modal
      open={open && Boolean(content)}
      onClose={onClose}
      title={content?.title ?? modals.explain}
      size="md"
      footer={<Button onClick={onClose}>{modals.gotIt}</Button>}
    >
      <p className="text-sm leading-relaxed text-surface-700">{content?.body}</p>
    </Modal>
  );
}

function CheckboxRow({
  checked,
  label,
  onChange,
  explainKey,
  onExplain,
  nested,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
  explainKey?: string;
  onExplain?: (key: string) => void;
  nested?: boolean;
}) {
  return (
    <div className={cn('flex items-start gap-2 text-sm text-surface-700', nested && 'ml-6')}>
      <Checkbox
        className="mt-0.5"
        checked={checked}
        onCheckedChange={onChange}
        aria-label={label}
      />
      <span>
        {label}{' '}
        {explainKey && onExplain && (
          <button
            type="button"
            className="font-semibold text-brand-700 hover:underline"
            onClick={() => onExplain(explainKey)}
          >
            {modals.explain}
          </button>
        )}
      </span>
    </div>
  );
}

function RadioYesNo({
  label,
  value,
  onChange,
  explainKey,
  onExplain,
}: {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
  explainKey?: string;
  onExplain?: (key: string) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-surface-700">
        {label}{' '}
        {explainKey && onExplain && (
          <button
            type="button"
            className="font-semibold text-brand-700 hover:underline"
            onClick={() => onExplain(explainKey)}
          >
            {modals.explain}
          </button>
        )}
      </p>
      <div className="flex gap-4">
        {[true, false].map((option) => (
          <label key={String(option)} className="inline-flex items-center gap-2 text-sm">
            <input type="radio" checked={value === option} onChange={() => onChange(option)} />
            {option ? options.yes : options.no}
          </label>
        ))}
      </div>
    </div>
  );
}

export function SalaryComponentFormModal({
  open,
  onClose,
  kind,
  mode,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  kind: SalaryComponentKind;
  mode: 'add' | 'edit';
  initial?: SalaryComponent | null;
  onSave: (value: Omit<SalaryComponent, 'id'> | SalaryComponent) => void;
}) {
  const [draft, setDraft] = useState(() =>
    initial ? { ...initial } : createEmptySalaryComponent(kind),
  );
  const [showDescription, setShowDescription] = useState(Boolean(initial?.description));
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [explainKey, setExplainKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraft(initial ? { ...initial } : createEmptySalaryComponent(kind));
    setShowDescription(Boolean(initial?.description));
    setAdvancedOpen(false);
    setExplainKey(null);
  }, [open, initial, kind]);

  const patch = (next: Partial<SalaryComponent>) => setDraft((prev) => ({ ...prev, ...next }));

  const title =
    kind === 'recurring'
      ? mode === 'add'
        ? modals.addRecurringTitle
        : formatSalaryComponentsCopy(modals.editRecurringTitle, { name: draft.name || '' })
      : mode === 'add'
        ? modals.addAdhocTitle
        : formatSalaryComponentsCopy(modals.editAdhocTitle, { name: draft.name || '' });

  const canSave = draft.name.trim().length > 0;

  const typeOptions =
    kind === 'recurring'
      ? salaryComponentTypeOptions.filter(
          (option) =>
            option.value === 'Fixed' ||
            option.value === 'Allowance' ||
            option.value === 'Deduction',
        )
      : salaryComponentTypeOptions.filter(
          (option) => option.value === 'Ad hoc Allowance' || option.value === 'Deduction',
        );

  const isDeduction = draft.type === 'Deduction';
  const showEarningSection = kind === 'recurring' && !isDeduction;
  const showMaxLimit = kind === 'recurring';

  const onTypeChange = (nextType: string) => {
    const nextIsDeduction = nextType === 'Deduction';
    patch({
      type: nextType,
      maxLimitAuto: nextIsDeduction ? false : draft.maxLimitAuto,
      isEarningsAndDeductions: nextIsDeduction ? false : draft.isEarningsAndDeductions,
      payOutsideRegular: nextIsDeduction ? false : draft.payOutsideRegular,
      outsideStructure: nextIsDeduction ? false : draft.outsideStructure,
    });
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={title}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={onClose}>
              {mode === 'edit' ? modals.discard : modals.cancel}
            </Button>
            <Button
              disabled={!canSave}
              onClick={() => {
                if (!canSave) return;
                onSave({
                  ...draft,
                  name: draft.name.trim(),
                  taxability: draft.taxExempted
                    ? draft.taxability === 'Taxable'
                      ? 'Exempted Section 10'
                      : draft.taxability
                    : draft.taxabilityLocked
                      ? draft.taxability
                      : 'Taxable',
                  kind,
                });
                onClose();
              }}
            >
              {mode === 'edit' ? modals.update : kind === 'adhoc' ? modals.addAllowance : modals.add}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {mode === 'edit' && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">
                {modals.componentTypeLabel}
              </p>
              <p className="mt-1 text-sm font-medium text-surface-800">{draft.type}</p>
              {draft.presentInStructures && (
                <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  {copy.status.enabledUsed}
                </div>
              )}
            </div>
          )}

          <div className={cn('grid gap-4', showEarningSection || showMaxLimit ? 'sm:grid-cols-2' : '')}>
            {mode === 'add' && (
              <Select
                label={modals.componentTypeLabel}
                value={draft.type}
                onChange={(e) => onTypeChange(e.target.value)}
                options={typeOptions}
              />
            )}
            {showEarningSection && (
              <Select
                label={modals.earningSectionLabel}
                value={draft.earningSection}
                onChange={(e) => patch({ earningSection: e.target.value })}
                options={salaryEarningSectionOptions}
              />
            )}
            {showMaxLimit && (
              <div className={cn(!showEarningSection && mode === 'add' && 'sm:col-span-1')}>
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-surface-400">
                  {modals.maxLimitLabel}
                </p>
                {draft.maxLimitAuto && !isDeduction ? (
                  <p className="text-sm font-medium text-surface-800">{modals.maxLimitAuto}</p>
                ) : (
                  <Input
                    type="number"
                    min={0}
                    value={draft.maxLimitYear == null ? '' : String(draft.maxLimitYear)}
                    onChange={(e) =>
                      patch({
                        maxLimitYear: e.target.value ? Number(e.target.value) : null,
                        maxLimitAuto: false,
                      })
                    }
                    placeholder={modals.maxLimitPlaceholder}
                  />
                )}
              </div>
            )}
          </div>

          <Input
            label={modals.componentNameLabel}
            value={draft.name}
            onChange={(e) => patch({ name: e.target.value })}
            placeholder={modals.componentNamePlaceholder}
          />

          {!showDescription ? (
            <button
              type="button"
              className="text-sm font-semibold text-brand-700 hover:underline"
              onClick={() => setShowDescription(true)}
            >
              {modals.addDescription}
            </button>
          ) : (
            <Textarea
              label={
                kind === 'adhoc' && mode === 'edit'
                  ? modals.descriptionRequiredLabel
                  : modals.descriptionLabel
              }
              value={draft.description}
              onChange={(e) => patch({ description: e.target.value })}
              rows={3}
            />
          )}

          {draft.notice && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {draft.notice}
            </div>
          )}

          {kind === 'recurring' ? (
            <div className="space-y-3">
              {mode === 'add' && (
                <CheckboxRow
                  checked={draft.taxExempted}
                  label={options.taxExempted}
                  onChange={(next) =>
                    patch({
                      taxExempted: next,
                      taxability: next ? 'Exempted Section 10' : 'Taxable',
                    })
                  }
                />
              )}
              <CheckboxRow
                checked={draft.isFbp}
                label={options.fbp}
                onChange={(next) => patch({ isFbp: next })}
              />
              <CheckboxRow
                checked={draft.includeInArrears}
                label={options.arrears}
                explainKey="arrears"
                onExplain={setExplainKey}
                onChange={(next) => patch({ includeInArrears: next })}
              />
              <CheckboxRow
                checked={draft.allowEmployeeOverride}
                label={options.employeeOverride}
                onChange={(next) => patch({ allowEmployeeOverride: next })}
              />

              {isDeduction ? (
                <>
                  <CheckboxRow
                    checked={draft.hideInPayslip}
                    label={options.hideInPayslip}
                    onChange={(next) => patch({ hideInPayslip: next })}
                  />
                  <CheckboxRow
                    checked={draft.notImpactedByLop}
                    label={options.notImpactedByLop}
                    onChange={(next) =>
                      patch({
                        notImpactedByLop: next,
                        adjustAgainstSpecial: next ? draft.adjustAgainstSpecial : false,
                      })
                    }
                  />
                  {draft.notImpactedByLop && (
                    <div className="rounded-lg border border-surface-200 bg-surface-50 px-3 py-2">
                      <CheckboxRow
                        checked={draft.adjustAgainstSpecial}
                        label={options.adjustAgainstSpecial}
                        onChange={(next) => patch({ adjustAgainstSpecial: next })}
                      />
                    </div>
                  )}
                </>
              ) : (
                <>
                  {(mode === 'add' ||
                    draft.name.toLowerCase().includes('special') ||
                    !draft.systemDefined) && (
                    <CheckboxRow
                      checked={draft.isEarningsAndDeductions}
                      label={options.earningsAndDeductions}
                      explainKey="earningsAndDeductions"
                      onExplain={setExplainKey}
                      onChange={(next) => patch({ isEarningsAndDeductions: next })}
                    />
                  )}
                  {mode === 'add' && (
                    <>
                      <CheckboxRow
                        checked={draft.payOutsideRegular}
                        label={options.payOutside}
                        explainKey="payOutside"
                        onExplain={setExplainKey}
                        onChange={(next) => patch({ payOutsideRegular: next })}
                      />
                      {draft.payOutsideRegular && (
                        <CheckboxRow
                          nested
                          checked={draft.hideInPayslip}
                          label={options.hideInPayslip}
                          onChange={(next) => patch({ hideInPayslip: next })}
                        />
                      )}
                      <CheckboxRow
                        checked={draft.outsideStructure}
                        label={options.outsideStructure}
                        onChange={(next) => patch({ outsideStructure: next })}
                      />
                      {draft.outsideStructure && (
                        <CheckboxRow
                          nested
                          checked={draft.includeInTax}
                          label={options.includeInTax}
                          onChange={(next) => patch({ includeInTax: next })}
                        />
                      )}
                    </>
                  )}
                  {mode === 'edit' && draft.type === 'Fixed' && draft.name !== 'Basic' && (
                    <>
                      <CheckboxRow
                        checked={draft.notImpactedByLop}
                        label={options.notImpactedByLop}
                        onChange={(next) => patch({ notImpactedByLop: next })}
                      />
                      {draft.notImpactedByLop && (
                        <CheckboxRow
                          nested
                          checked={draft.adjustAgainstSpecial}
                          label={options.adjustAgainstSpecial}
                          onChange={(next) => patch({ adjustAgainstSpecial: next })}
                        />
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {mode === 'add' && (
                <CheckboxRow
                  checked={draft.taxExempted}
                  label={options.taxExempted}
                  onChange={(next) =>
                    patch({
                      taxExempted: next,
                      taxability: next ? 'Exempted Section 10' : 'Taxable',
                    })
                  }
                />
              )}
              <RadioYesNo
                label={options.deductTaxQuestion}
                value={Boolean(draft.deductTaxOnPayout)}
                explainKey="deductTax"
                onExplain={setExplainKey}
                onChange={(next) => patch({ deductTaxOnPayout: next })}
              />
              <RadioYesNo
                label={options.paySeparatelyQuestion}
                value={Boolean(draft.paySeparately)}
                explainKey="paySeparately"
                onExplain={setExplainKey}
                onChange={(next) => patch({ paySeparately: next })}
              />
              {draft.taxabilityLocked && (
                <div>
                  <p className="text-sm font-semibold text-surface-900">{copy.status.taxableLocked}</p>
                  <p className="mt-1 text-xs text-surface-500">{copy.status.taxableLockedHint}</p>
                </div>
              )}
              <div className="rounded-xl border border-surface-200 bg-surface-50">
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-surface-800"
                  onClick={() => setAdvancedOpen((openState) => !openState)}
                >
                  <span className="inline-flex items-center gap-2">
                    {modals.advancedSettings}
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                      {modals.beta}
                    </span>
                  </span>
                  <span>{advancedOpen ? '▾' : '▸'}</span>
                </button>
                {advancedOpen && (
                  <div className="border-t border-surface-200 px-4 py-3">
                    <CheckboxRow
                      checked={Boolean(draft.fixedFormulaSame)}
                      label={options.fixedFormulaSame}
                      onChange={(next) => patch({ fixedFormulaSame: next })}
                    />
                    <p className="mt-2 text-xs text-surface-500">{options.fixedFormulaHint}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ExplainModal
        open={Boolean(explainKey)}
        explainKey={explainKey}
        onClose={() => setExplainKey(null)}
      />
    </>
  );
}
