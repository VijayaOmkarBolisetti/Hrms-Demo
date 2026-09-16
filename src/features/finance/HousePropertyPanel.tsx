import { useMemo, useState } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Button, Drawer, Input, Select } from '@/components/ui';
import {
  addOwnedResidence,
  addRentedResidence,
  formatManageTaxCopy,
  formatTaxInr,
  housePropertyCities,
  housePropertyMonths,
  manageTaxCopy,
  removeOwnedResidence,
  removeRentedResidence,
  useSession,
  type HouseOccupancyType,
  type HousePropertyData,
  type TaxRegime,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

const copy = manageTaxCopy;

const emptyRentedDraft = {
  fromMonth: '',
  toMonth: '',
  totalRent: '',
  address: '',
  city: '',
  landlordName: '',
  landlordPan: '',
};

const emptyOwnedDraft = {
  occupancy: 'self' as HouseOccupancyType,
  address: '',
  loanInterest: '',
};

function monthLabel(value: string) {
  return housePropertyMonths.find((m) => m.value === value)?.label ?? value;
}

function cityLabel(value: string) {
  return housePropertyCities.find((c) => c.value === value)?.label ?? value;
}

function occupancyLabel(value: HouseOccupancyType) {
  if (value === 'let_out') return copy.occupancyLetOut;
  if (value === 'both') return copy.occupancyBoth;
  return copy.occupancySelf;
}

export function HousePropertyPanel({
  regime,
  data,
  onDataChange,
}: {
  regime: TaxRegime;
  data: HousePropertyData;
  onDataChange: (next: HousePropertyData) => void;
}) {
  const { session } = useSession();
  const showRented = regime === 'old';

  const [rentedOpen, setRentedOpen] = useState(false);
  const [ownedOpen, setOwnedOpen] = useState(false);
  const [rentedStep, setRentedStep] = useState(1);
  const [ownedStep, setOwnedStep] = useState(1);
  const [rentedDraft, setRentedDraft] = useState(emptyRentedDraft);
  const [ownedDraft, setOwnedDraft] = useState(emptyOwnedDraft);

  const guidePoints = useMemo(() => copy.housePropertyGuidePoints, []);

  const closeRented = () => {
    setRentedOpen(false);
    setRentedStep(1);
    setRentedDraft(emptyRentedDraft);
  };

  const closeOwned = () => {
    setOwnedOpen(false);
    setOwnedStep(1);
    setOwnedDraft(emptyOwnedDraft);
  };

  const saveRented = () => {
    const next = addRentedResidence(session, {
      fromMonth: rentedDraft.fromMonth,
      toMonth: rentedDraft.toMonth,
      totalRent: Number(rentedDraft.totalRent) || 0,
      address: rentedDraft.address.trim(),
      city: rentedDraft.city,
      landlordName: rentedDraft.landlordName.trim() || undefined,
      landlordPan: rentedDraft.landlordPan.trim() || undefined,
    });
    onDataChange(next);
    closeRented();
  };

  const saveOwned = () => {
    const next = addOwnedResidence(session, {
      occupancy: ownedDraft.occupancy,
      address: ownedDraft.address.trim(),
      loanInterest: Number(ownedDraft.loanInterest) || 0,
    });
    onDataChange(next);
    closeOwned();
  };

  const rentedStep1Valid =
    Boolean(rentedDraft.fromMonth) &&
    Boolean(rentedDraft.toMonth) &&
    Boolean(rentedDraft.address.trim()) &&
    Boolean(rentedDraft.city);

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-base font-semibold text-surface-900">{copy.housePropertyTitle}</h4>
        <p className="mt-0.5 text-xs text-surface-500">{copy.housePropertySubtitle}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          {showRented ? (
            <section className="rounded-xl border border-surface-200 bg-white p-4">
              <h5 className="text-sm font-semibold text-surface-900">{copy.rentedResidenceTitle}</h5>
              {data.rented.length === 0 ? (
                <div className="mt-3 rounded-lg border border-sky-100 bg-sky-50 px-4 py-6 text-center">
                  <HomeOutlinedIcon className="!text-[28px] text-sky-400" />
                  <p className="mt-2 text-sm text-surface-600">{copy.noRentalDetails}</p>
                  <Button
                    size="sm"
                    className="mt-3 cursor-pointer"
                    onClick={() => setRentedOpen(true)}
                  >
                    {copy.addRentedResidence}
                  </Button>
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  {data.rented.map((row) => (
                    <div
                      key={row.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-surface-200 px-3 py-2.5"
                    >
                      <div className="min-w-0 text-sm">
                        <p className="font-medium text-surface-900">
                          {monthLabel(row.fromMonth)} – {monthLabel(row.toMonth)}
                        </p>
                        <p className="text-xs text-surface-500">
                          {cityLabel(row.city)} · {formatTaxInr(row.totalRent)}
                        </p>
                        <p className="mt-1 truncate text-xs text-surface-600">{row.address}</p>
                      </div>
                      <button
                        type="button"
                        className="cursor-pointer rounded-lg p-1.5 text-surface-400 hover:bg-rose-50 hover:text-rose-600"
                        title={copy.remove}
                        onClick={() => onDataChange(removeRentedResidence(session, row.id))}
                      >
                        <DeleteOutlineIcon className="!text-[18px]" />
                      </button>
                    </div>
                  ))}
                  <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => setRentedOpen(true)}
                  >
                    {copy.addRentedResidence}
                  </Button>
                </div>
              )}
            </section>
          ) : null}

          <section className="rounded-xl border border-surface-200 bg-white p-4">
            <h5 className="text-sm font-semibold text-surface-900">{copy.ownedResidenceTitle}</h5>
            {data.owned.length === 0 ? (
              <div className="mt-3 rounded-lg border border-sky-100 bg-sky-50 px-4 py-6 text-center">
                <HomeOutlinedIcon className="!text-[28px] text-sky-400" />
                <p className="mt-2 text-sm text-surface-600">{copy.noOwnResidenceDetails}</p>
                <Button size="sm" className="mt-3 cursor-pointer" onClick={() => setOwnedOpen(true)}>
                  {copy.addOwnResidence}
                </Button>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {data.owned.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-surface-200 px-3 py-2.5"
                  >
                    <div className="min-w-0 text-sm">
                      <p className="font-medium text-surface-900 line-clamp-1">
                        {occupancyLabel(row.occupancy).split('(')[0]}
                      </p>
                      <p className="text-xs text-surface-500">
                        {copy.loanInterest}: {formatTaxInr(row.loanInterest)}
                      </p>
                      <p className="mt-1 truncate text-xs text-surface-600">{row.address}</p>
                    </div>
                    <button
                      type="button"
                      className="cursor-pointer rounded-lg p-1.5 text-surface-400 hover:bg-rose-50 hover:text-rose-600"
                      title={copy.remove}
                      onClick={() => onDataChange(removeOwnedResidence(session, row.id))}
                    >
                      <DeleteOutlineIcon className="!text-[18px]" />
                    </button>
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  className="cursor-pointer"
                  onClick={() => setOwnedOpen(true)}
                >
                  {copy.addOwnResidence}
                </Button>
              </div>
            )}
          </section>
        </div>

        <aside className="rounded-xl border border-surface-200 bg-surface-50 p-4">
          <div className="flex items-center gap-2">
            <InfoOutlinedIcon className="!text-[18px] text-brand-700" />
            <p className="text-sm font-semibold text-surface-900">{copy.housePropertyGuideTitle}</p>
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-xs text-surface-600">
            {guidePoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </aside>
      </div>

      <Drawer
        open={rentedOpen}
        onClose={closeRented}
        title={copy.addRentedDrawerTitle}
        description={formatManageTaxCopy(copy.stepOf, { current: rentedStep, total: 2 })}
        footer={
          <div className="flex justify-end gap-2">
            {rentedStep === 2 ? (
              <Button variant="outline" className="cursor-pointer" onClick={() => setRentedStep(1)}>
                {copy.back}
              </Button>
            ) : (
              <Button variant="outline" className="cursor-pointer" onClick={closeRented}>
                {copy.cancel}
              </Button>
            )}
            {rentedStep === 1 ? (
              <Button
                className="cursor-pointer"
                disabled={!rentedStep1Valid}
                onClick={() => setRentedStep(2)}
              >
                {copy.next}
              </Button>
            ) : (
              <Button className="cursor-pointer" onClick={saveRented}>
                {copy.save}
              </Button>
            )}
          </div>
        }
      >
        {rentedStep === 1 ? (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-surface-900">{copy.rentalDetailsHeading}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label={copy.fromMonth}
                value={rentedDraft.fromMonth}
                onChange={(e) => setRentedDraft((d) => ({ ...d, fromMonth: e.target.value }))}
                options={[{ label: copy.selectMonth, value: '' }, ...housePropertyMonths]}
              />
              <Select
                label={copy.toMonth}
                value={rentedDraft.toMonth}
                onChange={(e) => setRentedDraft((d) => ({ ...d, toMonth: e.target.value }))}
                options={[{ label: copy.selectMonth, value: '' }, ...housePropertyMonths]}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">
                {copy.totalRent}
              </label>
              <div className="flex items-center overflow-hidden rounded-lg border border-surface-200">
                <span className="border-r border-surface-200 bg-surface-50 px-2 py-2 text-xs text-surface-500">
                  {copy.currencyPrefix}
                </span>
                <input
                  type="number"
                  min={0}
                  className="w-full px-3 py-2 text-sm outline-none"
                  placeholder={copy.amountPlaceholder}
                  value={rentedDraft.totalRent}
                  onChange={(e) => setRentedDraft((d) => ({ ...d, totalRent: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">
                {copy.address}
              </label>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
                value={rentedDraft.address}
                onChange={(e) => setRentedDraft((d) => ({ ...d, address: e.target.value }))}
              />
            </div>
            <Select
              label={copy.city}
              value={rentedDraft.city}
              onChange={(e) => setRentedDraft((d) => ({ ...d, city: e.target.value }))}
              options={[{ label: copy.selectCity, value: '' }, ...housePropertyCities]}
            />
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              {copy.rentReceiptsLink}
              <InfoOutlinedIcon className="!text-[14px]" />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <Input
              label={copy.landlordName}
              value={rentedDraft.landlordName}
              onChange={(e) => setRentedDraft((d) => ({ ...d, landlordName: e.target.value }))}
            />
            <Input
              label={copy.landlordPan}
              value={rentedDraft.landlordPan}
              onChange={(e) => setRentedDraft((d) => ({ ...d, landlordPan: e.target.value }))}
            />
          </div>
        )}
      </Drawer>

      <Drawer
        open={ownedOpen}
        onClose={closeOwned}
        title={copy.addOwnDrawerTitle}
        description={formatManageTaxCopy(copy.stepOf, { current: ownedStep, total: 2 })}
        footer={
          <div className="flex justify-end gap-2">
            {ownedStep === 2 ? (
              <Button variant="outline" className="cursor-pointer" onClick={() => setOwnedStep(1)}>
                {copy.back}
              </Button>
            ) : (
              <Button variant="outline" className="cursor-pointer" onClick={closeOwned}>
                {copy.cancel}
              </Button>
            )}
            {ownedStep === 1 ? (
              <Button className="cursor-pointer" onClick={() => setOwnedStep(2)}>
                {copy.next}
              </Button>
            ) : (
              <Button
                className="cursor-pointer"
                disabled={!ownedDraft.address.trim()}
                onClick={saveOwned}
              >
                {copy.save}
              </Button>
            )}
          </div>
        }
      >
        {ownedStep === 1 ? (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-surface-900">{copy.chooseOccupancyType}</p>
            {(
              [
                ['self', copy.occupancySelf],
                ['let_out', copy.occupancyLetOut],
                ['both', copy.occupancyBoth],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={cn(
                  'flex cursor-pointer gap-3 rounded-xl border px-4 py-3 text-sm transition',
                  ownedDraft.occupancy === value
                    ? 'border-brand-300 bg-brand-50 text-brand-900'
                    : 'border-surface-200 hover:bg-surface-50',
                )}
              >
                <input
                  type="radio"
                  className="mt-0.5"
                  checked={ownedDraft.occupancy === value}
                  onChange={() => setOwnedDraft((d) => ({ ...d, occupancy: value }))}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">
                {copy.propertyAddress}
              </label>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
                value={ownedDraft.address}
                onChange={(e) => setOwnedDraft((d) => ({ ...d, address: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">
                {copy.loanInterest}
              </label>
              <div className="flex items-center overflow-hidden rounded-lg border border-surface-200">
                <span className="border-r border-surface-200 bg-surface-50 px-2 py-2 text-xs text-surface-500">
                  {copy.currencyPrefix}
                </span>
                <input
                  type="number"
                  min={0}
                  className="w-full px-3 py-2 text-sm outline-none"
                  placeholder={copy.amountPlaceholder}
                  value={ownedDraft.loanInterest}
                  onChange={(e) => setOwnedDraft((d) => ({ ...d, loanInterest: e.target.value }))}
                />
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
