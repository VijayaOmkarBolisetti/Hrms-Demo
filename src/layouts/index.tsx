import { useState, type ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import {
  OrganizationLogo,
  PlatformSideNavigation,
  SideNavigation,
  TopNavigation,
} from '@/components/navigation';
import { notifications, platformBranding, useSession } from '@/shared/data';
import { cn } from '@/shared/utils/cn';

/** Company HRMS workspace — Org Admin, Branch Admin, Employee (not Global Admin). */
export function MainDashboardLayout() {
  const { session, isAuthenticated } = useSession();
  const [collapsed, setCollapsed] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (session.isSuperAdmin) {
    return <Navigate to="/platform" replace />;
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-white">
      <SideNavigation
        variant="rail"
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div
        className={cn(
          'flex min-h-screen min-w-0 flex-col transition-all duration-300',
          collapsed ? 'lg:pl-[60px]' : 'lg:pl-[220px]',
        )}
      >
        <TopNavigation
          onMenuClick={() => setMobileOpen(true)}
          search={search}
          onSearchChange={setSearch}
          notifications={notifications}
          showLogo
        />
        <main className="app-main-content flex flex-1 flex-col py-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** Global Admin workspace — tenants & subscriptions only (separate from company HRMS). */
export function PlatformDashboardLayout() {
  const { session, isAuthenticated } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');

  if (!isAuthenticated || !session.isSuperAdmin) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-surface-50">
      <PlatformSideNavigation
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div
        className={cn(
          'flex min-h-screen min-w-0 flex-col transition-all duration-300',
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-64',
        )}
      >
        <TopNavigation
          onMenuClick={() => setMobileOpen(true)}
          search={search}
          onSearchChange={setSearch}
          notifications={[]}
          platformMode
          showLogo
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function AuthLayout({ children }: { children: ReactNode }) {
  const year = new Date().getFullYear();

  return (
    <div className="relative flex min-h-screen">
      <div className="relative hidden w-[44%] overflow-hidden bg-brand-800 lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(ellipse at 20% 20%, rgba(34,211,238,0.35), transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(8,145,178,0.5), transparent 45%)',
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <OrganizationLogo
              organizationId={platformBranding.organizationId}
              name={platformBranding.name}
              code={platformBranding.code}
              className="h-10 max-w-[220px]"
            />
          </div>
        </div>
        <div className="relative space-y-4 text-white">
          <h1 className="font-display text-3xl font-semibold leading-tight text-balance">
            People operations, beautifully organized.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-brand-100">
            Attendance, leave, timesheets, and organization — crafted for modern enterprise teams.
          </p>
        </div>
        <p className="relative text-xs text-brand-200">
          © {year} {platformBranding.legalName}
        </p>
      </div>
      <div className="flex flex-1 items-center justify-center bg-surface-50 p-6">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}

export function PageLayout({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn('mx-auto w-full max-w-[1400px] min-w-0', className)}>{children}</div>;
}

export function TwoColumnLayout({
  left,
  right,
  leftWidth = 'lg:w-[340px]',
}: {
  left: ReactNode;
  right: ReactNode;
  leftWidth?: string;
}) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <aside className={cn('w-full shrink-0 space-y-4', leftWidth)}>{left}</aside>
      <div className="min-w-0 flex-1">{right}</div>
    </div>
  );
}

export function ThreeColumnLayout({
  left,
  center,
  right,
}: {
  left: ReactNode;
  center: ReactNode;
  right: ReactNode;
}) {
  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <div className="space-y-4 xl:col-span-3">{left}</div>
      <div className="space-y-4 xl:col-span-6">{center}</div>
      <div className="space-y-4 xl:col-span-3">{right}</div>
    </div>
  );
}

export function DrawerLayout({
  children,
  drawer,
}: {
  children: ReactNode;
  drawer?: ReactNode;
}) {
  return (
    <>
      {children}
      {drawer}
    </>
  );
}
