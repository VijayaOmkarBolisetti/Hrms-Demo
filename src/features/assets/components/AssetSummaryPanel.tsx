import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button, Card, CardContent, Select } from '@/components/ui';
import {
  getAssetAvailabilityByCondition,
  getAssetCategoryOptions,
  getAssetSummaryStats,
} from '@/shared/data';
import type { Asset } from '@/shared/types';
import { cn } from '@/shared/utils/cn';
import { SectionTitle } from './AssetShared';

const CONDITION_COLORS = {
  Excellent: '#34d399',
  Good: '#60a5fa',
  Fair: '#fbbf24',
  Poor: '#f87171',
} as const;

function SummaryKpi({
  label,
  value,
  action,
  onAction,
}: {
  label: string;
  value: number;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <Card
      className={cn(
        'p-5 transition duration-200 hover:border-brand-200',
        onAction && 'cursor-pointer',
      )}
      onClick={onAction}
      role={onAction ? 'button' : undefined}
      tabIndex={onAction ? 0 : undefined}
      onKeyDown={
        onAction
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAction();
              }
            }
          : undefined
      }
    >
      <p className="text-sm font-medium text-surface-500">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-surface-900">
        {value}
      </p>
      {action && onAction ? (
        <span className="mt-3 inline-block text-sm font-semibold text-brand-700">{action}</span>
      ) : (
        <div className="mt-3 h-5" />
      )}
    </Card>
  );
}

export function AssetSummaryPanel({
  assets,
  organizationId,
  onNavigate,
  onOpenTotalAssets,
}: {
  assets: Asset[];
  organizationId: string;
  onNavigate: (tab: string) => void;
  onOpenTotalAssets: () => void;
}) {
  const [categoryId, setCategoryId] = useState('');
  const [mode, setMode] = useState<'available' | 'notAvailable'>('available');

  const filtered = useMemo(() => {
    if (!categoryId) return assets;
    return assets.filter((a) => a.categoryId === categoryId);
  }, [assets, categoryId]);

  const stats = useMemo(() => getAssetSummaryStats(filtered), [filtered]);
  const chartData = useMemo(
    () => getAssetAvailabilityByCondition(filtered, mode),
    [filtered, mode],
  );
  const categoryOptions = useMemo(
    () => getAssetCategoryOptions(organizationId),
    [organizationId],
  );

  const yMax = Math.max(20, ...chartData.map((d) => d.total), 0) + 20;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SectionTitle title="Asset summary" />
        <div className="w-full sm:w-56">
          <Select
            options={categoryOptions}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryKpi
          label="Total Assets"
          value={stats.total}
          action="View all assets"
          onAction={onOpenTotalAssets}
        />
        <SummaryKpi
          label="Assets Available"
          value={stats.available}
          action="View Assets"
          onAction={() => onNavigate('list')}
        />
        <SummaryKpi
          label="Assets Assigned"
          value={stats.assigned}
          action="View Employees"
          onAction={() => onNavigate('assigned')}
        />
        <SummaryKpi
          label="Assets Not Available"
          value={stats.notAvailable}
          action="View Assets"
          onAction={() => onNavigate('list')}
        />
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h4 className="font-display text-base font-semibold text-surface-900">
              Asset availability by condition
            </h4>
            <div className="flex items-center gap-1 rounded-lg border border-surface-200 bg-surface-50 p-0.5">
              {(
                [
                  ['available', 'Available'],
                  ['notAvailable', 'Not Available'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium transition duration-150',
                    mode === id
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-surface-500 hover:text-surface-700',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {chartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-surface-500">
              No assets in this view
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 24, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="category"
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    label={{
                      value: 'Asset Count',
                      angle: -90,
                      position: 'insideLeft',
                      style: { fill: '#94a3b8', fontSize: 11 },
                    }}
                    domain={[0, yMax]}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148,163,184,0.12)' }}
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #e2e8f0',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="Excellent" stackId="c" fill={CONDITION_COLORS.Excellent}>
                    <LabelList
                      dataKey="Excellent"
                      position="center"
                      fill="#fff"
                      fontSize={11}
                      formatter={(v) => (Number(v) > 0 ? String(v) : '')}
                    />
                  </Bar>
                  <Bar dataKey="Good" stackId="c" fill={CONDITION_COLORS.Good}>
                    <LabelList
                      dataKey="Good"
                      position="center"
                      fill="#fff"
                      fontSize={11}
                      formatter={(v) => (Number(v) > 0 ? String(v) : '')}
                    />
                  </Bar>
                  <Bar dataKey="Fair" stackId="c" fill={CONDITION_COLORS.Fair}>
                    <LabelList
                      dataKey="Fair"
                      position="center"
                      fill="#1e293b"
                      fontSize={11}
                      formatter={(v) => (Number(v) > 0 ? String(v) : '')}
                    />
                  </Bar>
                  <Bar
                    dataKey="Poor"
                    stackId="c"
                    fill={CONDITION_COLORS.Poor}
                    radius={[6, 6, 0, 0]}
                  >
                    <LabelList dataKey="total" position="top" fill="#0f172a" fontSize={12} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-4 text-xs text-surface-500">
            {(Object.keys(CONDITION_COLORS) as Array<keyof typeof CONDITION_COLORS>).map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: CONDITION_COLORS[k] }}
                />
                {k}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => onNavigate('list')}>
          Browse asset list
        </Button>
      </div>
    </div>
  );
}
