import type { ReactNode } from 'react';
import LaptopMacOutlinedIcon from '@mui/icons-material/LaptopMacOutlined';
import TabletMacOutlinedIcon from '@mui/icons-material/TabletMacOutlined';
import DesktopWindowsOutlinedIcon from '@mui/icons-material/DesktopWindowsOutlined';
import HeadphonesOutlinedIcon from '@mui/icons-material/HeadphonesOutlined';
import KeyboardOutlinedIcon from '@mui/icons-material/KeyboardOutlined';
import PhoneIphoneOutlinedIcon from '@mui/icons-material/PhoneIphoneOutlined';
import TableRestaurantOutlinedIcon from '@mui/icons-material/TableRestaurantOutlined';
import DevicesOutlinedIcon from '@mui/icons-material/DevicesOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import type { Asset } from '@/shared/types';
import { cn } from '@/shared/utils/cn';

export function AssetTypeIcon({ type, className }: { type?: string; className?: string }) {
  const t = (type || '').toLowerCase();
  const cls = cn('!text-[18px] text-emerald-600', className);
  if (t.includes('tablet') || t.includes('ipad')) return <TabletMacOutlinedIcon className={cls} />;
  if (t.includes('monitor')) return <DesktopWindowsOutlinedIcon className={cls} />;
  if (t.includes('headset')) return <HeadphonesOutlinedIcon className={cls} />;
  if (t.includes('access') || t.includes('keyboard')) return <KeyboardOutlinedIcon className={cls} />;
  if (t.includes('mobile') || t.includes('phone')) return <PhoneIphoneOutlinedIcon className={cls} />;
  if (t.includes('mouse')) return <DevicesOutlinedIcon className={cls} />;
  if (t.includes('tv')) return <DesktopWindowsOutlinedIcon className={cls} />;
  if (t.includes('otg')) return <DevicesOutlinedIcon className={cls} />;
  if (t.includes('desk') || t.includes('furniture')) return <TableRestaurantOutlinedIcon className={cls} />;
  if (t.includes('laptop')) return <LaptopMacOutlinedIcon className={cls} />;
  return <DevicesOutlinedIcon className={cls} />;
}

export function AssetMiniCard({
  asset,
  onMenu,
}: {
  asset: Asset;
  onMenu?: () => void;
}) {
  return (
    <div className="inline-flex min-w-[200px] max-w-[240px] items-center gap-2 rounded-xl border border-surface-200 bg-surface-50 px-2.5 py-2">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50">
        <AssetTypeIcon type={asset.typeName || asset.category} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-surface-900">{asset.name}</p>
        <p className="truncate text-[11px] text-surface-500">{asset.assetCode}</p>
      </div>
      <button
        type="button"
        onClick={onMenu}
        className="rounded-md p-1 text-surface-400 transition hover:bg-white hover:text-surface-700"
        aria-label="Asset actions"
      >
        <MoreVertIcon className="!text-[18px]" />
      </button>
    </div>
  );
}

export function AssetsFilterBar({
  left,
  right,
}: {
  left: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-1 flex-wrap items-end gap-3">{left}</div>
      {right ? <div className="flex shrink-0 items-center gap-3">{right}</div> : null}
    </div>
  );
}

export function SectionTitle({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h3 className="font-display text-lg font-semibold text-surface-900">{title}</h3>
        {description ? <p className="mt-0.5 text-sm text-surface-500">{description}</p> : null}
      </div>
      {actions}
    </div>
  );
}
