import { useEffect, useMemo, useState } from 'react';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTable,
  Modal,
  Select,
} from '@/components/ui';
import { Section150kDeductionsPanel } from '@/features/finance/Section150kDeductionsPanel';
import { OtherDeductionsPanel } from '@/features/finance/OtherDeductionsPanel';
import { useQueryTab } from '@/shared/hooks/useRoutedTab';
import { TaxSavingAllowancesPanel } from '@/features/finance/TaxSavingAllowancesPanel';
import { HousePropertyPanel } from '@/features/finance/HousePropertyPanel';
import {
  formatManageTaxCopy,
  formatTaxInr,
  getHousePropertyData,
  getManageTaxOverview,
  getOtherDeductionsItems,
  getSection150kItems,
  getTaxRegime,
  manageTaxCopy,
  manageTaxMeta,
  newRegimeSlabs,
  setTaxRegime,
  taxDeclarationTabs,
  useSession,
  type HousePropertyData,
  type OtherDeductionItem,
  type TaxRegime,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';
import { cn } from '@/shared/utils/cn';

const copy = manageTaxCopy;

function RegimeInfoModal({
  open,
  target,
  current,
  onClose,
  onContinue,
  onSwitch,
}: {
  open: boolean;
  target: TaxRegime;
  current: TaxRegime;
  onClose: () => void;
  onContinue: () => void;
  onSwitch: () => void;
}) {
  const switchingToNew = target === 'new';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={switchingToNew ? copy.switchToNewTitle : copy.switchToOldTitle}
      size="xl"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onContinue}>
            {switchingToNew ? copy.continueOld : copy.continueNew}
          </Button>
          <Button onClick={onSwitch}>
            {switchingToNew ? copy.switchToNew : copy.switchToOld}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-sm">
        <p className="font-semibold text-surface-900">
          {current === 'old' ? copy.currentRegimeOld : copy.currentRegimeNew}
        </p>

        <div className="rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sky-900">
          {formatManageTaxCopy(copy.defaultRegimeNote, {
            deadline: manageTaxMeta.switchDeadline,
          })}
        </div>

        <p className="text-xs text-surface-600">{copy.compareHint}</p>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-surface-500">
            {copy.slabsHeading}
          </p>
          <div className="overflow-hidden rounded-xl border border-surface-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-50 text-xs uppercase tracking-wide text-surface-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">{copy.slabIncomeHeader}</th>
                  <th className="px-3 py-2 font-semibold">{copy.slabRateHeader}</th>
                </tr>
              </thead>
              <tbody>
                {newRegimeSlabs.map((row) => (
                  <tr key={row.income} className="border-t border-surface-100">
                    <td className="px-3 py-2 text-surface-700">{row.income}</td>
                    <td className="px-3 py-2 font-medium text-surface-900">{row.rate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <ul className="list-disc space-y-1 pl-5 text-xs text-surface-700">
          {copy.newRegimePoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>

        <div>
          <p className="mb-2 text-sm font-semibold text-surface-900">{copy.notAvailableHeading}</p>
          <ul className="grid gap-1 text-xs text-surface-600 sm:grid-cols-2">
            {copy.notAvailableItems.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="text-surface-400">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Modal>
  );
}

function ConfirmSwitchModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={copy.confirmSwitchTitle}
      size="md"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button onClick={onConfirm}>{copy.confirmSwitchNew}</Button>
        </div>
      }
    >
      <div className="space-y-2 text-sm text-surface-700">
        <p>{copy.confirmSwitchBody1}</p>
        <p className="font-medium text-surface-900">{copy.confirmSwitchBody2}</p>
      </div>
    </Modal>
  );
}

export function ManageTaxPanel() {
  const { session } = useSession();
  const [regime, setRegimeState] = useState<TaxRegime>(() => getTaxRegime(session));
  const [declTab, setDeclTab] = useQueryTab(
    'taxTab',
    taxDeclarationTabs.map((t) => t.id),
    'd1',
  );
  const [infoOpen, setInfoOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<TaxRegime>('new');
  const [section150kItems, setSection150kItems] = useState(() => getSection150kItems(session));
  const [otherDeductionItems, setOtherDeductionItems] = useState<OtherDeductionItem[]>(() =>
    getOtherDeductionsItems(session, getTaxRegime(session)),
  );
  const [housePropertyData, setHousePropertyData] = useState<HousePropertyData>(() =>
    getHousePropertyData(session),
  );

  useEffect(() => {
    setSection150kItems(getSection150kItems(session));
    setOtherDeductionItems(getOtherDeductionsItems(session, regime));
    setHousePropertyData(getHousePropertyData(session));
  }, [session, regime]);

  const overview = useMemo(
    () => getManageTaxOverview(session, session.user, regime),
    [session, regime, section150kItems, otherDeductionItems, housePropertyData],
  );

  const categoryColumns: TableColumn<(typeof overview.categoryRows)[number]>[] = [
    { key: 'declarations', header: 'Declarations', render: (r) => r.declarations },
    { key: 'numberOfDeclarations', header: 'Number of declarations' },
    {
      key: 'amountDeclared',
      header: 'Amount declared',
      render: (r) => formatTaxInr(r.amountDeclared),
    },
    { key: 'proofSubmitted', header: 'Proof submitted' },
    {
      key: 'amountRejected',
      header: 'Amount rejected',
      render: (r) => formatTaxInr(r.amountRejected),
    },
    {
      key: 'amountAccepted',
      header: 'Amount accepted',
      render: (r) => formatTaxInr(r.amountAccepted),
    },
  ];

  const openRegimeFlow = () => {
    const target: TaxRegime = regime === 'new' ? 'old' : 'new';
    setPendingTarget(target);
    setInfoOpen(true);
  };

  const applyRegime = (next: TaxRegime) => {
    setTaxRegime(session, next);
    setRegimeState(next);
    setInfoOpen(false);
    setConfirmOpen(false);
  };

  const bannerTemplate = regime === 'new' ? copy.regimeBannerNew : copy.regimeBannerOld;
  const bannerParts = bannerTemplate.split('{action}');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-surface-900">{copy.declarationTitle}</h3>
          <InfoOutlinedIcon className="!text-[18px] text-surface-400" />
        </div>
        <Select
          value={overview.financialYear}
          onChange={() => undefined}
          options={[{ label: overview.financialYear, value: overview.financialYear }]}
          className="w-56"
        />
      </div>

      <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
        {bannerParts[0]}
        <button type="button" className="cursor-pointer font-semibold underline" onClick={openRegimeFlow}>
          {copy.clickHere}
        </button>
        {bannerParts[1] ?? ''}
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-surface-900">{copy.investmentDeclaration}</p>
              <Badge variant="success">{overview.declarationWindow}</Badge>
            </div>
            <p className="mt-2 text-xs text-surface-500">
              {copy.currentWindowLabel}: {overview.currentWindowEnds} · {copy.monthlyWindowLabel}:{' '}
              {overview.monthlyWindow}
            </p>
          </div>
          <Button size="sm">{copy.declareNow}</Button>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-semibold uppercase text-surface-400">
              {copy.netTaxableIncome}
            </p>
            <p className="mt-2 text-xl font-bold tabular-nums">
              {formatTaxInr(overview.netTaxableIncome)}
            </p>
            <button type="button" className="mt-2 cursor-pointer text-xs font-medium text-brand-700 hover:underline">
              {regime === 'new' ? copy.detailedTaxComputation : copy.incomeTaxComputation}
            </button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-semibold uppercase text-surface-400">
              {copy.totalTaxPayable}
            </p>
            <p className="mt-2 text-xl font-bold tabular-nums">
              {formatTaxInr(overview.totalTaxPayable)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-semibold uppercase text-surface-400">
              {copy.taxAlreadyPaid}
            </p>
            <p className="mt-2 text-xl font-bold tabular-nums">
              {formatTaxInr(overview.taxAlreadyPaid)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-5">
          <div className="flex flex-wrap gap-1 border-b border-surface-100 pb-2">
            {taxDeclarationTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDeclTab(tab.id)}
                className={cn(
                  'cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium transition',
                  declTab === tab.id
                    ? 'bg-brand-50 text-brand-800'
                    : 'text-surface-500 hover:bg-surface-50',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {declTab === 'd1' ? (
            <Section150kDeductionsPanel
              regime={regime}
              items={section150kItems}
              onItemsChange={setSection150kItems}
            />
          ) : declTab === 'd2' ? (
            <OtherDeductionsPanel
              regime={regime}
              items={otherDeductionItems}
              onItemsChange={setOtherDeductionItems}
            />
          ) : declTab === 'd3' ? (
            <TaxSavingAllowancesPanel />
          ) : declTab === 'd4' ? (
            <HousePropertyPanel
              regime={regime}
              data={housePropertyData}
              onDataChange={setHousePropertyData}
            />
          ) : declTab === 'all' ? (
            <DataTable
              columns={categoryColumns}
              data={overview.categoryRows}
              emptyTitle="No declarations"
            />
          ) : (
            <DataTable
              columns={categoryColumns}
              data={overview.categoryRows.filter((row) => row.id === declTab)}
              emptyTitle="No declarations"
            />
          )}
        </CardContent>
      </Card>

      {declTab !== 'd1' && declTab !== 'd2' && declTab !== 'd3' && declTab !== 'd4' ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{copy.monthlyTaxTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-6 text-sm">
              <div>
                <p className="text-[11px] uppercase text-surface-400">{copy.totalTaxPayable}</p>
                <p className="font-semibold tabular-nums">{formatTaxInr(overview.totalTaxPayable)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-surface-400">{copy.taxPaidTillNow}</p>
                <p className="font-semibold tabular-nums">{formatTaxInr(overview.taxAlreadyPaid)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-surface-400">{copy.remainingTax}</p>
                <p className="font-semibold tabular-nums">{formatTaxInr(overview.remainingTax)}</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <div className="flex min-w-max gap-2">
                {overview.monthlyTax.map((month) => (
                  <div
                    key={month.month}
                    className="w-20 rounded-lg border border-surface-200 bg-surface-50 px-2 py-2 text-center"
                  >
                    <p className="text-[10px] font-semibold uppercase text-surface-400">
                      {month.month}
                    </p>
                    <p className="mt-1 text-xs font-semibold tabular-nums text-surface-800">
                      {formatTaxInr(month.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-[11px] text-surface-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-500" /> {copy.previousEmployer}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-violet-500" /> {copy.currentEmployer}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-orange-400" /> {copy.projectedSalary}
              </span>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <RegimeInfoModal
        open={infoOpen}
        target={pendingTarget}
        current={regime}
        onClose={() => setInfoOpen(false)}
        onContinue={() => setInfoOpen(false)}
        onSwitch={() => {
          if (pendingTarget === 'new') {
            setInfoOpen(false);
            setConfirmOpen(true);
            return;
          }
          applyRegime('old');
        }}
      />

      <ConfirmSwitchModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => applyRegime('new')}
      />
    </div>
  );
}
