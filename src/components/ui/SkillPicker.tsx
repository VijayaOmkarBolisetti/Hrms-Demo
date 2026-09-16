import { useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { SearchBox } from '@/components/ui';
import { cn } from '@/shared/utils/cn';

const fieldBase =
  'w-full rounded-xl border border-surface-200 bg-white text-sm text-surface-800 placeholder:text-surface-400 transition-all duration-200 hover:border-surface-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 focus:outline-none';

export function SkillPicker({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select Skill',
  searchPlaceholder = 'Search skills...',
  addNewLabel = 'Add New Skill',
  onAddNew,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  searchPlaceholder?: string;
  addNewLabel?: string;
  onAddNew: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return options;
    return options.filter((option) => option.toLowerCase().includes(needle));
  }, [options, search]);

  const handleAddNew = () => {
    const name = search.trim();
    if (!name) return;
    onAddNew(name);
    onChange(name);
    setSearch('');
    setOpen(false);
  };

  return (
    <div className="relative w-full">
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-surface-700">{label}</label>
      )}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(fieldBase, 'flex h-10 items-center justify-between px-3 text-left')}
      >
        <span className={cn('truncate', !value && 'text-surface-400')}>
          {value || placeholder}
        </span>
        <ExpandMoreIcon className="shrink-0 text-surface-400 !text-[20px]" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => {
              setOpen(false);
              setSearch('');
            }}
          />
          <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-surface-200 bg-white shadow-[var(--shadow-elevated)]">
            <div className="border-b border-surface-100 p-2">
              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder={searchPlaceholder}
                inputId="skill-picker-search"
                inputName="skill-picker-search"
              />
            </div>
            <div className="max-h-48 overflow-auto p-1.5 scrollbar-thin">
              {filtered.length === 0 ? (
                <p className="px-3 py-2 text-sm text-surface-400">No skills found</p>
              ) : (
                filtered.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      onChange(option);
                      setOpen(false);
                      setSearch('');
                    }}
                    className={cn(
                      'flex w-full rounded-lg px-3 py-2 text-left text-sm transition-colors',
                      value === option
                        ? 'bg-brand-50 font-medium text-brand-800'
                        : 'text-surface-700 hover:bg-surface-50',
                    )}
                  >
                    {option}
                  </button>
                ))
              )}
            </div>
            <button
              type="button"
              onClick={handleAddNew}
              className="flex w-full items-center gap-1 border-t border-surface-100 px-3 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50"
            >
              <AddIcon className="!text-[16px]" />
              {addNewLabel}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
