import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTable,
  Input,
  Modal,
  Select,
  StatCard,
  StatusChip,
  Tabs,
} from '@/components/ui';
import {
  countries,
  createOrgDepartment,
  DEPARTMENTS_CHANGED_EVENT,
  getOrgDepartments,
  getEmployeesByBranch,
  getVisibleBranches,
  getVisibleEmployees,
  getVisibleProjects,
  getVisibleShifts,
  hasModuleAccess,
  roleLabel,
  saveCreatedBranch,
  toEmployeeSelectOptions,
  useModuleAccessRevision,
  useSession,
} from '@/shared/data';
import type { Branch, Department, Project, Shift, TableColumn } from '@/shared/types';
import { fullName } from '@/shared/utils/cn';

/**
 * Company setup — org details, branches, shifts, departments, employees.
 * Nested under Organizations → Company Setup.
 */
export function OrgCompanySetup() {
  const { session } = useSession();
  useModuleAccessRevision();
  const myOrg = session.organization;
  const user = session.user;
  const orgId = myOrg.id;
  const projectsEnabled = hasModuleAccess(session, 'projects');

  const [branchList, setBranchList] = useState(() => getVisibleBranches(session));
  const [projectList, setProjectList] = useState(() => getVisibleProjects(session));
  const [shiftList, setShiftList] = useState(() => getVisibleShifts(session));
  const [departmentList, setDepartmentList] = useState(() => getOrgDepartments(orgId));
  const [tab, setTab] = useState('details');

  useEffect(() => {
    setBranchList(getVisibleBranches(session));
    setProjectList(getVisibleProjects(session));
    setShiftList(getVisibleShifts(session));
    setDepartmentList(getOrgDepartments(orgId));
  }, [session, orgId]);

  useEffect(() => {
    const sync = () => setDepartmentList(getOrgDepartments(orgId));
    window.addEventListener(DEPARTMENTS_CHANGED_EVENT, sync);
    return () => window.removeEventListener(DEPARTMENTS_CHANGED_EVENT, sync);
  }, [orgId]);

  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [deptModalOpen, setDeptModalOpen] = useState(false);

  const [newBranch, setNewBranch] = useState({
    name: '',
    code: '',
    city: '',
    state: '',
    country: myOrg.country,
    address: '',
    phone: '',
  });
  const [newShift, setNewShift] = useState({
    branchId: '',
    name: '',
    startTime: '09:00',
    endTime: '18:00',
    gracePeriod: '00:15',
  });
  const [newDept, setNewDept] = useState({
    name: '',
    description: '',
    headId: '',
  });

  const orgEmployees = useMemo(() => getVisibleEmployees(session), [session]);
  const headOptions = useMemo(
    () => [
      { label: 'Select department head…', value: '' },
      ...toEmployeeSelectOptions(orgEmployees),
    ],
    [orgEmployees],
  );
  const canManageBranches = session.isOrgAdmin;
  const canManageDepartments = session.isOrgAdmin || session.isBranchAdmin;

  const branchColumns: TableColumn<Branch>[] = [
    {
      key: 'name',
      header: 'Branch',
      render: (r) => (
        <div>
          <p className="font-medium text-surface-800">{r.name}</p>
          <p className="text-xs text-surface-500">{r.code}</p>
        </div>
      ),
    },
    { key: 'city', header: 'City', render: (r) => `${r.city}, ${r.state}` },
    {
      key: 'shifts',
      header: 'Shifts',
      render: (r) => shiftList.filter((s) => s.branchId === r.id).length,
    },
    {
      key: 'employees',
      header: 'Employees',
      render: (r) => getEmployeesByBranch(r.id).length || r.employees,
    },
    { key: 'phone', header: 'Phone', render: (r) => r.phone },
    { key: 'status', header: 'Status', render: (r) => <StatusChip status={r.status} /> },
  ];

  const projectColumns: TableColumn<Project>[] = [
    {
      key: 'name',
      header: 'Project',
      render: (r) => (
        <div>
          <p className="font-medium text-surface-800">{r.name}</p>
          <p className="text-xs text-surface-500">{r.code}</p>
        </div>
      ),
    },
    {
      key: 'branch',
      header: 'Branch',
      render: (r) => branchList.find((b) => b.id === r.branchId)?.name || 'Org-wide',
    },
    { key: 'manager', header: 'Manager', render: (r) => r.manager },
    { key: 'employees', header: 'People', render: (r) => r.employees },
    { key: 'status', header: 'Status', render: (r) => <StatusChip status={r.status} /> },
  ];

  const shiftColumns: TableColumn<Shift>[] = [
    { key: 'name', header: 'Shift', render: (r) => r.name },
    {
      key: 'branch',
      header: 'Branch',
      render: (r) => branchList.find((b) => b.id === r.branchId)?.name || '—',
    },
    { key: 'timing', header: 'Timing', render: (r) => `${r.startTime} – ${r.endTime}` },
    { key: 'grace', header: 'Grace', render: (r) => r.gracePeriod },
    { key: 'days', header: 'Work days', render: (r) => r.workDays.length },
  ];

  const createBranch = () => {
    if (!newBranch.name.trim() || !newBranch.code.trim()) return;
    const branch: Branch = {
      id: `branch-${myOrg.code.toLowerCase()}-${newBranch.code.toLowerCase()}-${Date.now()}`,
      organizationId: orgId,
      name: newBranch.name.trim(),
      code: newBranch.code.trim().toUpperCase(),
      city: newBranch.city.trim() || '—',
      state: newBranch.state.trim() || '—',
      country: newBranch.country,
      address: newBranch.address.trim() || 'Address pending',
      employees: 0,
      phone: newBranch.phone.trim() || '—',
      status: 'Active',
    };
    saveCreatedBranch(branch);
    setBranchList(getVisibleBranches(session));
    setBranchModalOpen(false);
    setNewBranch({
      name: '',
      code: '',
      city: '',
      state: '',
      country: myOrg.country,
      address: '',
      phone: '',
    });
    setTab('branches');
  };

  const createShift = () => {
    if (!newShift.branchId || !newShift.name.trim()) return;
    const shift: Shift = {
      id: `shift-${Date.now()}`,
      organizationId: orgId,
      branchId: newShift.branchId,
      name: newShift.name.trim(),
      startTime: newShift.startTime,
      endTime: newShift.endTime,
      gracePeriod: newShift.gracePeriod,
      workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    };
    setShiftList((prev) => [...prev, shift]);
    setShiftModalOpen(false);
    setNewShift({
      branchId: '',
      name: '',
      startTime: '09:00',
      endTime: '18:00',
      gracePeriod: '00:15',
    });
  };

  const createDepartment = () => {
    if (!newDept.name.trim()) return;
    const headEmp = orgEmployees.find((e) => e.id === newDept.headId);
    createOrgDepartment(orgId, {
      name: newDept.name,
      description: newDept.description,
      head: headEmp
        ? fullName(headEmp.firstName, headEmp.lastName)
        : `${user.firstName} ${user.lastName}`,
    });
    setDepartmentList(getOrgDepartments(orgId));
    setDeptModalOpen(false);
    setNewDept({ name: '', description: '', headId: '' });
    setTab('departments');
  };

  const peopleInDept = (dept: Department) =>
    orgEmployees.filter((e) => e.department === dept.name).length || dept.employees;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-surface-900">
            Company Setup
          </h3>
          <p className="text-sm text-surface-500">
            {session.isBranchAdmin
              ? `${session.branchName} · branch-scoped view`
              : `${myOrg.legalName} · branches, departments, and shifts`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManageDepartments && (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<AddIcon className="!text-[16px]" />}
              onClick={() => setDeptModalOpen(true)}
            >
              Add department
            </Button>
          )}
          {canManageBranches && (
            <Button
              size="sm"
              leftIcon={<AddIcon className="!text-[16px]" />}
              onClick={() => {
                setNewBranch((b) => ({ ...b, country: myOrg.country }));
                setBranchModalOpen(true);
              }}
            >
              Add branch
            </Button>
          )}
        </div>
      </div>

      <Card className="mb-6 border-brand-100 bg-brand-50/40">
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-700 font-display text-sm font-bold text-white">
              {myOrg.code.slice(0, 2)}
            </div>
            <div>
              <p className="font-display text-base font-semibold text-surface-900">
                {myOrg.name} workspace
              </p>
              <p className="mt-0.5 text-sm text-surface-600">
                Signed in as {user.firstName} {user.lastName} · {roleLabel(session.role)}
                {session.isBranchAdmin
                  ? ` for ${session.branchName} only.`
                  : ` — all ${myOrg.name} branches visible.`}
              </p>
            </div>
          </div>
          <Badge variant="brand">{roleLabel(session.role)}</Badge>
        </CardContent>
      </Card>

      <div
        className={`mb-6 grid gap-4 sm:grid-cols-2 ${projectsEnabled ? 'xl:grid-cols-5' : 'xl:grid-cols-4'}`}
      >
        <StatCard
          label="Branches"
          value={branchList.length}
          icon={<ApartmentOutlinedIcon />}
          change={session.isBranchAdmin ? 'Your branch' : `Within ${myOrg.code}`}
          changeType="neutral"
        />
        <StatCard label="Departments" value={departmentList.length} />
        {projectsEnabled ? <StatCard label="Projects" value={projectList.length} /> : null}
        <StatCard label="Branch shifts" value={shiftList.length} />
        <StatCard
          label="Employees"
          value={orgEmployees.length}
          change={session.isBranchAdmin ? session.branchName : 'This organization'}
          changeType="neutral"
        />
      </div>

      <Tabs
        activeId={tab === 'projects' && !projectsEnabled ? 'details' : tab}
        onChange={setTab}
        items={[
          {
            id: 'details',
            label: 'Org details',
            content: (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <div>
                      <CardTitle>{myOrg.name}</CardTitle>
                      <p className="mt-0.5 text-sm text-surface-500">{myOrg.legalName}</p>
                    </div>
                    <StatusChip status={myOrg.status} />
                  </CardHeader>
                  <CardContent>
                    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {[
                        ['Code', myOrg.code],
                        ['Country', myOrg.country],
                        ['Industry', myOrg.industry],
                        ['Founded', String(myOrg.founded)],
                        ['Headquarters', myOrg.headquarters],
                        ['Website', myOrg.website || '—'],
                        ['Work week', myOrg.workWeek],
                        ['Payroll', myOrg.payrollCycle],
                        ['Timezone', myOrg.timezone],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-xl bg-surface-50 px-4 py-3">
                          <dt className="text-xs text-surface-500">{label}</dt>
                          <dd className="mt-1 text-sm font-medium text-surface-800">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </CardContent>
                </Card>
              </div>
            ),
          },
          {
            id: 'branches',
            label: 'Branches',
            content: (
              <div className="space-y-4">
                {canManageBranches && (
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      leftIcon={<AddIcon className="!text-[16px]" />}
                      onClick={() => setBranchModalOpen(true)}
                    >
                      Add branch
                    </Button>
                  </div>
                )}
                <DataTable columns={branchColumns} data={branchList} />
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {branchList.map((branch) => {
                    const branchShiftsFor = shiftList.filter((s) => s.branchId === branch.id);
                    const people = getEmployeesByBranch(branch.id);
                    return (
                      <Card key={branch.id}>
                        <CardHeader>
                          <div>
                            <CardTitle>{branch.name}</CardTitle>
                            <p className="mt-0.5 text-sm text-surface-500">
                              {branch.city}, {branch.country}
                            </p>
                          </div>
                          <Badge variant="brand">{branch.code}</Badge>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <p className="text-xs text-surface-500">{branch.address}</p>
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="neutral">
                              {people.length || branch.employees} people
                            </Badge>
                            <Badge variant="info">{branchShiftsFor.length} shifts</Badge>
                          </div>
                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-surface-500">
                              Branch shifts
                            </p>
                            {branchShiftsFor.length === 0 && (
                              <p className="text-xs text-surface-400">No shifts yet</p>
                            )}
                            {branchShiftsFor.map((s) => (
                              <div
                                key={s.id}
                                className="rounded-lg bg-surface-50 px-3 py-2 text-xs text-surface-700"
                              >
                                <span className="font-medium">{s.name}</span>
                                <span className="text-surface-400">
                                  {' '}
                                  · {s.startTime}–{s.endTime}
                                </span>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ),
          },
          ...(projectsEnabled
            ? [
                {
                  id: 'projects',
                  label: 'Projects',
                  content: <DataTable columns={projectColumns} data={projectList} />,
                },
              ]
            : []),
          {
            id: 'shifts',
            label: 'Shifts',
            content: (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    leftIcon={<AddIcon className="!text-[16px]" />}
                    onClick={() => setShiftModalOpen(true)}
                    disabled={branchList.length === 0}
                  >
                    Add branch shift
                  </Button>
                </div>
                <DataTable columns={shiftColumns} data={shiftList} />
              </div>
            ),
          },
          {
            id: 'departments',
            label: 'Departments',
            content: (
              <div className="space-y-4">
                {canManageDepartments && (
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      leftIcon={<AddIcon className="!text-[16px]" />}
                      onClick={() => setDeptModalOpen(true)}
                    >
                      Add department
                    </Button>
                  </div>
                )}
                {departmentList.length === 0 ? (
                  <p className="py-10 text-center text-sm text-surface-500">
                    No departments yet. Add one to organize employees by department.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {departmentList.map((d) => (
                      <Card key={d.id}>
                        <CardContent className="pt-5">
                          <p className="font-display font-semibold text-surface-900">{d.name}</p>
                          <p className="mt-1 text-sm text-surface-500">{d.description}</p>
                          <p className="mt-3 text-xs text-surface-400">
                            Head: {d.head} · {peopleInDept(d)} people
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'employees',
            label: 'Employees',
            content: (
              <div className="space-y-3">
                <p className="text-sm text-surface-500">
                  Employees in <strong>{myOrg.name}</strong> only. Colleagues from other companies
                  are not listed here.
                </p>
                <div className="overflow-hidden rounded-2xl border border-surface-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-surface-50 text-xs uppercase tracking-wide text-surface-500">
                      <tr>
                        <th className="px-4 py-3">Employee</th>
                        <th className="px-4 py-3">Branch</th>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3">Shift</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orgEmployees.map((e) => (
                        <tr key={e.id} className="border-t border-surface-100">
                          <td className="px-4 py-3 font-medium text-surface-800">
                            {e.firstName} {e.lastName}
                            <p className="text-xs font-normal text-surface-500">{e.employeeId}</p>
                          </td>
                          <td className="px-4 py-3 text-surface-600">{e.branch}</td>
                          <td className="px-4 py-3 text-surface-600">{e.department || '—'}</td>
                          <td className="px-4 py-3 text-surface-600">{e.shiftName}</td>
                          <td className="px-4 py-3">
                            <StatusChip status={e.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={branchModalOpen}
        onClose={() => setBranchModalOpen(false)}
        title={`Add branch · ${myOrg.name}`}
        description="New branch belongs only to your organization"
        footer={
          <>
            <Button variant="outline" onClick={() => setBranchModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createBranch}>Add branch</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Branch name"
            required
            placeholder={`${myOrg.name} Chennai`}
            value={newBranch.name}
            onChange={(e) => setNewBranch((s) => ({ ...s, name: e.target.value }))}
          />
          <Input
            label="Branch code"
            required
            placeholder="CHN"
            value={newBranch.code}
            onChange={(e) => setNewBranch((s) => ({ ...s, code: e.target.value }))}
          />
          <Input
            label="City"
            value={newBranch.city}
            onChange={(e) => setNewBranch((s) => ({ ...s, city: e.target.value }))}
          />
          <Input
            label="State"
            value={newBranch.state}
            onChange={(e) => setNewBranch((s) => ({ ...s, state: e.target.value }))}
          />
          <Select
            label="Country"
            options={countries}
            value={newBranch.country}
            onChange={(e) => setNewBranch((s) => ({ ...s, country: e.target.value }))}
          />
          <Input
            label="Phone"
            value={newBranch.phone}
            onChange={(e) => setNewBranch((s) => ({ ...s, phone: e.target.value }))}
          />
          <Input
            label="Address"
            className="sm:col-span-2"
            value={newBranch.address}
            onChange={(e) => setNewBranch((s) => ({ ...s, address: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={deptModalOpen}
        onClose={() => setDeptModalOpen(false)}
        title={`Add department · ${myOrg.name}`}
        description="Departments organize employees within your organization"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeptModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createDepartment} disabled={!newDept.name.trim()}>
              Add department
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <Input
            label="Department name"
            required
            placeholder="e.g. Product Design"
            value={newDept.name}
            onChange={(e) => setNewDept((s) => ({ ...s, name: e.target.value }))}
          />
          <Input
            label="Description"
            placeholder="Short description"
            value={newDept.description}
            onChange={(e) => setNewDept((s) => ({ ...s, description: e.target.value }))}
          />
          <Select
            label="Department head"
            options={headOptions}
            value={newDept.headId}
            onChange={(e) => setNewDept((s) => ({ ...s, headId: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={shiftModalOpen}
        onClose={() => setShiftModalOpen(false)}
        title={`Add shift · ${myOrg.name}`}
        description="Shifts are branch-specific inside your organization"
        footer={
          <>
            <Button variant="outline" onClick={() => setShiftModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createShift}>Add shift</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Branch"
            required
            options={branchList.map((b) => ({ label: b.name, value: b.id }))}
            value={newShift.branchId}
            onChange={(e) => setNewShift((s) => ({ ...s, branchId: e.target.value }))}
          />
          <Input
            label="Shift name"
            required
            placeholder="General Shift"
            value={newShift.name}
            onChange={(e) => setNewShift((s) => ({ ...s, name: e.target.value }))}
          />
          <Input
            label="Start time"
            type="time"
            value={newShift.startTime}
            onChange={(e) => setNewShift((s) => ({ ...s, startTime: e.target.value }))}
          />
          <Input
            label="End time"
            type="time"
            value={newShift.endTime}
            onChange={(e) => setNewShift((s) => ({ ...s, endTime: e.target.value }))}
          />
          <Input
            label="Grace period"
            placeholder="00:15"
            value={newShift.gracePeriod}
            onChange={(e) => setNewShift((s) => ({ ...s, gracePeriod: e.target.value }))}
          />
        </div>
      </Modal>
    </div>
  );
}
