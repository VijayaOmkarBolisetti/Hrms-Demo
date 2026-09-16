import { useMemo, useRef, useState } from 'react';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import SearchIcon from '@mui/icons-material/Search';
import { Input, Select, Tooltip, TooltipProvider } from '@/components/ui';
import {
  formatManageTaxCopy,
  formatTaxInr,
  getOtherDeductionsSummary,
  manageTaxCopy,
  saveOtherDeductionsItems,
  section150kStatusFilters,
  section150kStatusLabel,
  useSession,
  type OtherDeductionItem,
  type Section150kStatus,
  type TaxRegime,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

const copy = manageTaxCopy;

type EditDraft = {
  amount: string;
  proofFileName?: string;
  proofUploaded: boolean;
};

function DeductionHelp({ description }: { description: string }) {
  return (
    <Tooltip content={description} side="top">
      <button
        type="button"
        className="inline-flex cursor-pointer text-surface-400 hover:text-brand-700"
        aria-label="Help"
      >
        <HelpOutlineIcon className="!text-[16px]" />
      </button>
    </Tooltip>
  );
}

function StatusBadge({
  status,
  editing,
}: {
  status: Section150kStatus;
  editing?: boolean;
}) {
  const label = editing ? copy.statusProvisionallyApproved : section150kStatusLabel(status);
  const tone =
    status === 'auto_accepted' || status === 'accepted'
      ? 'text-emerald-700'
      : editing || status === 'pending'
        ? 'text-amber-700'
        : status === 'rejected'
          ? 'text-rose-700'
          : 'text-surface-600';

  return (
    <span className={cn('inline-flex items-center gap-1 text-sm', tone)}>
      {(status === 'auto_accepted' || status === 'accepted' || editing) && (
        <CheckCircleOutlineIcon className="!text-[16px]" />
      )}
      {label}
    </span>
  );
}

export function OtherDeductionsPanel({
  regime,
  items,
  onItemsChange,
}: {
  regime: TaxRegime;
  items: OtherDeductionItem[];
  onItemsChange: (items: OtherDeductionItem[]) => void;
}) {
  const { session } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft>({ amount: '', proofUploaded: false });
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);

  const canEdit = regime === 'old';
  const summary = useMemo(() => getOtherDeductionsSummary(items), [items]);
  const amountDeclaredDisplay = useMemo(() => {
    if (!editingId) return summary.amountDeclared;
    const current = items.find((item) => item.id === editingId)?.declared ?? 0;
    const draft = Number(editDraft.amount.replace(/,/g, '')) || 0;
    return summary.amountDeclared - current + draft;
  }, [items, editingId, editDraft.amount, summary.amountDeclared]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !item.name.toLowerCase().includes(q) &&
          !item.section.toLowerCase().includes(q) &&
          !item.description.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [items, statusFilter, search]);

  const persist = (next: OtherDeductionItem[]) => {
    saveOtherDeductionsItems(session, next);
    onItemsChange(next);
  };

  const startEdit = (item: OtherDeductionItem) => {
    if (!canEdit) return;
    setEditingId(item.id);
    setEditDraft({
      amount: item.declared > 0 ? String(item.declared) : '',
      proofFileName: item.proofFileName,
      proofUploaded: item.proof === 'uploaded',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft({ amount: '', proofUploaded: false });
    setUploadTargetId(null);
  };

  const saveEdit = (itemId: string) => {
    const amount = Number(editDraft.amount.replace(/,/g, '')) || 0;
    const next = items.map((item) =>
      item.id === itemId
        ? {
            ...item,
            declared: amount,
            proof: editDraft.proofUploaded ? 'uploaded' : 'none',
            proofFileName: editDraft.proofFileName,
            status: (amount > 0
              ? item.system
                ? 'auto_accepted'
                : 'pending'
              : item.system
                ? 'auto_accepted'
                : 'not_declared') as Section150kStatus,
          }
        : item,
    );
    persist(next);
    cancelEdit();
  };

  const deleteDeclaration = (itemId: string) => {
    const next = items.map((item) =>
      item.id === itemId
        ? {
            ...item,
            declared: 0,
            proof: 'none',
            proofFileName: undefined,
            status: (item.system ? 'auto_accepted' : 'not_declared') as Section150kStatus,
          }
        : item,
    );
    persist(next);
    if (editingId === itemId) cancelEdit();
  };

  const triggerUpload = (itemId: string) => {
    setUploadTargetId(itemId);
    fileInputRef.current?.click();
  };

  const onFileSelected = (file: File | undefined) => {
    if (!file || !uploadTargetId) return;
    setEditDraft((prev) => ({
      ...prev,
      proofUploaded: true,
      proofFileName: file.name,
    }));
    if (editingId !== uploadTargetId) {
      const item = items.find((row) => row.id === uploadTargetId);
      if (item) startEdit(item);
    }
    setUploadTargetId(null);
  };

  return (
    <TooltipProvider>
      <div className="space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => {
            onFileSelected(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div>
          <h4 className="text-base font-semibold text-surface-900">{copy.otherDeductionsTitle}</h4>
          <p className="mt-0.5 text-xs text-surface-500">{copy.otherDeductionsSubtitle}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          {(
            [
              [copy.amountDeclared, amountDeclaredDisplay],
              [copy.autoApprovedAmount, summary.autoApproved],
              [copy.amountAccepted, summary.amountAccepted],
              [copy.amountRejected, summary.amountRejected],
            ] as const
          ).map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl border border-surface-200 bg-surface-50 px-3 py-2.5"
            >
              <p className="text-[10px] font-semibold uppercase tracking-wide text-surface-500">
                {label}
              </p>
              <p className="mt-1 text-sm font-semibold tabular-nums text-surface-900">
                {formatTaxInr(value)}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-44">
            <Select
              label={copy.statusFilterLabel}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={section150kStatusFilters}
            />
          </div>
          <div className="min-w-[180px] flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={copy.searchPlaceholder}
              leftIcon={<SearchIcon />}
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-surface-200">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface-50 text-[11px] font-semibold uppercase tracking-wide text-surface-500">
              <tr>
                <th className="px-3 py-2.5">{copy.columns.section}</th>
                <th className="px-3 py-2.5">{copy.columns.deductionName}</th>
                <th className="px-3 py-2.5">{copy.columns.maxLimit}</th>
                <th className="px-3 py-2.5">{copy.columns.declaration}</th>
                <th className="px-3 py-2.5">{copy.columns.proof}</th>
                <th className="px-3 py-2.5">{copy.columns.status}</th>
                <th className="px-3 py-2.5">{copy.columns.actions}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const isEditing = canEdit && editingId === row.id;
                return (
                  <tr
                    key={row.id}
                    className={cn(
                      'border-t border-surface-100',
                      isEditing && 'bg-brand-50/40',
                    )}
                  >
                    <td className="px-3 py-3 text-surface-700">{row.section}</td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1.5 font-medium text-surface-800">
                        {row.name}
                        <DeductionHelp description={row.description} />
                      </span>
                    </td>
                    <td className="px-3 py-3 text-surface-700">{row.maxLimitLabel}</td>
                    <td className="px-3 py-3">
                      {isEditing ? (
                        <div className="flex max-w-[160px] items-center overflow-hidden rounded-lg border border-surface-200 bg-white">
                          <span className="border-r border-surface-200 bg-surface-50 px-2 py-1.5 text-xs text-surface-500">
                            {copy.currencyPrefix}
                          </span>
                          <input
                            type="number"
                            min={0}
                            className="w-full px-2 py-1.5 text-sm outline-none"
                            placeholder={copy.amountPlaceholder}
                            value={editDraft.amount}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, amount: e.target.value }))
                            }
                          />
                        </div>
                      ) : row.declared > 0 ? (
                        <span className="tabular-nums text-surface-800">
                          {formatTaxInr(row.declared)}
                        </span>
                      ) : (
                        <span className="text-surface-500">{copy.statusNotDeclared}</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {isEditing ? (
                        <div className="space-y-1">
                          <button
                            type="button"
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                            onClick={() => triggerUpload(row.id)}
                          >
                            <AttachFileIcon className="!text-[14px]" />
                            {copy.uploadDocument}
                          </button>
                          {editDraft.proofFileName ? (
                            <p className="text-xs text-surface-600">{editDraft.proofFileName}</p>
                          ) : null}
                        </div>
                      ) : row.proof === 'uploaded' && row.proofFileName ? (
                        <span className="text-xs text-surface-600">{row.proofFileName}</span>
                      ) : (
                        <span className="text-surface-500">{copy.noProof}</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={row.status} editing={isEditing} />
                    </td>
                    <td className="px-3 py-3">
                      {!canEdit ? (
                        <span className="text-xs text-surface-400">—</span>
                      ) : isEditing ? (
                        <div className="flex items-center gap-2 text-xs font-semibold">
                          <button
                            type="button"
                            className="cursor-pointer text-brand-700 hover:underline"
                            onClick={() => saveEdit(row.id)}
                          >
                            {copy.save}
                          </button>
                          <button
                            type="button"
                            className="cursor-pointer text-rose-600 hover:underline"
                            onClick={cancelEdit}
                          >
                            {copy.cancel}
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title={copy.edit}
                            className="cursor-pointer rounded-lg p-1.5 text-surface-500 hover:bg-brand-50 hover:text-brand-700"
                            onClick={() => startEdit(row)}
                          >
                            <EditOutlinedIcon className="!text-[18px]" />
                          </button>
                          <button
                            type="button"
                            title={copy.remove}
                            className="cursor-pointer rounded-lg p-1.5 text-surface-500 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => deleteDeclaration(row.id)}
                          >
                            <RemoveCircleOutlineIcon className="!text-[18px]" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-surface-500">
          {formatManageTaxCopy(copy.paginationLabel, {
            from: filtered.length ? 1 : 0,
            to: filtered.length,
            total: filtered.length,
          })}{' '}
          · {formatManageTaxCopy(copy.pageLabel, { page: 1, pages: 1 })}
        </p>
      </div>
    </TooltipProvider>
  );
}
