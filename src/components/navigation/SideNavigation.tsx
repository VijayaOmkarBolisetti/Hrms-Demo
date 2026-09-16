import { NavLink } from 'react-router-dom';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import FingerprintOutlinedIcon from '@mui/icons-material/FingerprintOutlined';
import BeachAccessOutlinedIcon from '@mui/icons-material/BeachAccessOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import DevicesOutlinedIcon from '@mui/icons-material/DevicesOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import { Link } from 'react-router-dom';
import { cn } from '@/shared/utils/cn';
import {
  canViewEmployeeDirectory,
  hasModuleAccess,
  platformBranding,
  roleLabel,
  useModuleAccessRevision,
  useSession,
  type HrmsModuleId,
} from '@/shared/data';
import type { AppSession } from '@/shared/data';
import { OrganizationLogo } from './OrganizationLogo';

type NavItem = {
  to: string;
  label: string;
  icon: typeof DashboardOutlinedIcon;
  end?: boolean;
  roles?: Array<AppSession['role']>;
  /** When set, Global Admin must grant this module for the org/branch. */
  module?: HrmsModuleId;
};

/** Company HRMS nav — never shown to Global Admin. */
const orgNavItems: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: DashboardOutlinedIcon, end: true, module: 'dashboard' },
  {
    to: '/employees',
    label: 'Employees',
    icon: PeopleOutlineIcon,
    roles: ['org_admin', 'branch_admin', 'hr', 'employee'],
    module: 'employees',
  },
  {
    to: '/my-team',
    label: 'My Team',
    icon: GroupsOutlinedIcon,
    roles: ['org_admin', 'branch_admin', 'hr', 'employee'],
    module: 'myteam',
  },
  {
    to: '/time-attend',
    label: 'Time Attend',
    icon: AccessTimeOutlinedIcon,
    roles: ['org_admin', 'branch_admin'],
    module: 'timeattend',
  },
  {
    to: '/attendance',
    label: 'Attendance',
    icon: FingerprintOutlinedIcon,
    roles: ['org_admin', 'branch_admin', 'hr', 'employee'],
    module: 'attendance',
  },
  {
    to: '/leave',
    label: 'Leave',
    icon: BeachAccessOutlinedIcon,
    roles: ['org_admin', 'branch_admin', 'hr', 'employee'],
    module: 'leave',
  },
  {
    to: '/timesheets',
    label: 'Timesheets',
    icon: EventNoteOutlinedIcon,
    roles: ['org_admin', 'branch_admin', 'hr', 'employee'],
    module: 'timesheets',
  },
  {
    to: '/finance',
    label: 'Finance',
    icon: CreditCardOutlinedIcon,
    roles: ['org_admin', 'branch_admin', 'hr', 'employee'],
    module: 'finance',
  },
  {
    to: '/discussions',
    label: 'Discussions',
    icon: ForumOutlinedIcon,
    roles: ['org_admin', 'branch_admin', 'hr', 'employee'],
    module: 'discussions',
  },
  {
    to: '/payslips',
    label: 'Payroll',
    icon: ReceiptLongOutlinedIcon,
    roles: ['org_admin', 'branch_admin', 'hr'],
    module: 'payroll',
  },
  {
    to: '/organization',
    label: 'Organization',
    icon: ApartmentOutlinedIcon,
    roles: ['org_admin', 'branch_admin'],
    module: 'organization',
  },
  {
    to: '/projects',
    label: 'Projects',
    icon: FolderOutlinedIcon,
    roles: ['org_admin', 'branch_admin'],
    module: 'projects',
  },
  { to: '/assets', label: 'My Assets', icon: DevicesOutlinedIcon, roles: ['employee'], module: 'assets' },
  {
    to: '/assets',
    label: 'Assets',
    icon: DevicesOutlinedIcon,
    roles: ['org_admin', 'branch_admin', 'hr'],
    module: 'assets',
  },
  {
    to: '/reports',
    label: 'Reports',
    icon: AssessmentOutlinedIcon,
    roles: ['org_admin', 'branch_admin', 'hr'],
    module: 'reports',
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: SettingsOutlinedIcon,
    roles: ['org_admin', 'branch_admin', 'hr'],
    module: 'settings',
  },
];

const platformNavItems: NavItem[] = [
  { to: '/platform', label: 'Overview', icon: HubOutlinedIcon, end: true },
  { to: '/platform/organizations', label: 'Organizations', icon: BusinessOutlinedIcon },
  { to: '/platform/subscriptions', label: 'Subscriptions', icon: CreditCardOutlinedIcon },
];

function visibleOrgNav(session: AppSession) {
  return orgNavItems.filter((item) => {
    if (session.isSuperAdmin) return false;
    if (item.module && !hasModuleAccess(session, item.module)) return false;
    if (item.to === '/employees' && session.isEmployee && !canViewEmployeeDirectory(session)) {
      return false;
    }
    // One assets entry: employees → My Assets; managers → Assets
    if (item.to === '/assets') {
      if (session.isEmployee) return item.label === 'My Assets';
      return item.label === 'Assets';
    }
    if (!item.roles) return true;
    if (item.roles.includes(session.role)) return true;
    // Employee with an explicit module grant can open otherwise admin-only nav items
    if (session.isEmployee && item.module) return true;
    return false;
  });
}

function NavShell({
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
  organizationId,
  brandTitle,
  brandSubtitle,
  brandLetter,
  brandCode,
  items,
  variant = 'standard',
}: {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  organizationId: string;
  brandTitle: string;
  brandSubtitle: string;
  brandLetter: string;
  brandCode: string;
  items: NavItem[];
  variant?: 'standard' | 'rail';
}) {
  const { signOut } = useSession();
  const isRail = variant === 'rail';

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-surface-900/40 lg:hidden"
          onClick={onMobileClose}
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-surface-200 bg-white transition-all duration-300',
          isRail
            ? collapsed
              ? 'w-[60px]'
              : 'w-[220px]'
            : collapsed
              ? 'w-[72px]'
              : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        {!isRail && (
          <div
            className={cn(
              'flex h-16 items-center border-b border-surface-100 px-4',
              collapsed ? 'justify-center' : 'gap-3',
            )}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 font-display text-sm font-bold text-white shadow-sm">
              {brandLetter}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-surface-900">
                  {brandTitle}
                </p>
                <p className="truncate text-[11px] text-surface-500">{brandSubtitle}</p>
              </div>
            )}
          </div>
        )}

        {isRail && (
          <div
            className={cn(
              'flex border-b border-surface-100 px-2 py-3',
              collapsed ? 'justify-center' : 'items-center gap-2',
            )}
          >
            {!collapsed && (
              <OrganizationLogo
                organizationId={organizationId}
                name={brandTitle}
                code={brandCode}
                variant="mark"
                className="shrink-0"
              />
            )}
            <button
              type="button"
              onClick={onToggle}
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-surface-500 transition hover:bg-surface-50 hover:text-brand-700',
                !collapsed && 'ml-auto',
              )}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand menu' : 'Collapse menu'}
            >
              {collapsed ? (
                <ChevronRightIcon className="!text-[20px]" />
              ) : (
                <ChevronLeftIcon className="!text-[20px]" />
              )}
            </button>
          </div>
        )}

        <nav
          className={cn(
            'flex-1 overflow-y-auto scrollbar-none',
            isRail ? 'space-y-1 p-2 pt-3' : 'space-y-1.5 p-2.5',
          )}
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={`${item.to}-${item.label}`}
                to={item.to}
                end={item.end}
                onClick={onMobileClose}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center text-sm font-medium transition-all duration-200',
                    isRail
                      ? collapsed
                        ? 'mx-auto h-10 w-10 justify-center rounded-xl'
                        : 'gap-3 rounded-xl px-3 py-2.5'
                      : collapsed
                        ? 'mx-auto h-11 w-11 justify-center rounded-2xl px-0'
                        : 'gap-3 rounded-xl px-3 py-2.5',
                    isActive
                      ? isRail
                        ? 'bg-brand-100 text-brand-700'
                        : 'bg-brand-50 text-brand-800 shadow-sm ring-1 ring-brand-100'
                      : 'text-surface-500 hover:bg-surface-50 hover:text-surface-800',
                  )
                }
                title={item.label}
              >
                <Icon className="!text-[22px] shrink-0" />
                {((isRail && !collapsed) || (!isRail && !collapsed)) && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className={cn('border-t border-surface-100 p-2', isRail ? 'pb-3' : 'p-3')}>
          {isRail ? (
            <Link
              to="/login"
              onClick={() => signOut()}
              className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl text-danger-500 transition hover:bg-danger-50 hover:text-danger-600"
              title="Logout"
            >
              <LogoutOutlinedIcon className="!text-[22px]" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={onToggle}
              className="hidden w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm text-surface-500 transition hover:bg-surface-50 hover:text-surface-800 lg:flex"
            >
              {collapsed ? (
                <ChevronRightIcon className="!text-[20px]" />
              ) : (
                <>
                  <ChevronLeftIcon className="!text-[20px]" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

export function SideNavigation({
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
  variant = 'standard',
}: {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  variant?: 'standard' | 'rail';
}) {
  const { session } = useSession();
  useModuleAccessRevision();
  const items = visibleOrgNav(session);
  const scopeHint =
    (session.isEmployee
      ? session.branchName || 'Employee'
      : session.isBranchAdmin
        ? session.branchName
        : roleLabel(session.role)) ?? '';

  return (
    <NavShell
      variant={variant}
      collapsed={collapsed}
      onToggle={onToggle}
      mobileOpen={mobileOpen}
      onMobileClose={onMobileClose}
      organizationId={session.organization.id}
      brandTitle={session.organization.name}
      brandSubtitle={scopeHint}
      brandLetter={session.organization.code.slice(0, 1)}
      brandCode={session.organization.code}
      items={items}
    />
  );
}

/** Global Admin sidebar — platform operations only. */
export function PlatformSideNavigation({
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
}: {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}) {
  return (
    <NavShell
      collapsed={collapsed}
      onToggle={onToggle}
      mobileOpen={mobileOpen}
      onMobileClose={onMobileClose}
      organizationId={platformBranding.organizationId}
      brandTitle={platformBranding.name}
      brandSubtitle={platformBranding.globalAdminSubtitle}
      brandLetter={platformBranding.brandLetter}
      brandCode={platformBranding.code}
      items={platformNavItems}
    />
  );
}
