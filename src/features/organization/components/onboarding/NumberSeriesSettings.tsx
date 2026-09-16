import { useEffect, useMemo, useState } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui';
import {
  getStoredNumberSeries,
  removeNumberSeries,
  upsertNumberSeries,
  useSession,
} from '@/shared/data';

function slugifySeriesValue(label: string) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || `series_${Date.now()}`;
}

export function NumberSeriesSettings() {
  const { session } = useSession();
  const orgId = session.organization.id;
  const orgCode = session.organization.code;

  const [rows, setRows] = useState(() => getStoredNumberSeries(orgId));
  const [toast, setToast] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newPrefix, setNewPrefix] = useState('{code}-X');
  const [newStart, setNewStart] = useState('4001');

  useEffect(() => {
    setRows(getStoredNumberSeries(orgId));
  }, [orgId]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const preview = useMemo(() => {
    const code = (orgCode || 'EMP').toUpperCase();
    return rows
      .filter((r) => r.value !== 'manual')
      .map((r) => {
        const prefix = (r.prefixPattern || '').replace('{code}', code);
        return {
          value: r.value,
          sample: prefix ? `${prefix}-${r.startNumber || 1}` : String(r.startNumber || ''),
        };
      });
  }, [rows, orgCode]);

  const updateStart = (value: string, startNumber: number) => {
    const current = rows.find((r) => r.value === value);
    if (!current) return;
    const next = upsertNumberSeries(orgId, { ...current, startNumber });
    setRows(next);
  };

  const updateLabel = (value: string, label: string) => {
    const current = rows.find((r) => r.value === value);
    if (!current) return;
    const next = upsertNumberSeries(orgId, { ...current, label });
    setRows(next);
  };

  const updatePrefix = (value: string, prefixPattern: string) => {
    const current = rows.find((r) => r.value === value);
    if (!current) return;
    const next = upsertNumberSeries(orgId, { ...current, prefixPattern });
    setRows(next);
  };

  const addSeries = () => {
    if (!newLabel.trim()) {
      showToast('Enter a series name');
      return;
    }
    const startNumber = Number(newStart) || 1;
    const value = slugifySeriesValue(newLabel);
    if (rows.some((r) => r.value === value)) {
      showToast('A series with that name already exists');
      return;
    }
    const next = upsertNumberSeries(orgId, {
      label: newLabel.trim(),
      value,
      prefixPattern: newPrefix.trim() || '{code}',
      startNumber,
    });
    setRows(next);
    setNewLabel('');
    setNewPrefix('{code}-X');
    setNewStart('4001');
    showToast('Number series added');
  };

  const onDelete = (value: string) => {
    const next = removeNumberSeries(orgId, value);
    setRows(next);
    showToast('Series removed');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Employee number series</CardTitle>
        <CardDescription>
          Set the starting number for Full Time, Consultant, Intern, and any custom series.
          Use <span className="font-mono text-[11px]">{'{code}'}</span> in the prefix for the org
          code ({orgCode}).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {toast ? (
          <div className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">
            {toast}
          </div>
        ) : null}

        <ul className="divide-y divide-surface-100 rounded-xl border border-surface-100">
          {rows.map((row) => {
            const sample = preview.find((p) => p.value === row.value)?.sample;
            const locked = row.value === 'manual';
            return (
              <li key={row.value} className="space-y-3 px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-surface-800">{row.label}</p>
                    {locked ? (
                      <p className="text-xs text-surface-500">Manual entry — no auto number</p>
                    ) : (
                      <p className="text-xs text-surface-500">
                        Next example: <span className="font-mono text-brand-700">{sample}</span>
                      </p>
                    )}
                  </div>
                  {!locked && row.value !== 'full_time' && row.value !== 'consultant' && row.value !== 'intern' ? (
                    <button
                      type="button"
                      title="Delete series"
                      onClick={() => onDelete(row.value)}
                      className="rounded-lg p-1.5 text-surface-400 transition hover:bg-danger-50 hover:text-danger-600"
                    >
                      <DeleteOutlineIcon className="!text-[18px]" />
                    </button>
                  ) : null}
                </div>
                {!locked ? (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Input
                      label="Series name"
                      value={row.label}
                      onChange={(e) => updateLabel(row.value, e.target.value)}
                    />
                    <Input
                      label="Prefix pattern"
                      value={row.prefixPattern}
                      onChange={(e) => updatePrefix(row.value, e.target.value)}
                      helper="e.g. {code} or {code}-C"
                    />
                    <Input
                      label="Start number"
                      type="number"
                      min={1}
                      value={String(row.startNumber || '')}
                      onChange={(e) => updateStart(row.value, Number(e.target.value) || 0)}
                    />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>

        <div className="rounded-xl border border-dashed border-surface-200 bg-surface-50/60 p-4">
          <p className="mb-3 text-sm font-semibold text-surface-800">Add another series</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Series name"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Contractor"
            />
            <Input
              label="Prefix pattern"
              value={newPrefix}
              onChange={(e) => setNewPrefix(e.target.value)}
              placeholder="{code}-X"
            />
            <Input
              label="Start number"
              type="number"
              min={1}
              value={newStart}
              onChange={(e) => setNewStart(e.target.value)}
              placeholder="4001"
            />
          </div>
          <Button className="mt-3" size="sm" onClick={addSeries}>
            Add series
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
