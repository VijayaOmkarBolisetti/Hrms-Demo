import { useEffect, useMemo, useState } from 'react';
import { Button, Checkbox, Input, Modal, Select, Textarea, ToggleCard } from '@/components/ui';
import { OrganizationLogo } from '@/components/navigation';
import {
  applyPresetToDraft,
  bankAccountPrefix,
  createSalaryStructureDraftFromPreset,
  currencyPrefix,
  draftFromStructure,
  formatAmount,
  formatSalaryStructuresCopy,
  getFinanceOverview,
  getPayslipBankAccount,
  getSalaryPreviewDefaults,
  getSalaryStructureComponent,
  previewSalaryStructure,
  salaryStructureComponentCatalog,
  salaryStructurePresets,
  salaryStructuresCopy,
  useSession,
  type SalaryPreviewResult,
  type SalaryStructure,
  type SalaryStructureDraft,
  type SalaryStructureTdsMode,
} from '@/shared/data';
import { cn, fullName, formatDate } from '@/shared/utils/cn';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

const copy = salaryStructuresCopy.modal;
const characteristicLabels = salaryStructuresCopy.characteristicLabels;
const previewDefaults = getSalaryPreviewDefaults();
const previewCopy = previewDefaults.copy;

type Props = {
  open: boolean;
  mode: 'create' | 'edit';
  initial?: SalaryStructure | null;
  onClose: () => void;
  onSave: (draft: SalaryStructureDraft) => void;
};

function CharacteristicList({
  keys,
}: {
  keys: Array<keyof typeof characteristicLabels>;
}) {
  return (
    <ul className="space-y-2">
      {keys.map((key) => (
        <li key={key} className="flex items-center gap-2 text-sm text-surface-700">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700">
            ✓
          </span>
          {characteristicLabels[key]}
        </li>
      ))}
    </ul>
  );
}

function PayslipPreviewDocument({
  draft,
  preview,
  period,
}: {
  draft: SalaryStructureDraft;
  preview: SalaryPreviewResult;
  period: 'monthly' | 'annual';
}) {
  const { session } = useSession();
  const employee = session.user;
  const org = session.organization;
  const finance = useMemo(() => getFinanceOverview(employee), [employee]);
  const orgAddress = [org.headquarters, org.country].filter(Boolean).join(', ');
  const bankAccount = getPayslipBankAccount(employee, bankAccountPrefix);
  const name = fullName(employee.firstName, employee.lastName);
  const isAnnual = period === 'annual';
  const amt = (annual: number, monthly: number) => (isAnnual ? annual : monthly);

  return (
    <div className="mx-auto w-full max-w-[820px] bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-surface-200 pb-4">
        <div>
          <h2 className="text-lg font-bold tracking-wide text-surface-900 uppercase">
            {isAnnual ? previewCopy.payslipTitleAnnual : previewCopy.payslipTitleMonthly}
          </h2>
          <p className="mt-2 text-xs font-semibold uppercase text-surface-700">{org.legalName}</p>
          <p className="mt-0.5 max-w-sm text-xs text-surface-500">{orgAddress}</p>
          <p className="mt-2 text-xs text-surface-600">
            <span className="font-medium text-surface-700">{previewCopy.structureLabel}: </span>
            {draft.name || previewCopy.unnamedStructure}
          </p>
        </div>
        <OrganizationLogo
          organizationId={org.id}
          name={org.name}
          code={org.code}
          className="h-10 max-w-[160px]"
        />
      </div>

      <p className="mt-3 text-[11px] text-surface-400">{previewCopy.sampleEmployeeNote}</p>

      <div className="mt-2 grid gap-3 border-b border-surface-200 pb-4 text-xs sm:grid-cols-3">
        <div>
          <p className="text-surface-400">{previewCopy.nameLabel}</p>
          <p className="font-semibold uppercase text-surface-800">{name}</p>
        </div>
        <div>
          <p className="text-surface-400">{previewCopy.employeeNumberLabel}</p>
          <p className="font-semibold text-surface-800">{employee.employeeId}</p>
        </div>
        <div>
          <p className="text-surface-400">{previewCopy.dateJoinedLabel}</p>
          <p className="font-semibold text-surface-800">
            {employee.joiningDate ? formatDate(employee.joiningDate) : previewCopy.emptyLine}
          </p>
        </div>
        <div>
          <p className="text-surface-400">{previewCopy.designationLabel}</p>
          <p className="font-semibold uppercase text-surface-800">{employee.designation}</p>
        </div>
        <div>
          <p className="text-surface-400">{previewCopy.bankAccountLabel}</p>
          <p className="font-semibold text-surface-800">{bankAccount}</p>
        </div>
        <div>
          <p className="text-surface-400">{previewCopy.uanLabel}</p>
          <p className="font-semibold text-surface-800">{finance.statutory.pf.uan}</p>
        </div>
        <div>
          <p className="text-surface-400">{previewCopy.panLabel}</p>
          <p className="font-semibold text-surface-800">{finance.identity.pan.number}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 border-b border-surface-200 pb-4 text-xs sm:grid-cols-4">
        <div>
          <p className="text-surface-400">{previewCopy.payableDaysLabel}</p>
          <p className="font-semibold text-surface-800">{previewCopy.defaultPayableDays}</p>
        </div>
        <div>
          <p className="text-surface-400">{previewCopy.workingDaysLabel}</p>
          <p className="font-semibold text-surface-800">{previewCopy.defaultWorkingDays}</p>
        </div>
        <div>
          <p className="text-surface-400">{previewCopy.lopDaysLabel}</p>
          <p className="font-semibold text-surface-800">{previewCopy.defaultLopDays}</p>
        </div>
        <div>
          <p className="text-surface-400">{previewCopy.daysPayableLabel}</p>
          <p className="font-semibold text-surface-800">{previewCopy.defaultPayableDays}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 border-b border-surface-200 pb-4 text-xs sm:grid-cols-3">
        <div>
          <p className="mb-2 font-bold uppercase tracking-wide text-surface-700">
            {previewCopy.earningsTitle}
          </p>
          <ul className="space-y-1.5">
            {preview.earnings.map((row) => (
              <li key={row.componentId} className="flex justify-between gap-3">
                <span className="text-surface-600">{row.name}</span>
                <span className="font-medium tabular-nums text-surface-800">
                  {formatAmount(amt(row.annual, row.monthly))}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-surface-100 pt-2 font-semibold">
            <span>{previewCopy.totalEarningsLabel}</span>
            <span className="tabular-nums">
              {formatAmount(amt(preview.grossAnnual, preview.grossMonthly))}
            </span>
          </div>
        </div>

        <div>
          <p className="mb-2 font-bold uppercase tracking-wide text-surface-700">
            {previewCopy.contributionsTitle}
          </p>
          <ul className="space-y-1.5">
            {preview.contributions.length === 0 ? (
              <li className="text-surface-500">{previewCopy.emptyLine}</li>
            ) : (
              preview.contributions.map((row) => (
                <li key={row.componentId} className="flex justify-between gap-3">
                  <span className="text-surface-600">{row.name}</span>
                  <span className="font-medium tabular-nums text-surface-800">
                    {formatAmount(amt(row.annual, row.monthly))}
                  </span>
                </li>
              ))
            )}
          </ul>
          <div className="mt-3 flex justify-between border-t border-surface-100 pt-2 font-semibold">
            <span>{previewCopy.totalContributionsLabel}</span>
            <span className="tabular-nums">
              {formatAmount(
                amt(preview.totalContributionsAnnual, preview.totalContributionsMonthly),
              )}
            </span>
          </div>
        </div>

        <div>
          <p className="mb-2 font-bold uppercase tracking-wide text-surface-700">
            {previewCopy.taxesDeductionsTitle}
          </p>
          <ul className="space-y-1.5">
            {preview.taxDeductions.map((row) => (
              <li key={row.componentId} className="flex justify-between gap-3">
                <span className="text-surface-600">{row.name}</span>
                <span className="font-medium tabular-nums text-surface-800">
                  {formatAmount(amt(row.annual, row.monthly))}
                </span>
              </li>
            ))}
            {draft.tdsEnabled && preview.tdsAnnual > 0 ? (
              <li className="flex justify-between gap-3">
                <span className="text-surface-600">{previewCopy.tdsLabel}</span>
                <span className="font-medium tabular-nums text-surface-800">
                  {formatAmount(amt(preview.tdsAnnual, preview.tdsMonthly))}
                </span>
              </li>
            ) : null}
            {preview.taxDeductions.length === 0 &&
            !(draft.tdsEnabled && preview.tdsAnnual > 0) ? (
              <li className="text-surface-500">{previewCopy.emptyLine}</li>
            ) : null}
          </ul>
          <div className="mt-3 flex justify-between border-t border-surface-100 pt-2 font-semibold">
            <span>{previewCopy.totalTaxesDeductionsLabel}</span>
            <span className="tabular-nums">
              {formatAmount(amt(preview.totalTaxesAnnual, preview.totalTaxesMonthly))}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2 text-sm">
        {preview.esiChecked && preview.esiEligibilityNote ? (
          <p
            className={cn(
              'rounded-lg border px-3 py-2 text-xs',
              preview.esiEligible
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-900',
            )}
          >
            {preview.esiEligibilityNote}
          </p>
        ) : null}
        <div className="flex flex-wrap items-baseline justify-between gap-2 font-semibold text-surface-900">
          <span>{previewCopy.netSalaryLabel}</span>
          <span className="tabular-nums text-base">
            {formatAmount(amt(preview.netAnnual, preview.netMonthly))}
          </span>
        </div>
        <p className="text-xs text-surface-600">
          <span className="font-medium text-surface-700">{previewCopy.netSalaryInWordsLabel} </span>
          {isAnnual ? preview.netAnnualWords : preview.netMonthlyWords}
        </p>
        <p className="pt-3 text-[11px] leading-relaxed text-surface-400">
          {formatSalaryStructuresCopy(previewCopy.footerNote, {
            currency: currencyPrefix || previewCopy.currencyPrefix,
          })}
        </p>
      </div>
    </div>
  );
}

function SalaryPreviewModal({
  open,
  draft,
  onClose,
}: {
  open: boolean;
  draft: SalaryStructureDraft;
  onClose: () => void;
}) {
  const [annualCtcInput, setAnnualCtcInput] = useState(String(previewDefaults.defaultAnnualCtc));
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly');

  useEffect(() => {
    if (!open) return;
    setAnnualCtcInput(String(previewDefaults.defaultAnnualCtc));
    setPeriod('monthly');
  }, [open]);

  const annualCtc = Number(annualCtcInput.replace(/,/g, ''));
  const preview: SalaryPreviewResult | null = useMemo(
    () => previewSalaryStructure(draft, annualCtc),
    [draft, annualCtc],
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={previewCopy.title}
      description={formatSalaryStructuresCopy(previewCopy.subtitle, {
        name: draft.name || previewCopy.unnamedStructure,
      })}
      size="xl"
      bodyClassName="!bg-surface-100"
      footer={
        <div className="flex justify-end">
          <Button onClick={onClose}>{previewCopy.close}</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-xl border border-surface-200 bg-white p-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-xs">
            <Input
              label={previewCopy.annualCtcLabel}
              value={annualCtcInput}
              onChange={(e) => setAnnualCtcInput(e.target.value)}
              placeholder={String(previewDefaults.defaultAnnualCtc)}
            />
          </div>
          <div className="inline-flex rounded-xl border border-surface-200 p-1">
            <button
              type="button"
              className={cn(
                'rounded-lg px-4 py-2 text-xs font-semibold',
                period === 'monthly' ? 'bg-brand-50 text-brand-800' : 'text-surface-500',
              )}
              onClick={() => setPeriod('monthly')}
            >
              {previewCopy.monthlyTab}
            </button>
            <button
              type="button"
              className={cn(
                'rounded-lg px-4 py-2 text-xs font-semibold',
                period === 'annual' ? 'bg-brand-50 text-brand-800' : 'text-surface-500',
              )}
              onClick={() => setPeriod('annual')}
            >
              {previewCopy.annualTab}
            </button>
          </div>
        </div>

        {!preview ? (
          <p className="text-sm text-rose-600">{previewCopy.invalidCtc}</p>
        ) : (
          <>
            <div className="rounded-xl bg-surface-200/80 p-2 sm:p-4">
              <PayslipPreviewDocument draft={draft} preview={preview} period={period} />
            </div>
            <p className="text-xs text-surface-500">{previewCopy.hint}</p>
          </>
        )}
      </div>
    </Modal>
  );
}

export function SalaryStructureFormModal({ open, mode, initial, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<SalaryStructureDraft>(() =>
    createSalaryStructureDraftFromPreset(salaryStructurePresets[0]?.id ?? 'general-pf-insurance'),
  );
  const [showDescription, setShowDescription] = useState(false);
  const [selectedComponentId, setSelectedComponentId] = useState('basic');
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPreviewOpen(false);
    if (mode === 'edit' && initial) {
      const next = draftFromStructure(initial);
      setDraft(next);
      setShowDescription(Boolean(next.description));
      setSelectedComponentId(next.components[0]?.componentId ?? 'basic');
      return;
    }
    const next = createSalaryStructureDraftFromPreset(
      salaryStructurePresets[0]?.id ?? 'general-pf-insurance',
    );
    setDraft(next);
    setShowDescription(false);
    setSelectedComponentId(next.components[0]?.componentId ?? 'basic');
  }, [open, mode, initial]);

  const presetOptions = salaryStructurePresets.map((preset) => ({
    label: preset.name,
    value: preset.id,
  }));

  const earnings = useMemo(
    () =>
      draft.components.filter(
        (item) => getSalaryStructureComponent(item.componentId)?.section === 'earnings',
      ),
    [draft.components],
  );
  const deductions = useMemo(
    () =>
      draft.components.filter(
        (item) => getSalaryStructureComponent(item.componentId)?.section === 'deductions',
      ),
    [draft.components],
  );

  const selectedDef = getSalaryStructureComponent(selectedComponentId);
  const selectedValue = draft.components.find((item) => item.componentId === selectedComponentId);

  const updateComponentFormula = (componentId: string, formula: string) => {
    setDraft((prev) => ({
      ...prev,
      components: prev.components.map((item) =>
        item.componentId === componentId ? { ...item, formula } : item,
      ),
    }));
  };

  const syncComponentsFromToggles = (next: SalaryStructureDraft) => {
    const catalogIds = new Set(next.components.map((item) => item.componentId));
    const ensure = (id: string, enabled: boolean) => {
      if (enabled && !catalogIds.has(id)) {
        const def = salaryStructureComponentCatalog.find((item) => item.id === id);
        if (def) next.components.push({ componentId: id, formula: def.defaultFormula });
      }
      if (!enabled) {
        next.components = next.components.filter((item) => item.componentId !== id);
      }
    };

    if (next.presetId === 'interns') {
      next.components = [
        {
          componentId: 'stipend',
          formula:
            salaryStructureComponentCatalog.find((item) => item.id === 'stipend')?.defaultFormula ??
            '[CTC]',
        },
      ];
      return next;
    }

    if (next.presetId === 'consultants') {
      next.components = ['basic', 'special', 'consultant-deduction'].map((id) => {
        const existing = next.components.find((item) => item.componentId === id);
        const def = salaryStructureComponentCatalog.find((item) => item.id === id);
        return {
          componentId: id,
          formula: existing?.formula ?? def?.defaultFormula ?? '0',
        };
      });
      return next;
    }

    ensure('basic', true);
    ensure('hra', true);
    ensure('medical', true);
    ensure('special', true);
    ensure('professional-tax', true);
    ensure('pf-employee', next.pfEnabled);
    ensure('esi-employee', next.esiEnabled);
    ensure('health-insurance', next.insuranceEnabled);
    next.components = next.components.filter(
      (item) => item.componentId !== 'consultant-deduction' && item.componentId !== 'stipend',
    );
    return next;
  };

  const onPresetChange = (presetId: string) => {
    setDraft((prev) => {
      const next = applyPresetToDraft(prev, presetId);
      setSelectedComponentId(next.components[0]?.componentId ?? 'basic');
      return next;
    });
  };

  const canSave = draft.name.trim().length > 0;

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={mode === 'create' ? copy.createTitle : copy.editTitle}
        size="xl"
        compact
        bodyClassName="!p-0"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              {copy.cancel}
            </Button>
            <Button
              disabled={!canSave}
              onClick={() => {
                if (!canSave) return;
                onSave(draft);
                onClose();
              }}
            >
              {mode === 'create' ? copy.create : copy.update}
            </Button>
          </div>
        }
      >
        <div className="border-b border-sky-100 bg-sky-50 px-4 py-2.5 text-sm text-sky-900">
          {copy.infoBanner}
        </div>

        <div className="grid gap-0 lg:grid-cols-[240px_minmax(0,1fr)_280px]">
          <aside className="space-y-4 border-b border-surface-100 p-4 lg:border-b-0 lg:border-r">
            <Select
              label={copy.presetLabel}
              value={draft.presetId}
              options={presetOptions}
              onChange={(e) => onPresetChange(e.target.value)}
            />
            <p className="text-xs text-surface-500">{copy.presetHint}</p>

            <Input
              label={copy.nameLabel}
              placeholder={copy.namePlaceholder}
              value={draft.name}
              onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
            />

            {showDescription ? (
              <Textarea
                label={copy.descriptionLabel}
                value={draft.description}
                onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                rows={3}
              />
            ) : (
              <button
                type="button"
                className="text-sm font-semibold text-brand-700 hover:underline"
                onClick={() => setShowDescription(true)}
              >
                {copy.addDescription}
              </button>
            )}

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-surface-500">
                {copy.configureStatutory}
              </p>
              <ToggleCard
                label={copy.pfLabel}
                checked={draft.pfEnabled}
                onChange={(next) =>
                  setDraft((prev) => syncComponentsFromToggles({ ...prev, pfEnabled: next }))
                }
              />
              <ToggleCard
                label={copy.esiLabel}
                description={formatSalaryStructuresCopy(copy.esiEligibilityHint, {
                  limit: Number(copy.esiMonthlyWageLimit).toLocaleString('en-IN'),
                })}
                checked={draft.esiEnabled}
                onChange={(next) =>
                  setDraft((prev) => syncComponentsFromToggles({ ...prev, esiEnabled: next }))
                }
              />
              <ToggleCard
                label={copy.insuranceLabel}
                checked={draft.insuranceEnabled}
                onChange={(next) =>
                  setDraft((prev) =>
                    syncComponentsFromToggles({ ...prev, insuranceEnabled: next }),
                  )
                }
              />
              <ToggleCard
                label={copy.tdsLabel}
                checked={draft.tdsEnabled}
                onChange={(next) => setDraft((prev) => ({ ...prev, tdsEnabled: next }))}
              />

              {draft.tdsEnabled && (
                <div className="space-y-2 rounded-xl border border-surface-200 bg-surface-50 p-3">
                  {(
                    [
                      ['slab', copy.tdsSlabOption, copy.tdsSlabHint],
                      ['flat', copy.tdsFlatOption, ''],
                    ] as const
                  ).map(([modeValue, label, hint]) => (
                    <label key={modeValue} className="flex cursor-pointer items-start gap-2 text-sm">
                      <input
                        type="radio"
                        className="mt-1"
                        checked={draft.tdsMode === modeValue}
                        onChange={() =>
                          setDraft((prev) => ({
                            ...prev,
                            tdsMode: modeValue as SalaryStructureTdsMode,
                            flatTaxPercent:
                              modeValue === 'flat'
                                ? prev.flatTaxPercent || 10
                                : prev.flatTaxPercent,
                          }))
                        }
                      />
                      <span>
                        <span className="font-medium text-surface-800">{label}</span>
                        {hint ? (
                          <span className="mt-0.5 block text-xs text-surface-500">{hint}</span>
                        ) : null}
                      </span>
                    </label>
                  ))}
                  {draft.tdsMode === 'flat' && (
                    <Input
                      label={copy.flatTaxPercentLabel}
                      type="number"
                      value={String(draft.flatTaxPercent)}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          flatTaxPercent: Number(e.target.value) || 0,
                        }))
                      }
                    />
                  )}
                </div>
              )}
            </div>
          </aside>

          <section className="border-b border-surface-100 p-4 lg:border-b-0 lg:border-r">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-surface-500">
                {copy.earningsHeading}
              </p>
              <span className="text-xs font-semibold text-brand-700">{copy.addComponent}</span>
            </div>
            <div className="space-y-1">
              {earnings.map((item) => {
                const def = getSalaryStructureComponent(item.componentId);
                if (!def) return null;
                const active = selectedComponentId === item.componentId;
                return (
                  <button
                    key={item.componentId}
                    type="button"
                    onClick={() => setSelectedComponentId(item.componentId)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm',
                      active ? 'bg-brand-50 text-brand-800' : 'hover:bg-surface-50',
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      {def.name}
                      {def.locked ? (
                        <LockOutlinedIcon className="!text-[14px] text-surface-400" />
                      ) : null}
                    </span>
                    <span className="font-mono text-xs text-surface-600">{item.formula}</span>
                  </button>
                );
              })}
            </div>

            <p className="mb-3 mt-5 text-xs font-semibold uppercase tracking-wide text-surface-500">
              {copy.deductionsHeading}
            </p>
            <div className="space-y-1">
              {deductions.length === 0 ? (
                <p className="px-3 py-2 text-sm text-surface-500">{previewCopy.emptyLine}</p>
              ) : (
                deductions.map((item) => {
                  const def = getSalaryStructureComponent(item.componentId);
                  if (!def) return null;
                  const active = selectedComponentId === item.componentId;
                  return (
                    <button
                      key={item.componentId}
                      type="button"
                      onClick={() => setSelectedComponentId(item.componentId)}
                      className={cn(
                        'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm',
                        active ? 'bg-brand-50 text-brand-800' : 'hover:bg-surface-50',
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        {def.name}
                        {def.locked ? (
                          <LockOutlinedIcon className="!text-[14px] text-surface-400" />
                        ) : null}
                      </span>
                      <span className="font-mono text-xs text-surface-600">{item.formula}</span>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          <aside className="space-y-4 p-4">
            {selectedDef && selectedValue ? (
              <>
                <div>
                  <h4 className="inline-flex items-center gap-1.5 text-base font-semibold text-surface-900">
                    {selectedDef.name}
                    {selectedDef.locked ? (
                      <LockOutlinedIcon className="!text-[16px] text-surface-400" />
                    ) : null}
                  </h4>
                </div>

                <Checkbox
                  label={copy.fbpLabel}
                  checked={draft.fbpEligible}
                  onCheckedChange={(checked) =>
                    setDraft((prev) => ({ ...prev, fbpEligible: checked }))
                  }
                />

                <Input
                  label={copy.formulaLabel}
                  value={selectedValue.formula}
                  onChange={(e) => updateComponentFormula(selectedComponentId, e.target.value)}
                  disabled={selectedDef.locked && selectedDef.id === 'stipend'}
                />

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-surface-500">
                    {copy.characteristics}
                  </p>
                  <CharacteristicList
                    keys={selectedDef.characteristics as Array<keyof typeof characteristicLabels>}
                  />
                </div>
              </>
            ) : (
              <p className="text-sm text-surface-500">{copy.selectComponent}</p>
            )}

            <Button
              variant="secondary"
              className="w-full"
              type="button"
              onClick={() => setPreviewOpen(true)}
            >
              {copy.previewSalary}
            </Button>
          </aside>
        </div>
      </Modal>

      <SalaryPreviewModal open={previewOpen} draft={draft} onClose={() => setPreviewOpen(false)} />
    </>
  );
}
