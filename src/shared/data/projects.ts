import type { Project, SelectOption } from '@/shared/types';
import type { AppSession } from './session';
import { getVisibleProjects } from './session';
import { employees } from './employees';
import { fullName } from '@/shared/utils/cn';
import projectOptionsJson from '@/shared/mock/projectOptions.json';

export type ProjectFilterId = 'all' | 'billable' | 'nonbillable' | 'reseller';

export type ProjectCustomer = {
  id: string;
  organizationId: string;
  name: string;
  code?: string;
  type?: string;
  industry?: string;
  website?: string;
  address?: string;
  taxId?: string;
  customerType?: string;
  lineOfBusiness?: string;
  description?: string;
  contactPerson?: string;
  designation?: string;
  email?: string;
  phone?: string;
};

export type ProjectClientSummary = {
  id: string;
  name: string;
  code: string;
  projectCount: number;
  activeEmployees: number;
  latestStartDate?: string;
  type?: string;
  industry?: string;
};

type ProjectFieldCopy = {
  label: string;
  placeholder?: string;
  description?: string;
  required?: boolean;
};

type ProjectOptionsData = {
  page: {
    title: string;
    searchPlaceholder: string;
    newButtonLabel: string;
    emptyMessage: string;
    selectProjectPlaceholder: string;
  };
  clientPage: {
    newButtonLabel: string;
    emptyMessage: string;
    detailBackLabel: string;
    addProjectLabel: string;
    projectsEmpty: string;
    documentsEmpty: string;
    tabs: Array<{ id: string; label: string }>;
  };
  clientModal: {
    title: string;
    createButton: string;
    cancelButton: string;
    descriptionMax: number;
    descriptionHelper: string;
    typeOptions: SelectOption[];
    customerTypeOptions: SelectOption[];
    fields: Record<string, ProjectFieldCopy>;
  };
  filterOptions: SelectOption[];
  cardLabels: {
    startDate: string;
    activeEmployees: string;
  };
  modal: {
    title: string;
    createButton: string;
    cancelButton: string;
    authorizedSectionTitle: string;
    descriptionMax: number;
    descriptionHelper: string;
    fields: Record<string, ProjectFieldCopy>;
  };
  customers: ProjectCustomer[];
};

const options = projectOptionsJson as ProjectOptionsData;

/** Session-scoped extras so create + detail navigation works without a backend. */
const createdClients: ProjectCustomer[] = [];
const createdProjects: Project[] = [];

export const projectPageCopy = options.page;
export const clientPageCopy = options.clientPage;
export const projectFilterOptions = options.filterOptions;
export const projectCardLabels = options.cardLabels;
export const projectModalCopy = options.modal;
export const clientModalCopy = options.clientModal;

function allCustomers(): ProjectCustomer[] {
  return [...options.customers, ...createdClients];
}

function clientCodeFromName(name: string, explicit?: string): string {
  const trimmed = explicit?.trim();
  if (trimmed) return trimmed.toUpperCase();
  return name
    .split(/\s+/)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 8);
}

export function getCreatedClients(): ProjectCustomer[] {
  return [...createdClients];
}

export function registerCreatedClient(client: ProjectCustomer) {
  createdClients.unshift(client);
}

export function registerCreatedProject(project: Project) {
  createdProjects.unshift(project);
}

export function getProjectCustomers(organizationId: string): SelectOption[] {
  return allCustomers()
    .filter((c) => c.organizationId === organizationId)
    .map((c) => ({ label: c.name, value: c.id }));
}

export function getCustomerName(customerId: string): string {
  return allCustomers().find((c) => c.id === customerId)?.name ?? '';
}

export function getClientById(
  clientId: string,
  session: AppSession,
): ProjectCustomer | undefined {
  return allCustomers().find(
    (c) => c.id === clientId && c.organizationId === session.organization.id,
  );
}

export function listProjectsForClient(
  clientId: string,
  session: AppSession,
): Project[] {
  return listProjectsForSession(session).filter((p) => p.customerId === clientId);
}

export function listProjectClientsForSession(
  session: AppSession,
  projects: Project[],
): ProjectClientSummary[] {
  return allCustomers()
    .filter((customer) => customer.organizationId === session.organization.id)
    .map((customer) => {
      const customerProjects = projects.filter((project) => project.customerId === customer.id);
      const latestStartDate = customerProjects
        .map((project) => project.startDate)
        .filter((date): date is string => Boolean(date))
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];

      return {
        id: customer.id,
        name: customer.name,
        code: clientCodeFromName(customer.name, customer.code),
        projectCount: customerProjects.length,
        activeEmployees: customerProjects.reduce((sum, project) => sum + project.employees, 0),
        latestStartDate,
        type: customer.type,
        industry: customer.industry,
      };
    });
}

export type CreateClientInput = {
  name: string;
  type: string;
  industry: string;
  website: string;
  address: string;
  taxId: string;
  code: string;
  customerType: string;
  lineOfBusiness: string;
  description: string;
  contactPerson: string;
  designation: string;
  email: string;
  phone: string;
};

export function buildClientFromForm(
  input: CreateClientInput,
  session: AppSession,
): ProjectCustomer | null {
  const name = input.name.trim();
  const code = input.code.trim();
  if (!name || !code || !input.type || !input.industry.trim() || !input.customerType || !input.contactPerson.trim()) {
    return null;
  }

  return {
    id: `cust-${Date.now()}`,
    organizationId: session.organization.id,
    name,
    code: clientCodeFromName(name, code),
    type: input.type,
    industry: input.industry.trim(),
    website: input.website.trim() || undefined,
    address: input.address.trim() || undefined,
    taxId: input.taxId.trim() || undefined,
    customerType: input.customerType,
    lineOfBusiness: input.lineOfBusiness.trim() || undefined,
    description: input.description.trim() || undefined,
    contactPerson: input.contactPerson.trim(),
    designation: input.designation.trim() || undefined,
    email: input.email.trim() || undefined,
    phone: input.phone.trim() || undefined,
  };
}

export function emptyCreateClientForm(): CreateClientInput {
  return {
    name: '',
    type: '',
    industry: '',
    website: '',
    address: '',
    taxId: '',
    code: '',
    customerType: '',
    lineOfBusiness: '',
    description: '',
    contactPerson: '',
    designation: '',
    email: '',
    phone: '',
  };
}

export function getProjectManagerOptions(session: AppSession): SelectOption[] {
  return employees
    .filter(
      (e) =>
        e.organizationId === session.organization.id &&
        e.status === 'Active' &&
        (!session.isBranchAdmin || e.branchId === session.branchId),
    )
    .map((e) => ({
      label: fullName(e.firstName, e.lastName),
      value: e.id,
    }));
}

export function listProjectsForSession(session: AppSession): Project[] {
  const base = getVisibleProjects(session);
  const extras = createdProjects.filter((p) => p.organizationId === session.organization.id);
  const ids = new Set(base.map((p) => p.id));
  return [...extras.filter((p) => !ids.has(p.id)), ...base];
}

export function filterProjects(
  items: Project[],
  filter: ProjectFilterId,
  search: string,
): Project[] {
  const q = search.trim().toLowerCase();
  return items.filter((p) => {
    if (filter === 'billable' && !p.billable) return false;
    if (filter === 'nonbillable' && p.billable) return false;
    if (filter === 'reseller' && !p.reseller) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      (p.customerName ?? '').toLowerCase().includes(q) ||
      p.manager.toLowerCase().includes(q)
    );
  });
}

export type CreateProjectInput = {
  customerId: string;
  name: string;
  code: string;
  startDate: string;
  endDate: string;
  budget: string;
  reseller: boolean;
  billable: boolean;
  description: string;
  emailDl: string;
  managerId: string;
  authName: string;
  authDesignation: string;
  authPhone: string;
  authEmail: string;
};

export function buildProjectFromForm(
  input: CreateProjectInput,
  session: AppSession,
): Project | null {
  const name = input.name.trim();
  const code = input.code.trim();
  if (!input.customerId || !name || !code || !input.startDate) return null;

  const manager =
    getProjectManagerOptions(session).find((m) => m.value === input.managerId)?.label ??
    'Unassigned';

  return {
    id: `proj-${Date.now()}`,
    organizationId: session.organization.id,
    name,
    code,
    branchId: session.branchId || undefined,
    manager,
    managerId: input.managerId || undefined,
    employees: 0,
    status: 'Active',
    description: input.description.trim(),
    customerId: input.customerId,
    customerName: getCustomerName(input.customerId),
    startDate: input.startDate,
    endDate: input.endDate || undefined,
    budget: input.budget.trim() || undefined,
    billable: input.billable,
    reseller: input.reseller,
    emailDl: input.emailDl.trim() || undefined,
    authorizedSource: {
      name: input.authName.trim(),
      designation: input.authDesignation.trim(),
      phone: input.authPhone.trim(),
      email: input.authEmail.trim(),
    },
  };
}

export function emptyCreateProjectForm(): CreateProjectInput {
  return {
    customerId: '',
    name: '',
    code: '',
    startDate: '',
    endDate: '',
    budget: '',
    reseller: false,
    billable: false,
    description: '',
    emailDl: '',
    managerId: '',
    authName: '',
    authDesignation: '',
    authPhone: '',
    authEmail: '',
  };
}
