import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type {
  StatusVariant,
  EmployeeStatus,
  AttendanceStatus,
  LeaveStatus,
  AssetStatus,
} from '@/shared/types';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function fullName(first: string, last: string): string {
  return `${first} ${last}`.trim();
}

export function formatDate(date: string): string {
  if (!date) return '—';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function statusToVariant(
  status: EmployeeStatus | AttendanceStatus | LeaveStatus | AssetStatus | string,
): StatusVariant {
  const map: Record<string, StatusVariant> = {
    Active: 'success',
    Present: 'success',
    Approved: 'success',
    Verified: 'success',
    Available: 'success',
    Assigned: 'brand',
    'On Leave': 'warning',
    Late: 'warning',
    Pending: 'warning',
    Probation: 'info',
    'Half Day': 'info',
    'Work From Home': 'info',
    'Notice Period': 'warning',
    Absent: 'danger',
    Rejected: 'danger',
    Cancelled: 'neutral',
    Withdrawn: 'neutral',
    Exited: 'neutral',
    'Login Disabled': 'danger',
    Holiday: 'brand',
    Weekend: 'neutral',
    'Under Repair': 'warning',
    'Not Available': 'danger',
    Retired: 'neutral',
    Fulfilled: 'success',
    Completed: 'success',
    Uploaded: 'success',
    Skipped: 'neutral',
    'In Progress': 'info',
    'Not Initiated': 'neutral',
  };
  return map[status] ?? 'neutral';
}

export function avatarColor(seed: string): string {
  const colors = [
    'bg-brand-700',
    'bg-sky-700',
    'bg-emerald-700',
    'bg-amber-700',
    'bg-rose-700',
    'bg-indigo-700',
    'bg-teal-700',
    'bg-slate-700',
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export type ThemeColorId =
  | 'purple'
  | 'teal'
  | 'blue'
  | 'green'
  | 'orange'
  | 'pink'
  | 'indigo'
  | 'crimson'
  | 'rose'
  | 'amber'
  | 'sky'
  | 'violet'
  | 'lime';

export type ColorMode = 'light' | 'dark';

/** Theme metadata only — palettes live in index.css via [data-brand-theme]. */
export const THEME_COLORS: Array<{ id: ThemeColorId; label: string }> = [
  { id: 'purple', label: 'Purple' },
  { id: 'teal', label: 'Teal' },
  { id: 'blue', label: 'Blue' },
  { id: 'green', label: 'Green' },
  { id: 'orange', label: 'Orange' },
  { id: 'pink', label: 'Pink' },
  { id: 'indigo', label: 'Indigo' },
  { id: 'crimson', label: 'Crimson' },
  { id: 'rose', label: 'Rose' },
  { id: 'amber', label: 'Amber' },
  { id: 'sky', label: 'Sky' },
  { id: 'violet', label: 'Violet' },
  { id: 'lime', label: 'Lime' },
];

const THEME_STORAGE_KEY = 'hrms-theme-color';
const COLOR_MODE_STORAGE_KEY = 'hrms-color-mode';

export function getStoredThemeColor(): ThemeColorId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (THEME_COLORS.some((c) => c.id === raw)) return raw as ThemeColorId;
  } catch {
    /* ignore */
  }
  return 'purple';
}

export function applyBrandTheme(id: ThemeColorId) {
  const theme = THEME_COLORS.find((c) => c.id === id) ?? THEME_COLORS[0];
  document.documentElement.dataset.brandTheme = theme.id;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent('hrms-brand-theme-updated', { detail: theme.id }));
}

export function getStoredColorMode(): ColorMode {
  try {
    const raw = localStorage.getItem(COLOR_MODE_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
  } catch {
    /* ignore */
  }
  return 'light';
}

export function applyColorMode(mode: ColorMode) {
  document.documentElement.classList.toggle('dark', mode === 'dark');
  try {
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent('hrms-color-mode-updated', { detail: mode }));
}
