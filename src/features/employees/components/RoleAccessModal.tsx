import { useEffect, useMemo, useState } from 'react';
import { Button, Checkbox, Modal, Select } from '@/components/ui';
import type {
  AppRole,
  EmployeeDirectoryPermissions,
  HrmsModuleId,
} from '@/shared/data';
import {
  assignableRoleOptions,
  canManageEmployeeDirectoryPermissions,
  defaultEmployeeProfileTabGrants,
  EMPTY_EMPLOYEE_DIRECTORY_PERMS,
  getAssignableEmployeeProfileTabs,
  getAssignableModulesForEmployee,
  getEffectiveEmployeeDefaultModules,
  getEmployeeDirectoryPermissions,
  getVisibleBranches,
  HRMS_MODULES,
  roleLabel,
  setEmployeeDirectoryPermissions,
  usePlatform,
  useSession,
} from '@/shared/data';
import type { Employee } from '@/shared/types';
import { fullName } from '@/shared/utils/cn';

export function RoleAccessModal({
  open,
  employee,
  onClose,
}: {
  open: boolean;
  employee: Employee | null;
  onClose: () => void;
}) {
  const { session } = useSession();
  const { assignRole, getEmployeeRole } = usePlatform();
  const [role, setRole] = useState<AppRole>('employee');
  const [branchId, setBranchId] = useState('');
  const [directoryPerms, setDirectoryPerms] = useState<EmployeeDirectoryPermissions>(
    EMPTY_EMPLOYEE_DIRECTORY_PERMS,
  );
  const [saved, setSaved] = useState(false);

  const canManageDirectoryPerms = employee
    ? canManageEmployeeDirectoryPermissions(session, employee)
    : false;

  const branchOptions = useMemo(() => {
    const visible = getVisibleBranches(session).map((b) => ({ label: b.name, value: b.id }));
    if (
      employee &&
      employee.branchId &&
      !visible.some((b) => b.value === employee.branchId)
    ) {
      return [{ label: employee.branch, value: employee.branchId }, ...visible];
    }
    return visible.length > 0
      ? visible
      : employee
        ? [{ label: employee.branch, value: employee.branchId }]
        : [];
  }, [session, employee]);

  const scopeBranch = branchId || employee?.branchId || '';
  const orgId = employee?.organizationId ?? '';

  const assignableModules = useMemo(() => {
    if (!employee) return [] as HrmsModuleId[];
    return getAssignableModulesForEmployee(employee.organizationId, scopeBranch);
  }, [employee, scopeBranch]);

  const starterDefaults = useMemo(() => {
    if (!employee) return [] as HrmsModuleId[];
    return getEffectiveEmployeeDefaultModules(employee.organizationId, scopeBranch);
  }, [employee, scopeBranch]);

  const moduleRows = useMemo(
    () => HRMS_MODULES.filter((m) => assignableModules.includes(m.id)),
    [assignableModules],
  );

  const assignableSubTabs = useMemo(() => {
    if (!employee) return [];
    return getAssignableEmployeeProfileTabs(employee.organizationId, scopeBranch);
  }, [employee, scopeBranch]);

  useEffect(() => {
    if (!open || !employee) return;
    setRole(getEmployeeRole(employee.id) ?? 'employee');
    setBranchId(employee.branchId);
    const grant = getEmployeeDirectoryPermissions(
      employee.id,
      employee.organizationId,
      employee.branchId,
    );
    const ceiling = getAssignableModulesForEmployee(
      employee.organizationId,
      employee.branchId,
    );
    const defaults = getEffectiveEmployeeDefaultModules(
      employee.organizationId,
      employee.branchId,
    );
    // null = never customized → starter defaults (Employees off)
    const modules =
      grant.modules != null
        ? grant.modules.filter((m) => ceiling.includes(m))
        : [...defaults];
    const hasEmployees = modules.includes('employees');
    const noTabsSaved =
      !grant.viewJob &&
      !grant.viewAttendance &&
      !grant.viewAllocation &&
      !grant.viewTimesheet &&
      !grant.viewFinance;
    const tabGrants = hasEmployees
      ? noTabsSaved
        ? defaultEmployeeProfileTabGrants(employee.organizationId, employee.branchId)
        : {
            viewJob: grant.viewJob,
            viewAttendance: grant.viewAttendance,
            viewAllocation: grant.viewAllocation,
            viewTimesheet: grant.viewTimesheet,
            viewFinance: grant.viewFinance,
            editFinance: grant.viewFinance,
          }
      : {
          viewJob: false,
          viewAttendance: false,
          viewAllocation: false,
          viewTimesheet: false,
          viewFinance: false,
          editFinance: false,
        };

    setDirectoryPerms({
      modules,
      viewEmployees: hasEmployees,
      ...tabGrants,
    });
    setSaved(false);
  }, [open, employee, getEmployeeRole]);

  if (!employee) return null;

  const canGrantOrgAdmin = session.isSuperAdmin || session.isOrgAdmin;
  const roleOptions = assignableRoleOptions.filter((r) => {
    if (r.value === 'org_admin') return canGrantOrgAdmin;
    if (r.value === 'super_admin') return false;
    return true;
  });

  const showModuleGrants = canManageDirectoryPerms && role === 'employee';
  const selectedModules = directoryPerms.modules ?? starterDefaults;
  const employeesGranted = selectedModules.includes('employees');

  const toggleModule = (moduleId: HrmsModuleId) => {
    setDirectoryPerms((prev) => {
      const current = prev.modules ?? [...starterDefaults];
      const wasEmployees = current.includes('employees');
      const nextModules = current.includes(moduleId)
        ? current.filter((m) => m !== moduleId)
        : [...current, moduleId];
      const hasEmployees = nextModules.includes('employees');

      if (!hasEmployees) {
        return {
          ...prev,
          modules: nextModules,
          viewEmployees: false,
          viewJob: false,
          viewAttendance: false,
          viewAllocation: false,
          viewTimesheet: false,
          viewFinance: false,
          editFinance: false,
        };
      }

      if (!wasEmployees && hasEmployees) {
        return {
          ...prev,
          modules: nextModules,
          viewEmployees: true,
          ...defaultEmployeeProfileTabGrants(orgId, scopeBranch),
        };
      }

      return {
        ...prev,
        modules: nextModules,
        viewEmployees: true,
      };
    });
  };

  const toggleSubTab = (key: (typeof assignableSubTabs)[number]['key']) => {
    setDirectoryPerms((prev) => {
      const nextValue = !prev[key];
      const next = { ...prev, [key]: nextValue };
      next.editFinance = Boolean(next.viewFinance);
      return next;
    });
  };

  const enableAll = () => {
    const hasEmployees = assignableModules.includes('employees');
    setDirectoryPerms((prev) => ({
      ...prev,
      modules: [...assignableModules],
      viewEmployees: hasEmployees,
      ...(hasEmployees ? defaultEmployeeProfileTabGrants(orgId, scopeBranch) : {}),
    }));
  };

  const resetDefaults = () => {
    setDirectoryPerms({
      ...EMPTY_EMPLOYEE_DIRECTORY_PERMS,
      modules: [...starterDefaults],
    });
  };

  const clearAll = () => {
    setDirectoryPerms({
      ...EMPTY_EMPLOYEE_DIRECTORY_PERMS,
      modules: [],
    });
  };

  const save = () => {
    const branch = branchId || employee.branchId;
    assignRole({
      employeeId: employee.id,
      role,
      organizationId: employee.organizationId,
      branchId: role === 'branch_admin' || role === 'employee' ? branch : undefined,
    });

    if (canManageDirectoryPerms) {
      if (role === 'employee') {
        const modules = (directoryPerms.modules ?? starterDefaults).filter((m) =>
          assignableModules.includes(m),
        );
        setEmployeeDirectoryPermissions(
          employee.id,
          {
            ...directoryPerms,
            modules,
            viewEmployees: modules.includes('employees'),
            editFinance: directoryPerms.viewFinance,
          },
          employee.organizationId,
          branch,
        );
      } else {
        setEmployeeDirectoryPermissions(
          employee.id,
          EMPTY_EMPLOYEE_DIRECTORY_PERMS,
          employee.organizationId,
          branch,
        );
      }
    }

    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 900);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Manage access"
      description={`Assign role and module access for ${fullName(employee.firstName, employee.lastName)}`}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>{saved ? 'Saved' : 'Save access'}</Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-surface-100 bg-surface-50 px-3 py-2.5 text-sm">
          <p className="font-semibold text-surface-800">
            {fullName(employee.firstName, employee.lastName)}
          </p>
          <p className="text-xs text-surface-500">
            {employee.employeeId} · {employee.organizationName} · {employee.branch}
          </p>
          <p className="mt-1 text-xs text-brand-700">
            Current role: {roleLabel(getEmployeeRole(employee.id) ?? 'employee')}
          </p>
        </div>

        <Select
          label="Application role"
          value={role}
          onChange={(e) => setRole(e.target.value as AppRole)}
          options={roleOptions}
        />

        {(role === 'branch_admin' || role === 'employee') && (
          <Select
            label="Branch scope"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branchOptions}
          />
        )}

        {showModuleGrants ? (
          <div className="space-y-3">
            <p className="text-xs text-surface-500">
              Starter defaults (Dashboard, Leave, Timesheets, …) are pre-checked. You can remove
              any of them. Employees directory stays off unless you enable it. Assigning modules
              does not make this person an admin.
            </p>

            {moduleRows.length === 0 ? (
              <p className="rounded-lg border border-warning-200 bg-warning-50 px-3 py-2 text-xs text-warning-800">
                No modules are enabled for this branch. Ask a Global Admin to turn modules on
                first.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={enableAll}>
                    Enable all
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={resetDefaults}>
                    Reset to defaults
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={clearAll}>
                    Clear all
                  </Button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {moduleRows.map((mod) => (
                    <div
                      key={mod.id}
                      className="rounded-xl border border-surface-100 bg-surface-50/60 px-3 py-2"
                    >
                      <Checkbox
                        label={mod.label}
                        checked={selectedModules.includes(mod.id)}
                        onCheckedChange={() => toggleModule(mod.id)}
                        align="center"
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {employeesGranted ? (
              <div className="space-y-2 rounded-xl border border-surface-100 bg-white p-3">
                <p className="text-xs font-semibold text-surface-700">
                  Employee profile sub-tabs
                </p>
                <p className="text-[11px] text-surface-500">
                  Profile is always visible. Sub-tabs follow Global Admin modules — turn off any
                  this person should not see on other employees.
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-surface-100 bg-surface-50/60 px-3 py-2 opacity-70">
                    <Checkbox label="Profile" checked disabled align="center" />
                  </div>
                  {assignableSubTabs.map((tab) => (
                    <div
                      key={tab.key}
                      className="rounded-xl border border-surface-100 bg-surface-50/60 px-3 py-2"
                    >
                      <Checkbox
                        label={tab.label}
                        checked={directoryPerms[tab.key]}
                        onCheckedChange={() => toggleSubTab(tab.key)}
                        align="center"
                      />
                      {tab.hint ? (
                        <p className="mt-1 pl-7 text-[10px] text-surface-500">{tab.hint}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-surface-500">
                Without Employees, this person only uses My profile — not the employee directory.
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-surface-500">
            Org Admin / Branch Admin / HR already have full module and employee access. Global
            Admin roles cannot be assigned from this screen.
          </p>
        )}
      </div>
    </Modal>
  );
}
