import { useEffect, useState } from 'react';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { Button, Card, CardContent, Drawer, Input, ToggleCard } from '@/components/ui';
import {
  formatPayGroupsCopy,
  payGroupsCopy,
  type PayGroupContributionsConfig,
  type PfCalculationMode,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';
import { FormulaBlock, OverrideBadge } from './payGroupUiShared';

const copy = payGroupsCopy.contributions;
const common = payGroupsCopy.common;

function EditPfContributionDrawer({
  open,
  onClose,
  pf,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  pf: PayGroupContributionsConfig['pf'];
  onSave: (next: PayGroupContributionsConfig['pf']) => void;
}) {
  const [draft, setDraft] = useState(pf);

  useEffect(() => {
    setDraft(pf);
  }, [pf, open]);

  const setMode = (mode: PfCalculationMode) => {
    setDraft((prev) => ({
      ...prev,
      calculationMode: mode,
      fixedAmount: mode === 'fixed' ? prev.fixedAmount || copy.defaultFixedAmount : prev.fixedAmount,
    }));
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.pfEditTitle}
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
      <div className="space-y-5">
        <ToggleCard
          label={copy.enablePf}
          description={copy.enablePfHint}
          checked={draft.enabled}
          onChange={(next) => setDraft((prev) => ({ ...prev, enabled: next }))}
        />

        <div>
          <p className="mb-2 text-sm font-semibold text-surface-900">{copy.calculationMethod}</p>
          <div className="space-y-3">
            <label
              className={cn(
                'flex cursor-pointer gap-3 rounded-xl border px-4 py-3 transition',
                draft.calculationMode === 'formula'
                  ? 'border-brand-200 bg-brand-50/40'
                  : 'border-surface-200 bg-white',
              )}
            >
              <input
                type="radio"
                name="pf-mode"
                className="mt-1"
                checked={draft.calculationMode === 'formula'}
                onChange={() => setMode('formula')}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-surface-900">
                  {copy.statutoryFormula}
                </span>
                <span className="mt-2 block">
                  <FormulaBlock lines={copy.pfFormulaLines} />
                </span>
              </span>
            </label>

            <label
              className={cn(
                'flex cursor-pointer gap-3 rounded-xl border px-4 py-3 transition',
                draft.calculationMode === 'fixed'
                  ? 'border-brand-200 bg-brand-50/40'
                  : 'border-surface-200 bg-white',
              )}
            >
              <input
                type="radio"
                name="pf-mode"
                className="mt-1"
                checked={draft.calculationMode === 'fixed'}
                onChange={() => setMode('fixed')}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-surface-900">
                  {copy.fixedAmount}
                </span>
                <span className="mt-1 block text-xs text-surface-500">{copy.fixedAmountHint}</span>
                {draft.calculationMode === 'fixed' && (
                  <div className="mt-3">
                    <Input
                      label={copy.pfAmountLabel}
                      type="number"
                      min={1}
                      value={String(draft.fixedAmount)}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          fixedAmount: Number(e.target.value) || copy.defaultFixedAmount,
                        }))
                      }
                    />
                  </div>
                )}
              </span>
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-surface-900">{copy.overrideTitle}</p>
              <p className="mt-1 text-xs text-surface-600">{copy.pfOverrideHint}</p>
            </div>
            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, overridden: !prev.overridden }))}
              className={cn(
                'shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                draft.overridden
                  ? 'bg-amber-600 text-white'
                  : 'border border-amber-300 bg-white text-amber-800 hover:bg-amber-100',
              )}
            >
              {draft.overridden ? common.overrideOn : common.override}
            </button>
          </div>
          {draft.overridden && (
            <p className="mt-3 text-xs font-medium text-amber-900">
              {formatPayGroupsCopy(copy.overrideActiveMessage, { type: 'PF' })}
            </p>
          )}
        </div>
      </div>
    </Drawer>
  );
}

function EditEsiContributionDrawer({
  open,
  onClose,
  esi,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  esi: PayGroupContributionsConfig['esi'];
  onSave: (next: PayGroupContributionsConfig['esi']) => void;
}) {
  const [draft, setDraft] = useState(esi);

  useEffect(() => {
    setDraft(esi);
  }, [esi, open]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.esiEditTitle}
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
      <div className="space-y-5">
        <ToggleCard
          label={copy.enableEsi}
          description={copy.enableEsiHint}
          checked={draft.enabled}
          onChange={(next) => setDraft((prev) => ({ ...prev, enabled: next }))}
        />

        <div className="rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <p className="font-semibold">{copy.esiEligibilityTitle}</p>
          <p className="mt-1 text-xs leading-relaxed">
            {formatPayGroupsCopy(copy.esiEligibilityHint, {
              limit: Number(copy.esiMonthlyWageLimit).toLocaleString('en-IN'),
            })}
          </p>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-surface-900">{copy.esiFormulaTitle}</p>
          <FormulaBlock
            lines={[
              formatPayGroupsCopy(copy.esiEmployeeFormula, { percent: draft.employeePercent }),
              formatPayGroupsCopy(copy.esiEmployerFormula, { percent: draft.employerPercent }),
            ]}
          />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Input
              label={copy.employeePercentLabel}
              type="number"
              step="0.01"
              min={0}
              value={String(draft.employeePercent)}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  employeePercent: Number(e.target.value) || copy.defaultEmployeePercent,
                }))
              }
            />
            <Input
              label={copy.employerPercentLabel}
              type="number"
              step="0.01"
              min={0}
              value={String(draft.employerPercent)}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  employerPercent: Number(e.target.value) || copy.defaultEmployerPercent,
                }))
              }
            />
          </div>
        </div>
      </div>
    </Drawer>
  );
}

export function ContributionsTabContent({
  contributions,
  onSave,
}: {
  contributions: PayGroupContributionsConfig;
  onSave: (next: PayGroupContributionsConfig) => void;
}) {
  const [pfEditOpen, setPfEditOpen] = useState(false);
  const [esiEditOpen, setEsiEditOpen] = useState(false);

  const pfModeLabel =
    contributions.pf.calculationMode === 'formula'
      ? copy.modeFormulaLabel
      : formatPayGroupsCopy(copy.modeFixedLabel, {
          amount: contributions.pf.fixedAmount.toLocaleString('en-IN'),
        });

  return (
    <>
      <div className="space-y-4">
        <Card className="border-surface-200/80 shadow-sm">
          <CardContent className="pt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-semibold text-surface-900">{copy.pfTitle}</h4>
                  <OverrideBadge active={contributions.pf.overridden} />
                </div>
                <p className="mt-1 text-xs text-surface-500">
                  {contributions.pf.enabled ? common.enabled : common.disabled}
                  {copy.statusSeparator}
                  {pfModeLabel}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<EditOutlinedIcon className="!text-[15px]" />}
                onClick={() => setPfEditOpen(true)}
              >
                {common.edit}
              </Button>
            </div>

            {contributions.pf.calculationMode === 'formula' ? (
              <div className="mt-4">
                <FormulaBlock lines={copy.pfFormulaLines} />
              </div>
            ) : (
              <div className="mt-4 rounded-lg border border-surface-200 bg-surface-50 px-3 py-3 text-sm text-surface-700">
                {copy.fixedAmountSummary}{' '}
                <span className="font-semibold">
                  INR {contributions.pf.fixedAmount.toLocaleString('en-IN')}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-surface-200/80 shadow-sm">
          <CardContent className="pt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-semibold text-surface-900">{copy.esiTitle}</h4>
                </div>
                <p className="mt-1 text-xs text-surface-500">
                  {contributions.esi.enabled ? common.enabled : common.disabled}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-sky-800">
                  {formatPayGroupsCopy(copy.esiEligibilityHint, {
                    limit: Number(copy.esiMonthlyWageLimit).toLocaleString('en-IN'),
                  })}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<EditOutlinedIcon className="!text-[15px]" />}
                onClick={() => setEsiEditOpen(true)}
              >
                {common.edit}
              </Button>
            </div>

            <div className="mt-4">
              <FormulaBlock
                lines={[
                  formatPayGroupsCopy(copy.esiEmployeeFormula, {
                    percent: contributions.esi.employeePercent,
                  }),
                  formatPayGroupsCopy(copy.esiEmployerFormula, {
                    percent: contributions.esi.employerPercent,
                  }),
                ]}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <EditPfContributionDrawer
        open={pfEditOpen}
        onClose={() => setPfEditOpen(false)}
        pf={contributions.pf}
        onSave={(pf) => onSave({ ...contributions, pf })}
      />
      <EditEsiContributionDrawer
        open={esiEditOpen}
        onClose={() => setEsiEditOpen(false)}
        esi={contributions.esi}
        onSave={(esi) => onSave({ ...contributions, esi })}
      />
    </>
  );
}
