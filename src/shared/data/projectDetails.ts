import type { Project, SelectOption } from '@/shared/types';
import type { AppSession } from './session';
import { isAdminRole } from './session';
import { projects } from './organization';
import { employees, getEmployeeById } from './employees';
import { fullName } from '@/shared/utils/cn';
import projectDetailsJson from '@/shared/mock/projectDetails.json';
import { listProjectsForSession } from './projects';

export type ProjectDetailTabId = 'kanban' | 'team' | 'cost' | 'documents';
export type KanbanTone = 'neutral' | 'info' | 'brand' | 'success' | 'dark';

/** Allocation / cost fields stored in mock; identity comes from employees.json */
type ProjectTeamMemberSeed = {
  employeeId: string;
  onBoardDate: string;
  exitDate: string;
  allocationPct: number;
  ctc: number;
  ctp: number;
  expectedHours: number;
  actualHours: number;
  completionPct: number;
};

export type ProjectTeamMember = ProjectTeamMemberSeed & {
  employeeCode: string;
  name: string;
  email: string;
  status: string;
};

export type ProjectCostSnapshot = {
  totalSalary: number;
  totalExpenditure: number;
  totalExpectedHours: number;
  totalActualHours: number;
  adminCostPct: number;
  seatingCost: number;
  includeGst: boolean;
  gstRate: number;
};

export type ProjectTask = {
  id: string;
  columnId: string;
  title: string;
  description?: string;
  priority?: string;
  startDate?: string;
  dueDate?: string;
  assigneeId?: string;
  assigneeName?: string;
};

export type ProjectDocument = {
  id: string;
  type: string;
  fileName: string;
  uploadedAt: string;
};

type ProjectDetailBundleSeed = {
  team: ProjectTeamMemberSeed[];
  cost: ProjectCostSnapshot;
  tasks: ProjectTask[];
  documents: ProjectDocument[];
};

type ProjectDetailBundle = {
  team: ProjectTeamMember[];
  cost: ProjectCostSnapshot;
  tasks: ProjectTask[];
  documents: ProjectDocument[];
};

type ProjectDetailsData = {
  detailCopy: {
    backLabel: string;
    noDescription: string;
    noBudget: string;
    noManager: string;
    billableBadge: string;
    nonBillableBadge: string;
    resellerBadge: string;
    activeMembersLabel: string;
    tabs: { id: ProjectDetailTabId; label: string }[];
  };
  kanbanCopy: {
    title: string;
    createButton: string;
    emptyColumn: string;
  };
  addTeamModal: {
    title: string;
    description: string;
    employeeLabel: string;
    employeePlaceholder: string;
    onBoardLabel: string;
    onBoardHelperPrefix: string;
    allocationLabel: string;
    cancelButton: string;
    submitButton: string;
    defaultAllocation: number;
  };
  createTaskModal: {
    title: string;
    description: string;
    titleLabel: string;
    titlePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    projectLabel: string;
    priorityLabel: string;
    startDateLabel: string;
    dueDateLabel: string;
    dueDatePlaceholder: string;
    assigneeLabel: string;
    assigneePlaceholder: string;
    attachLabel: string;
    attachButton: string;
    cancelButton: string;
    submitButton: string;
    priorityOptions: SelectOption[];
    defaultPriority: string;
    defaultColumnId: string;
  };
  teamCopy: {
    title: string;
    subtitle: string;
    downloadButton: string;
    addButton: string;
    filterOptions: SelectOption[];
    summaryTemplate: string;
    columns: Record<string, string>;
    totalLabel: string;
    rowsPerPageLabel: string;
    rowsPerPageOptions: SelectOption[];
  };
  costCopy: {
    periodOptions: SelectOption[];
    downloadButton: string;
    salariesTitle: string;
    salariesEmployeesLabel: string;
    salariesTotalLabel: string;
    salariesEmpty: string;
    salaryColumns: Record<string, string>;
    expendituresTitle: string;
    expendituresTotalLabel: string;
    expendituresEmpty: string;
    allocationsTitle: string;
    allocationsHoursLabel: string;
    allocationColumns: Record<string, string>;
    adminCostLabel: string;
    seatingCostLabel: string;
    gstLabel: string;
    summary: Record<string, string>;
    grandTotalLabel: string;
  };
  documentsCopy: {
    title: string;
    addButton: string;
    emptyMessage: string;
    uploadModalTitle: string;
    uploadButton: string;
    typeLabel: string;
    typePlaceholder: string;
    fileLabel: string;
    fileHelper: string;
    noFileChosen: string;
    chooseFile: string;
  };
  kanbanColumns: { id: string; label: string; tone: KanbanTone }[];
  byProjectId: Record<string, ProjectDetailBundleSeed>;
  defaultDetail: ProjectDetailBundleSeed;
};

const data = projectDetailsJson as ProjectDetailsData;

export const projectDetailCopy = data.detailCopy;
export const projectKanbanCopy = data.kanbanCopy;
export const projectAddTeamModalCopy = data.addTeamModal;
export const projectCreateTaskModalCopy = data.createTaskModal;
export const projectTeamCopy = data.teamCopy;
export const projectCostCopy = data.costCopy;
export const projectDocumentsCopy = data.documentsCopy;
export const projectKanbanColumns = data.kanbanColumns;

function enrichTeamMember(seed: ProjectTeamMemberSeed): ProjectTeamMember | null {
  const emp = getEmployeeById(seed.employeeId);
  if (!emp) return null;
  return {
    ...seed,
    employeeCode: emp.employeeId,
    name: fullName(emp.firstName, emp.lastName),
    email: emp.workEmail || emp.email,
    status: seed.exitDate ? 'Exited' : emp.status === 'Active' ? 'Active' : 'Exited',
  };
}

function teamFromAssignedEmployees(projectId: string): ProjectTeamMember[] {
  return employees
    .filter((e) => e.projectId === projectId)
    .map((emp) => ({
      employeeId: emp.id,
      employeeCode: emp.employeeId,
      name: fullName(emp.firstName, emp.lastName),
      email: emp.workEmail || emp.email,
      onBoardDate: emp.joiningDate,
      exitDate: '',
      status: emp.status === 'Active' ? 'Active' : 'Exited',
      allocationPct: 100,
      ctc: 0,
      ctp: 0,
      expectedHours: 0,
      actualHours: 0,
      completionPct: 0,
    }));
}

function resolveTeam(
  projectId: string,
  seed: ProjectTeamMemberSeed[],
): ProjectTeamMember[] {
  if (seed.length > 0) {
    return seed.map(enrichTeamMember).filter((m): m is ProjectTeamMember => m != null);
  }
  return teamFromAssignedEmployees(projectId);
}

export function canAccessProjects(session: AppSession): boolean {
  return isAdminRole(session);
}

export function getProjectById(projectId: string, session: AppSession): Project | undefined {
  return listProjectsForSession(session).find((p) => p.id === projectId)
    ?? projects.find(
      (p) => p.id === projectId && p.organizationId === session.organization.id,
    );
}

export function getProjectDetailBundle(projectId: string): ProjectDetailBundle {
  const seed = data.byProjectId[projectId] ?? data.defaultDetail;
  return {
    ...seed,
    team: resolveTeam(projectId, seed.team),
    tasks: seed.tasks.map((task) => {
      if (!task.assigneeId) return task;
      const emp = getEmployeeById(task.assigneeId);
      if (!emp) return task;
      return { ...task, assigneeName: fullName(emp.firstName, emp.lastName) };
    }),
  };
}

export function formatProjectCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function computeProjectCostTotals(
  cost: ProjectCostSnapshot,
  overrides?: Partial<Pick<ProjectCostSnapshot, 'adminCostPct' | 'seatingCost' | 'includeGst'>>,
) {
  const adminCostPct = overrides?.adminCostPct ?? cost.adminCostPct;
  const seatingCost = overrides?.seatingCost ?? cost.seatingCost;
  const includeGst = overrides?.includeGst ?? cost.includeGst;

  const totalCtc = cost.totalSalary;
  const totalExpenses = cost.totalExpenditure + seatingCost;
  const adminCost = Math.round((totalCtc * adminCostPct) / 100);
  const taxable = totalCtc + totalExpenses + adminCost;
  const gst = includeGst ? Math.round((taxable * cost.gstRate) / 100) : 0;
  const grandTotal = taxable + gst;

  return { totalCtc, totalExpenses, adminCost, gst, grandTotal };
}

export function fillTeamSummary(
  template: string,
  members: ProjectTeamMember[],
): string {
  const active = members.filter((m) => m.status === 'Active').length;
  const exited = members.length - active;
  return template
    .replace('{total}', String(members.length))
    .replace('{active}', String(active))
    .replace('{exited}', String(exited));
}
