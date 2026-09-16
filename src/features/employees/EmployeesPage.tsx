import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import FilterListIcon from '@mui/icons-material/FilterList';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import ViewListOutlinedIcon from '@mui/icons-material/ViewListOutlined';
import {
  Button,
  EmployeeCard,
  SearchBox,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  DEPARTMENTS_CHANGED_EVENT,
  employeeDefaultPageSize,
  employeeExportFilename,
  employeePageSizeOptions,
  employeeSearchPlaceholder,
  getOrgDepartments,
  getVisibleEmployees,
  useSession,
} from '@/shared/data';
import { cn, fullName } from '@/shared/utils/cn';
import {
  allEmployeeColumns,
  defaultEmployeeColumns,
  EmployeeDirectoryTable,
  emptyColumnFilters,
  matchesColumnFilters,
  type EmployeeColumnFilters,
} from './components/EmployeeDirectoryTable';
import {
  EmployeeFilterPopover,
  type EmployeeColumnKey,
  type EmployeeFilterTab,
} from './components/EmployeeFilterPopover';

function PaginationBar({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);

  return (
    <div className="mt-auto flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-sm text-surface-600">
        <span>Show</span>
        <select
          className="rounded-lg border border-surface-200 bg-white px-2 py-1.5 text-sm"
          value={String(pageSize)}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
        >
          {employeePageSizeOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span>entries</span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-surface-500">
          Showing {from} to {to} of {total} entries
        </p>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
          >
            Previous
          </Button>
          <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-brand-200 bg-brand-50 px-2 text-sm font-semibold text-brand-700">
            {safePage}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

export function EmployeesPage() {
  const navigate = useNavigate();
  const { session } = useSession();
  const orgEmployees = useMemo(() => getVisibleEmployees(session), [session]);
  const [deptRevision, setDeptRevision] = useState(0);

  useEffect(() => {
    const sync = () => setDeptRevision((n) => n + 1);
    window.addEventListener(DEPARTMENTS_CHANGED_EVENT, sync);
    return () => window.removeEventListener(DEPARTMENTS_CHANGED_EVENT, sync);
  }, []);

  const [search, setSearch] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<EmployeeFilterTab>('columns');
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedDesignations, setSelectedDesignations] = useState<string[]>([]);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [visibleColumns, setVisibleColumns] = useState<EmployeeColumnKey[]>(defaultEmployeeColumns);
  const [columnFilters, setColumnFilters] = useState<EmployeeColumnFilters>(emptyColumnFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(employeeDefaultPageSize);

  const statusOptions = useMemo(
    () => ['Active', 'Exited', 'Notice Period', 'Login Disabled', 'Probation'],
    [],
  );

  const designationOptions = useMemo(
    () => Array.from(new Set(orgEmployees.map((e) => e.designation))).sort(),
    [orgEmployees],
  );

  const departmentOptions = useMemo(() => {
    const fromSetup = getOrgDepartments(session.organization.id).map((d) => d.name.trim());
    const fromEmployees = orgEmployees
      .map((e) => e.department?.trim())
      .filter((name): name is string => Boolean(name));
    return Array.from(new Set([...fromSetup, ...fromEmployees])).sort();
  }, [session.organization.id, orgEmployees, deptRevision]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orgEmployees.filter((employee) => {
      const name = fullName(employee.firstName, employee.lastName).toLowerCase();
      const matchSearch =
        !q ||
        name.includes(q) ||
        employee.email.toLowerCase().includes(q) ||
        employee.employeeId.toLowerCase().includes(q) ||
        employee.phone.toLowerCase().includes(q);
      const matchStatus =
        selectedStatuses.length === 0 || selectedStatuses.includes(employee.status);
      const matchDesignation =
        selectedDesignations.length === 0 ||
        selectedDesignations.includes(employee.designation);
      const matchDepartment =
        selectedDepartments.length === 0 ||
        (employee.department ? selectedDepartments.includes(employee.department) : false);
      const matchColumns = matchesColumnFilters(employee, columnFilters);
      return matchSearch && matchStatus && matchDesignation && matchDepartment && matchColumns;
    });
  }, [
    orgEmployees,
    search,
    selectedStatuses,
    selectedDesignations,
    selectedDepartments,
    columnFilters,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const downloadCsv = () => {
    const rows = filtered.map((e) =>
      [
        e.employeeId,
        fullName(e.firstName, e.lastName),
        e.workEmail || e.email,
        e.phone,
        e.status,
        e.joiningDate,
        e.email,
        e.designation,
        e.department ?? '',
        e.branch ?? '',
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(','),
    );
    const headers = [
      'Employee Number',
      'Name as per Aadhaar',
      'Work Email',
      'Mobile Number',
      'Status',
      'Date of Joining',
      'Personal Email',
      'Designation',
      'Department',
      'Branch',
    ];
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = employeeExportFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleStatus = (status: string) => {
    setSelectedStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status],
    );
    setPage(1);
  };

  const toggleDesignation = (designation: string) => {
    setSelectedDesignations((prev) =>
      prev.includes(designation)
        ? prev.filter((d) => d !== designation)
        : [...prev, designation],
    );
    setPage(1);
  };

  const toggleDepartment = (department: string) => {
    setSelectedDepartments((prev) =>
      prev.includes(department)
        ? prev.filter((d) => d !== department)
        : [...prev, department],
    );
    setPage(1);
  };

  const toggleColumn = (column: EmployeeColumnKey) => {
    setVisibleColumns((prev) => {
      if (prev.includes(column)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== column);
      }
      return allEmployeeColumns.filter((c) => prev.includes(c) || c === column);
    });
  };

  const toggleAllColumns = (checked: boolean) => {
    setVisibleColumns(checked ? [...allEmployeeColumns] : [...defaultEmployeeColumns]);
  };

  const clearAllFilters = () => {
    setSelectedStatuses([]);
    setSelectedDesignations([]);
    setSelectedDepartments([]);
    setVisibleColumns([...defaultEmployeeColumns]);
    setColumnFilters(emptyColumnFilters());
    setSearch('');
    setPage(1);
  };

  return (
    <PageLayout className="flex min-h-full flex-1 flex-col">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-surface-900">
          Employees
        </h1>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto">
          <div className="w-full sm:min-w-[220px] sm:w-72">
            <SearchBox
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              inputId="employee-directory-search"
              inputName="employee-directory-search"
              autoComplete="off"
              aria-label="Search employees"
              placeholder={employeeSearchPlaceholder}
            />
          </div>
          {!session.isEmployee ? (
            <Button
              size="sm"
              className="w-full sm:w-auto"
              leftIcon={<AddIcon className="!text-[16px]" />}
              onClick={() => navigate('/employees/new')}
            >
              Add Employee
            </Button>
          ) : null}
          <Button
            size="sm"
            className="w-full sm:w-auto"
            leftIcon={<DownloadOutlinedIcon className="!text-[16px]" />}
            onClick={downloadCsv}
          >
            Download
          </Button>
          <div className="relative w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              className="w-full border-brand-500 text-brand-700 hover:bg-brand-50 sm:w-auto"
              leftIcon={<FilterListIcon className="!text-[16px]" />}
              onClick={() => setFilterOpen((open) => !open)}
            >
              Filter
            </Button>
            <EmployeeFilterPopover
              open={filterOpen}
              onClose={() => setFilterOpen(false)}
              tab={filterTab}
              onTabChange={setFilterTab}
              statusOptions={statusOptions}
              designationOptions={designationOptions}
              departmentOptions={departmentOptions}
              selectedStatuses={selectedStatuses}
              selectedDesignations={selectedDesignations}
              selectedDepartments={selectedDepartments}
              visibleColumns={visibleColumns}
              onToggleStatus={toggleStatus}
              onToggleDesignation={toggleDesignation}
              onToggleDepartment={toggleDepartment}
              onToggleColumn={toggleColumn}
              onToggleAllColumns={toggleAllColumns}
              onClearAll={clearAllFilters}
            />
          </div>
          <div className="flex self-end rounded-xl border border-surface-200 p-0.5 sm:self-auto">
            <button
              type="button"
              onClick={() => setView('grid')}
              className={cn(
                'rounded-lg p-1.5 transition',
                view === 'grid' ? 'bg-brand-50 text-brand-700' : 'text-surface-400',
              )}
              aria-label="Grid view"
            >
              <GridViewOutlinedIcon className="!text-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              className={cn(
                'rounded-lg p-1.5 transition',
                view === 'list' ? 'bg-brand-50 text-brand-700' : 'text-surface-400',
              )}
              aria-label="List view"
            >
              <ViewListOutlinedIcon className="!text-[18px]" />
            </button>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {view === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {paged.map((emp) => (
              <EmployeeCard
                key={emp.id}
                employee={emp}
                onClick={() => navigate(`/employees/${emp.id}`)}
              />
            ))}
            {paged.length === 0 && (
              <p className="col-span-full py-16 text-center text-sm text-surface-500">
                No employees match your filters.
              </p>
            )}
          </div>
        ) : (
          <EmployeeDirectoryTable
            data={paged}
            visibleColumns={visibleColumns}
            columnFilters={columnFilters}
            onColumnFilterChange={(column, value) => {
              setColumnFilters((prev) => ({ ...prev, [column]: value }));
              setPage(1);
            }}
            onFilterIconClick={() => {
              setFilterTab('status');
              setFilterOpen(true);
            }}
            onRowClick={(employee) => navigate(`/employees/${employee.id}`)}
          />
        )}
      </div>

      <PaginationBar
        page={safePage}
        pageSize={pageSize}
        total={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
    </PageLayout>
  );
}
