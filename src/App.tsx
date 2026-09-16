import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import type { ReactNode } from 'react';
import { MainDashboardLayout, PlatformDashboardLayout } from '@/layouts';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { EmployeesPage } from '@/features/employees/EmployeesPage';
import { EmployeeProfilePage } from '@/features/employees/EmployeeProfilePage';
import { CompleteProfilePage } from '@/features/employees/CompleteProfilePage';
import { AddEmployeePage } from '@/features/onboarding/AddEmployeePage';
import { AttendancePage } from '@/features/attendance/AttendancePage';
import { LeavePage } from '@/features/leave/LeavePage';
import { OrganizationPage } from '@/features/organization/OrganizationPage';
import { AssetsPage } from '@/features/assets/AssetsPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { FinancePage } from '@/features/finance/FinancePage';
import { PayslipsPage } from '@/features/finance/PayslipsPage';
import { PlatformConsolePage } from '@/features/platform/PlatformConsolePage';
import { LoginPage } from '@/features/auth/LoginPage';
import { DiscussionsPage } from '@/features/discussions/DiscussionsPage';
import { MyTeamPage } from '@/features/my-team/MyTeamPage';
import { TimeAttendPage } from '@/features/time-attend/TimeAttendPage';
import { TimesheetsPage } from '@/features/timesheets/TimesheetsPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage';
import { ClientDetailPage } from '@/features/projects/ClientDetailPage';
import {
  canViewEmployeeDirectory,
  hasModuleAccess,
  PlatformProvider,
  SessionProvider,
  useModuleAccessRevision,
  useSession,
  type HrmsModuleId,
} from '@/shared/data';

function AdminRoute({ children }: { children: ReactNode }) {
  const { session, isAuthenticated } = useSession();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (session.isSuperAdmin) return <Navigate to="/platform" replace />;
  // Employees may pass when an outer ModuleRoute already confirmed their grant
  return children;
}

/** Org Admin + Branch Admin only (excludes Employee and HR) — unless module grant applies via ModuleRoute. */
function OrgBranchAdminRoute({ children }: { children: ReactNode }) {
  const { session, isAuthenticated } = useSession();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (session.isSuperAdmin) return <Navigate to="/platform" replace />;
  if (session.isOrgAdmin || session.isBranchAdmin || session.isEmployee || session.role === 'hr') {
    return children;
  }
  return <Navigate to="/" replace />;
}

/** Hide routes when Global Admin has not granted the module for this org/branch. */
function ModuleRoute({
  module,
  children,
}: {
  module: HrmsModuleId;
  children: ReactNode;
}) {
  const { session, isAuthenticated } = useSession();
  useModuleAccessRevision();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (session.isSuperAdmin) return <Navigate to="/platform" replace />;
  if (!hasModuleAccess(session, module)) return <Navigate to="/" replace />;
  return children;
}

function SettingsRoute({ children }: { children: ReactNode }) {
  const { session, isAuthenticated } = useSession();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (session.isSuperAdmin) return <Navigate to="/platform" replace />;
  return children;
}

/** Finance: available for company users (not Global Admin). */
function FinanceRoute({ children }: { children: ReactNode }) {
  const { session, isAuthenticated } = useSession();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (session.isSuperAdmin) return <Navigate to="/platform" replace />;
  return children;
}

/** Payroll module page — employees only when payroll is granted (else Finance → Pay Slips). */
function PayslipsRoute({ children }: { children: ReactNode }) {
  const { session, isAuthenticated } = useSession();
  useModuleAccessRevision();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (session.isSuperAdmin) return <Navigate to="/platform" replace />;
  if (session.isEmployee && !hasModuleAccess(session, 'payroll')) {
    return <Navigate to="/finance/payslips" replace />;
  }
  return children;
}

function AssetsIndexRedirect() {
  const { session, isAuthenticated } = useSession();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (session.isEmployee) return <Navigate to="/assets/assigned" replace />;
  return <Navigate to="/assets/summary" replace />;
}

function MeProfileRedirect() {
  const { session, isAuthenticated } = useSession();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={`/employees/${session.user.id}/profile`} replace />;
}

function EmployeeProfileIndexRedirect() {
  const { id } = useParams();
  return <Navigate to={`/employees/${id}/profile`} replace />;
}

function EmployeeProfileGuard() {
  const { session, isAuthenticated } = useSession();
  useModuleAccessRevision();
  const { id, tab } = useParams();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (session.isSuperAdmin) return <Navigate to="/platform" replace />;
  if (
    session.isEmployee &&
    id !== session.user.id &&
    !canViewEmployeeDirectory(session)
  ) {
    return <Navigate to={`/employees/${session.user.id}/${tab || 'profile'}`} replace />;
  }
  return <EmployeeProfilePage />;
}

/** Employees list — admins/HR, or employees with View Employees grant. */
function EmployeeDirectoryRoute({ children }: { children: ReactNode }) {
  const { session, isAuthenticated } = useSession();
  useModuleAccessRevision();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (session.isSuperAdmin) return <Navigate to="/platform" replace />;
  if (session.isEmployee && !canViewEmployeeDirectory(session)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function PlatformTabPage() {
  const location = useLocation();
  const tab =
    location.pathname.includes('/subscriptions')
      ? 'subscriptions'
      : location.pathname.includes('/organizations')
        ? 'organizations'
        : 'overview';
  return <PlatformConsolePage initialTab={tab} />;
}

export default function App() {
  return (
    <SessionProvider>
      <PlatformProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            {/* Global Admin — separate platform console */}
            <Route path="/platform" element={<PlatformDashboardLayout />}>
              <Route index element={<PlatformTabPage />} />
              <Route path="organizations" element={<PlatformTabPage />} />
              <Route path="subscriptions" element={<PlatformTabPage />} />
              <Route path="profile-completion" element={<CompleteProfilePage />} />
            </Route>

            {/* Company HRMS — org / branch / employee */}
            <Route element={<MainDashboardLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="me" element={<MeProfileRedirect />} />
              <Route path="complete-profile" element={<CompleteProfilePage />} />
              <Route
                path="employees"
                element={
                  <ModuleRoute module="employees">
                    <EmployeeDirectoryRoute>
                      <EmployeesPage />
                    </EmployeeDirectoryRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="employees/new"
                element={
                  <ModuleRoute module="employees">
                    <AdminRoute>
                      <AddEmployeePage />
                    </AdminRoute>
                  </ModuleRoute>
                }
              />
              <Route path="employees/:id" element={<EmployeeProfileIndexRedirect />} />
              <Route path="employees/:id/:tab" element={<EmployeeProfileGuard />} />

              <Route
                path="timesheets"
                element={
                  <ModuleRoute module="timesheets">
                    <Navigate to="/timesheets/mine" replace />
                  </ModuleRoute>
                }
              />
              <Route
                path="timesheets/:tab"
                element={
                  <ModuleRoute module="timesheets">
                    <TimesheetsPage />
                  </ModuleRoute>
                }
              />

              <Route path="attendance" element={<Navigate to="/attendance/log" replace />} />
              <Route
                path="attendance/:tab"
                element={
                  <ModuleRoute module="attendance">
                    <AttendancePage />
                  </ModuleRoute>
                }
              />

              <Route path="leave" element={<Navigate to="/leave/dashboard" replace />} />
              <Route
                path="leave/:tab"
                element={
                  <ModuleRoute module="leave">
                    <LeavePage />
                  </ModuleRoute>
                }
              />

              <Route path="my-team" element={<Navigate to="/my-team/summary" replace />} />
              <Route
                path="my-team/:tab"
                element={
                  <ModuleRoute module="myteam">
                    <MyTeamPage />
                  </ModuleRoute>
                }
              />

              <Route
                path="time-attend"
                element={
                  <ModuleRoute module="timeattend">
                    <OrgBranchAdminRoute>
                      <Navigate to="/time-attend/dashboard" replace />
                    </OrgBranchAdminRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="time-attend/:tab"
                element={
                  <ModuleRoute module="timeattend">
                    <OrgBranchAdminRoute>
                      <TimeAttendPage />
                    </OrgBranchAdminRoute>
                  </ModuleRoute>
                }
              />

              <Route
                path="finance"
                element={
                  <ModuleRoute module="finance">
                    <FinanceRoute>
                      <Navigate to="/finance/summary" replace />
                    </FinanceRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="finance/:tab"
                element={
                  <ModuleRoute module="finance">
                    <FinanceRoute>
                      <FinancePage />
                    </FinanceRoute>
                  </ModuleRoute>
                }
              />

              <Route
                path="discussions"
                element={
                  <ModuleRoute module="discussions">
                    <DiscussionsPage />
                  </ModuleRoute>
                }
              />

              <Route
                path="payslips"
                element={
                  <ModuleRoute module="payroll">
                    <PayslipsRoute>
                      <Navigate to="/payslips/payroll-analytics" replace />
                    </PayslipsRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="payslips/:tab"
                element={
                  <ModuleRoute module="payroll">
                    <PayslipsRoute>
                      <PayslipsPage />
                    </PayslipsRoute>
                  </ModuleRoute>
                }
              />

              <Route
                path="organization"
                element={
                  <ModuleRoute module="organization">
                    <AdminRoute>
                      <Navigate to="/organization/dashboard" replace />
                    </AdminRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="organization/:tab"
                element={
                  <ModuleRoute module="organization">
                    <AdminRoute>
                      <OrganizationPage />
                    </AdminRoute>
                  </ModuleRoute>
                }
              />

              <Route
                path="projects"
                element={
                  <ModuleRoute module="projects">
                    <OrgBranchAdminRoute>
                      <Navigate to="/projects/list/projects" replace />
                    </OrgBranchAdminRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="projects/list/:tab"
                element={
                  <ModuleRoute module="projects">
                    <OrgBranchAdminRoute>
                      <ProjectsPage />
                    </OrgBranchAdminRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="projects/clients/:clientId"
                element={
                  <ModuleRoute module="projects">
                    <OrgBranchAdminRoute>
                      <Navigate to="projects" replace />
                    </OrgBranchAdminRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="projects/clients/:clientId/:tab"
                element={
                  <ModuleRoute module="projects">
                    <OrgBranchAdminRoute>
                      <ClientDetailPage />
                    </OrgBranchAdminRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="projects/:projectId"
                element={
                  <ModuleRoute module="projects">
                    <OrgBranchAdminRoute>
                      <Navigate to="kanban" replace />
                    </OrgBranchAdminRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="projects/:projectId/:tab"
                element={
                  <ModuleRoute module="projects">
                    <OrgBranchAdminRoute>
                      <ProjectDetailPage />
                    </OrgBranchAdminRoute>
                  </ModuleRoute>
                }
              />

              <Route
                path="assets"
                element={
                  <ModuleRoute module="assets">
                    <AssetsIndexRedirect />
                  </ModuleRoute>
                }
              />
              <Route
                path="assets/:tab"
                element={
                  <ModuleRoute module="assets">
                    <AssetsPage />
                  </ModuleRoute>
                }
              />

              <Route
                path="reports"
                element={
                  <ModuleRoute module="reports">
                    <AdminRoute>
                      <ReportsPage />
                    </AdminRoute>
                  </ModuleRoute>
                }
              />

              <Route
                path="settings"
                element={
                  <ModuleRoute module="settings">
                    <SettingsRoute>
                      <Navigate to="/settings/general" replace />
                    </SettingsRoute>
                  </ModuleRoute>
                }
              />
              <Route
                path="settings/:tab"
                element={
                  <ModuleRoute module="settings">
                    <SettingsRoute>
                      <SettingsPage />
                    </SettingsRoute>
                  </ModuleRoute>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </PlatformProvider>
    </SessionProvider>
  );
}
