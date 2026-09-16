import { Link, useParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Button, Tabs } from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  canSeeProfileTab,
  employeeProfileTabs,
  getEmployeeById,
  useModuleAccessRevision,
  useSession,
} from '@/shared/data';
import { usePathTab } from '@/shared/hooks/useRoutedTab';
import { fullName } from '@/shared/utils/cn';
import {
  AllocationTab,
  AttendanceTab,
  EmployeeProfileHeader,
  FinanceTab,
  JobTab,
  ProfileTab,
  TimesheetTab,
} from './components';

const profileTabContent = {
  profile: ProfileTab,
  job: JobTab,
  attendance: AttendanceTab,
  allocation: AllocationTab,
  timesheet: TimesheetTab,
  finance: FinanceTab,
} as const;

export function EmployeeProfilePage() {
  const { session } = useSession();
  const moduleRevision = useModuleAccessRevision();
  const { id = '' } = useParams();
  const [employeeVersion, setEmployeeVersion] = useState(0);
  const employee = useMemo(
    () => getEmployeeById(id),
    [id, employeeVersion],
  );
  const refreshEmployee = () => setEmployeeVersion((v) => v + 1);

  const visibleTabs = useMemo(
    () =>
      employeeProfileTabs.filter((t) =>
        canSeeProfileTab(
          session,
          employee?.id ?? '',
          t.id,
          employee
            ? {
                organizationId: employee.organizationId,
                branchId: employee.branchId,
              }
            : undefined,
        ),
      ),
    [session, employee, moduleRevision],
  );
  const profileTabIds = visibleTabs.map((t) => t.id);

  const [tab, setTab] = usePathTab({
    basePath: `/employees/${id}`,
    validIds: profileTabIds,
    defaultId: 'profile',
  });

  if (!employee) {
    return (
      <PageLayout>
        <div className="rounded-2xl border border-surface-200 bg-white px-6 py-16 text-center">
          <p className="font-display text-lg font-semibold text-surface-900">
            Employee not found
          </p>
          <p className="mt-1 text-sm text-surface-500">
            This employee id is not in the mock directory.
          </p>
          <Link to="/employees" className="mt-4 inline-block">
            <Button variant="outline" leftIcon={<ArrowBackIcon className="!text-[18px]" />}>
              Back to employees
            </Button>
          </Link>
        </div>
      </PageLayout>
    );
  }

  const name = fullName(employee.firstName, employee.lastName);

  return (
    <PageLayout>
      <div className="mb-4">
        <p className="text-xs text-surface-500">
          <Link to="/employees" className="hover:text-brand-700 hover:underline">
            Employees
          </Link>
          <span className="mx-1.5">/</span>
          {name}
        </p>
      </div>

      <div className="space-y-4">
        <EmployeeProfileHeader employee={employee} />

        <Tabs
          activeId={tab}
          onChange={setTab}
          variant="pills"
          items={visibleTabs.map((t) => {
            const Content = profileTabContent[t.id as keyof typeof profileTabContent];
            return {
              id: t.id,
              label: t.label,
              content: Content ? (
                t.id === 'job' ? (
                  <JobTab employee={employee} onEmployeeChange={refreshEmployee} />
                ) : t.id === 'profile' ? (
                  <ProfileTab employee={employee} onEmployeeChange={refreshEmployee} />
                ) : (
                  <Content employee={employee} />
                )
              ) : null,
            };
          })}
        />
      </div>
    </PageLayout>
  );
}
