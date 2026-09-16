import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CheckIcon from '@mui/icons-material/Check';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import { Avatar, SearchBox } from '@/components/ui';
import { NotificationDropdown } from './NotificationDropdown';
import { OrganizationLogo } from './OrganizationLogo';
import type { NotificationItem } from '@/shared/types';
import {
  employeeSearchPlaceholder,
  getProfileCompletion,
  getTeamProfileCompletion,
  platformBranding,
  roleLabel,
  useSession,
} from '@/shared/data';
import {
  THEME_COLORS,
  applyBrandTheme,
  applyColorMode,
  cn,
  fullName,
  getStoredColorMode,
  getStoredThemeColor,
  type ColorMode,
  type ThemeColorId,
} from '@/shared/utils/cn';

function NavbarProfileProgress({
  pct,
  onClick,
  label,
}: {
  pct: number;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label ?? `Profile ${pct}% complete — click to view`}
      className="hidden items-center gap-2 rounded-xl border border-warning-100 bg-warning-50 px-2.5 py-1.5 transition hover:bg-warning-100 sm:inline-flex"
    >
      <span className="h-1.5 w-14 overflow-hidden rounded-full bg-surface-200 sm:w-16">
        <span
          className="block h-full rounded-full bg-warning-500"
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </span>
      <span className="text-xs font-bold tabular-nums text-warning-700">{pct}%</span>
    </button>
  );
}

export function TopNavigation({
  onMenuClick,
  search,
  onSearchChange,
  notifications,
  platformMode = false,
  showLogo = false,
}: {
  onMenuClick: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  notifications: NotificationItem[];
  platformMode?: boolean;
  showLogo?: boolean;
}) {
  const { session, signOut } = useSession();
  const navigate = useNavigate();
  const { user, organization } = session;
  const displayName = fullName(user.firstName, user.lastName);
  const scopeLine = platformMode
    ? `${platformBranding.globalAdminSubtitle} · ${platformBranding.name} platform`
    : session.isEmployee
      ? `${roleLabel(session.role)} · ${session.branchName || user.branch}`
      : session.isBranchAdmin
        ? `${roleLabel(session.role)} · ${session.branchName}`
        : `${roleLabel(session.role)} · ${organization.name}`;

  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [themeColor, setThemeColor] = useState<ThemeColorId>(() => getStoredThemeColor());
  const [colorMode, setColorMode] = useState<ColorMode>(() => getStoredColorMode());
  const unread = notifications.filter((n) => !n.read).length;
  const notifRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const isAdminView =
    session.isSuperAdmin || session.isOrgAdmin || session.isBranchAdmin || session.role === 'hr';

  const progressPct = useMemo(() => {
    if (isAdminView) return getTeamProfileCompletion(session).avgPct;
    return getProfileCompletion(user).pct;
  }, [isAdminView, session, user]);

  const progressPath = platformMode ? '/platform/profile-completion' : '/complete-profile';
  const progressLabel = isAdminView
    ? `Team profiles avg ${progressPct}% — click to view employees`
    : `Profile ${progressPct}% complete — click to complete`;

  useEffect(() => {
    applyBrandTheme(themeColor);
  }, [themeColor]);

  useEffect(() => {
    applyColorMode(colorMode);
  }, [colorMode]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false);
        setThemeOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const profilePath = `/employees/${user.id}`;

  const selectTheme = (id: ThemeColorId) => {
    setThemeColor(id);
    applyBrandTheme(id);
  };

  const toggleColorMode = () => {
    setColorMode((mode) => (mode === 'light' ? 'dark' : 'light'));
  };

  return (
    <header
      className={cn(
        'app-navbar',
        showLogo
          ? 'flex flex-col gap-3 md:grid md:min-h-[68px] md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center md:gap-3 lg:gap-6'
          : 'flex min-h-[68px] items-center gap-3',
      )}
    >
      <div className="flex w-full items-center justify-between gap-2 md:contents">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onMenuClick}
            className="shrink-0 rounded-xl p-2 text-surface-600 transition hover:bg-surface-100 lg:hidden"
          >
            <MenuIcon />
          </button>
          {showLogo && (
            <OrganizationLogo
              organizationId={platformMode ? platformBranding.organizationId : organization.id}
              name={platformMode ? platformBranding.name : organization.name}
              code={platformMode ? platformBranding.code : organization.code}
              variant="full"
              className="h-8 max-w-[160px] shrink-0 sm:h-9 sm:max-w-[200px] lg:max-w-[220px]"
            />
          )}
        </div>

        <div
          className={cn(
            showLogo ? 'hidden md:flex md:justify-center' : 'hidden max-w-md flex-1 md:block',
          )}
        >
          <SearchBox
            value={search}
            onChange={onSearchChange}
            inputId="global-nav-search"
            inputName="global-nav-search"
            autoComplete="off"
            aria-label="Global search"
            placeholder={
              platformMode
                ? 'Search organizations, subscriptions…'
                : employeeSearchPlaceholder
            }
            className={showLogo ? 'w-full max-w-2xl' : undefined}
            roundedFull={showLogo}
          />
        </div>

        <div className={cn('flex shrink-0 items-center gap-1.5 sm:gap-2', !showLogo && 'ml-auto')}>
        <NavbarProfileProgress
          pct={progressPct}
          label={progressLabel}
          onClick={() => navigate(progressPath)}
        />

        {!platformMode && (
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setMenuOpen(false);
                setThemeOpen(false);
              }}
              className={cn(
                'relative rounded-xl p-2 text-surface-600 transition hover:bg-surface-100',
                notifOpen && 'bg-surface-100',
              )}
              aria-label="Notifications"
            >
              <NotificationsNoneOutlinedIcon />
              {unread > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-500 px-1 text-[10px] font-semibold text-white">
                  {unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <NotificationDropdown
                notifications={notifications}
                onClose={() => setNotifOpen(false)}
              />
            )}
          </div>
        )}

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              setMenuOpen((o) => !o);
              setThemeOpen(false);
              setNotifOpen(false);
            }}
            className={cn(
              'flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 transition hover:bg-surface-50',
              menuOpen && 'bg-surface-50',
            )}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            {showLogo ? (
              <span className="hidden text-sm font-medium text-brand-700 sm:inline">
                {user.firstName}
              </span>
            ) : (
              <div className="hidden text-left sm:block">
                <p className="text-sm font-medium text-surface-800">{displayName}</p>
                <p className="text-[11px] text-surface-500">{scopeLine}</p>
              </div>
            )}
            <Avatar name={displayName} src={user.avatar} size="sm" />
            {!showLogo && (
              <KeyboardArrowDownIcon className="hidden text-surface-400 text-[18px]! sm:block" />
            )}
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-56 rounded-xl border border-surface-200 bg-white py-1.5 shadow-(--shadow-elevated) dark:border-surface-200 dark:bg-surface-100">
              {!platformMode && (
                <Link
                  to={profilePath}
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-surface-700 transition hover:bg-surface-50 dark:hover:bg-surface-200/60"
                >
                  <PersonOutlineIcon className="text-[18px]! text-surface-500" />
                  My profile
                </Link>
              )}

              <button
                type="button"
                onClick={toggleColorMode}
                className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-surface-700 transition hover:bg-surface-50 dark:hover:bg-surface-200/60"
              >
                {colorMode === 'dark' ? (
                  <LightModeOutlinedIcon className="text-[18px]! text-surface-500" />
                ) : (
                  <DarkModeOutlinedIcon className="text-[18px]! text-surface-500" />
                )}
                <span className="flex-1 text-left">
                  {colorMode === 'dark' ? 'Light mode' : 'Dark mode'}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-medium',
                    colorMode === 'dark'
                      ? 'bg-brand-500/20 text-brand-300'
                      : 'bg-surface-100 text-surface-600',
                  )}
                >
                  {colorMode}
                </span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setThemeOpen((o) => !o)}
                  className={cn(
                    'flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-surface-700 transition hover:bg-surface-50 dark:hover:bg-surface-200/60',
                    themeOpen && 'bg-surface-50 dark:bg-surface-200/60',
                  )}
                >
                  <PaletteOutlinedIcon className="text-[18px]! text-surface-500" />
                  <span className="flex-1 text-left">Theme color</span>
                  <ChevronRightIcon
                    className={cn(
                      'text-[18px]! text-surface-400 transition',
                      themeOpen && 'rotate-90 sm:rotate-0',
                    )}
                  />
                </button>

                {themeOpen && (
                  <div className="max-h-72 overflow-y-auto border-t border-surface-100 bg-surface-50/60 py-1 scrollbar-thin dark:border-surface-200 dark:bg-surface-100 sm:absolute sm:right-full sm:top-0 sm:mr-1 sm:max-h-[min(22rem,70vh)] sm:w-44 sm:rounded-xl sm:border sm:border-surface-200 sm:bg-white sm:py-1.5 sm:shadow-(--shadow-elevated) sm:dark:border-surface-200 sm:dark:bg-surface-100">
                    {THEME_COLORS.map((color) => {
                      const active = themeColor === color.id;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          onClick={() => selectTheme(color.id)}
                          className={cn(
                            'flex w-full items-center gap-2.5 px-3 py-2 text-sm text-surface-700 transition hover:bg-surface-50 dark:hover:bg-surface-200/60',
                            active &&
                              'bg-brand-50 text-brand-800 dark:bg-brand-500/20 dark:text-brand-200',
                          )}
                        >
                          <span className="theme-swatch" data-brand={color.id} />
                          <span className="flex-1 text-left">{color.label}</span>
                          {active && (
                            <CheckIcon className="text-[16px]! text-brand-600 dark:text-brand-300" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="my-1 border-t border-surface-100 dark:border-surface-200" />

              <Link
                to="/login"
                onClick={() => {
                  signOut();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-surface-700 transition hover:bg-surface-50 dark:hover:bg-surface-200/60"
              >
                <LogoutOutlinedIcon className="text-[18px]! text-surface-500" />
                Logout
              </Link>
            </div>
          )}
        </div>
        </div>
      </div>

      {showLogo && (
        <div className="w-full md:hidden">
          <SearchBox
            value={search}
            onChange={onSearchChange}
            inputId="global-nav-search-mobile"
            inputName="global-nav-search-mobile"
            autoComplete="off"
            aria-label="Global search"
            placeholder={
              platformMode
                ? 'Search organizations, subscriptions…'
                : employeeSearchPlaceholder
            }
            className="w-full"
            roundedFull
          />
        </div>
      )}
    </header>
  );
}

export { NotificationDropdown };
