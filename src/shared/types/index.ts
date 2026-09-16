export type StatusVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'brand';

export type EmployeeStatus =
  | 'Active'
  | 'On Leave'
  | 'Probation'
  | 'Exited'
  | 'Notice Period'
  | 'Login Disabled';

export type AttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Late'
  | 'Half Day'
  | 'On Leave'
  | 'Holiday'
  | 'Weekend'
  | 'Work From Home';

export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled' | 'Withdrawn';

export type LeaveType =
  | 'Casual Leave'
  | 'Sick Leave'
  | 'Earned Leave'
  | 'Maternity Leave'
  | 'Paternity Leave'
  | 'Unpaid Leave'
  | 'Comp Off'
  | 'Work From Home';

export type AssetStatus = 'Assigned' | 'Available' | 'Under Repair' | 'Retired' | 'Not Available';

export type AssetCondition = 'Excellent' | 'Good' | 'Fair' | 'Poor';

export type AssetRequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Fulfilled';

export type AssetAckStatus = 'Pending' | 'Completed';

export type OnboardingStep =
  | 'personal'
  | 'assignment'
  | 'contact'
  | 'education'
  | 'experience'
  | 'documents'
  | 'bank'
  | 'review';

export interface Employee {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatar?: string;
  organizationId: string;
  organizationName: string;
  branchId: string;
  branch: string;
  shiftId: string;
  shiftName: string;
  projectId?: string;
  projectName?: string;
  country: string;
  department: string;
  designation: string;
  team: string;
  location: string;
  status: EmployeeStatus;
  joiningDate: string;
  reportingManager: string;
  reportingManagerId?: string;
  employmentType: 'Full-time' | 'Part-time' | 'Contract' | 'Intern';
  gender: string;
  dateOfBirth: string;
  bloodGroup?: string;
  nationality?: string;
  maritalStatus?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  skills?: string[];
  workEmail?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
}

export interface Education {
  id: string;
  degree: string;
  institution: string;
  field: string;
  startYear: string;
  endYear: string;
  grade?: string;
  certificateFileName?: string;
}

export interface Experience {
  id: string;
  company: string;
  title: string;
  startDate: string;
  endDate: string;
  description?: string;
  isCurrent?: boolean;
}

export interface DocumentItem {
  id: string;
  name: string;
  type: string;
  uploadedOn: string;
  size: string;
  status: 'Verified' | 'Pending' | 'Rejected';
}

export interface BankDetails {
  accountHolder: string;
  accountNumber: string;
  bankName: string;
  ifsc: string;
  branch: string;
  accountType: string;
  pfNumber?: string;
  uan?: string;
}

export interface EmployeeAbout {
  summary?: string;
  loveAboutJob?: string;
  interests?: string;
}

export interface EmployeeSkill {
  id: string;
  name: string;
  level: string;
}

export interface IdentityField {
  label: string;
  value: string;
}

export interface IdentityDocument {
  id: string;
  type: 'Aadhaar' | 'PAN' | 'UAN' | 'Voter ID' | 'Passport';
  title: string;
  status: 'Verified' | 'Pending' | 'Missing' | 'Submitted';
  /** Display badge text from mock (e.g. Valid, Submitted) */
  statusLabel?: string;
  hasDocument?: boolean;
  documentFileName?: string;
  /** Populated fields; empty / missing docs use emptyMessage in UI */
  fields?: IdentityField[];
}

export interface EmployeeRelation {
  id: string;
  name: string;
  relation: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  email?: string;
  aadhaarFileName?: string;
}

export interface JobHistoryEntry {
  id: string;
  title: string;
  employeeNumber: string;
  designation?: string;
  department?: string;
  employeeType: string;
  dateOfJoining: string;
  exitDate?: string;
  reportingManager?: string;
  isCurrent?: boolean;
}

export interface ProjectAllocation {
  id: string;
  projectName: string;
  role?: string;
  allocationPercent: number;
  startDate: string;
  endDate?: string;
  status: 'Active' | 'Completed' | 'Upcoming';
}

export interface TimesheetSummary {
  submitted: number;
  approved: number;
  revised: number;
  pendingLabel: string;
  pendingCount: number;
}

export interface TimesheetEntry {
  id: string;
  date: string;
  employeeId?: string;
  employeeName: string;
  project: string;
  projectId?: string;
  description: string;
  hours: number;
  status: 'Submitted' | 'Approved' | 'Revised' | 'Pending' | 'Rejected';
}

export interface TimesheetApprovalItem {
  id: string;
  employeeId: string;
  employeeName: string;
  period: string;
  hours: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  submittedOn: string;
  project?: string;
}

export interface TeamTimesheetRow {
  employeeId: string;
  employeeName: string;
  projects: string;
  pendingDays: number;
  hours: number;
  approved: number;
  submitted: number;
}

export interface TimesheetReportStat {
  label: string;
  value: string;
  hint?: string;
}

export interface SalaryRevision {
  id: string;
  effectiveDate: string;
  ctc: number;
  currency: string;
}

export interface MonthlySalaryItem {
  id: string;
  month: string;
  amount: number;
  currency: string;
  status: string;
}

export interface BonusItem {
  id: string;
  title: string;
  amount: number;
  currency: string;
  date: string;
}

export interface DeductionItem {
  id: string;
  title: string;
  amount: number;
  currency: string;
  type: string;
  status: 'Active' | 'Inactive';
  startDate: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  workHours?: string;
  status: AttendanceStatus;
  shift: string;
  location?: string;
  remarks?: string;
}

export type AttendanceDayType =
  | 'working'
  | 'weekly_off'
  | 'holiday'
  | 'leave'
  | 'wfh';

export type AttendanceArrival = 'on_time' | 'late' | 'na';

export interface AttendancePunch {
  id: string;
  type: 'in' | 'out';
  time: string;
  location?: string;
  missing?: boolean;
}

export interface AttendanceSegment {
  startPct: number;
  endPct: number;
  kind: 'work' | 'break';
}

export interface DayAttendanceLog {
  id: string;
  employeeId: string;
  date: string;
  dayType: AttendanceDayType;
  shiftLabel: string;
  shiftStart: string;
  shiftEnd: string;
  effectiveHours?: string;
  breakTaken?: string;
  grossHours?: string;
  arrivalStatus: AttendanceArrival;
  lateBy?: string;
  effectivePct: number;
  segments: AttendanceSegment[];
  punches: AttendancePunch[];
  locationLabel?: string;
  incomplete?: boolean;
  note?: string;
}

export interface AttendancePulseStats {
  periodLabel: string;
  me: { avgHrs: string; onTimePct: number };
  team: { avgHrs: string; onTimePct: number };
}

export interface AttendanceRequestItem {
  id: string;
  employeeId: string;
  employeeName: string;
  type: 'Regularization' | 'WFH' | 'Partial Day' | 'Leave';
  date: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reason: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  appliedOn: string;
  approver?: string;
  /** Who should receive the leave/WFH intimation */
  intimateVia?: 'branch' | 'project';
  intimateTargetId?: string;
  intimateTargetName?: string;
}

export interface LeaveBalance {
  type: LeaveType;
  total: number;
  used: number;
  available: number;
  pending: number;
  color: string;
}

export interface AssetCategory {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
}

export interface AssetTypeDef {
  id: string;
  organizationId: string;
  categoryId: string;
  name: string;
  description?: string;
  icon?: string;
}

export interface Asset {
  id: string;
  organizationId: string;
  assetCode: string;
  name: string;
  category: string;
  categoryId: string;
  typeId?: string;
  typeName?: string;
  serialNumber: string;
  assignedTo?: string;
  assignedToId?: string;
  assignedOn?: string;
  status: AssetStatus;
  purchaseDate: string;
  warranty?: string;
  condition: AssetCondition;
  acknowledged?: boolean;
  location?: string;
  branchId?: string;
}

export interface AssetRequest {
  id: string;
  organizationId: string;
  employeeId: string;
  employeeName: string;
  assetTypeName: string;
  categoryName: string;
  reason: string;
  requestedOn: string;
  status: AssetRequestStatus;
  priority: 'Low' | 'Medium' | 'High';
}

export interface AssetAcknowledgement {
  id: string;
  organizationId: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  employeeId: string;
  employeeName: string;
  assignedOn: string;
  condition: AssetCondition;
  status: AssetAckStatus;
  completedOn?: string;
}

export interface Organization {
  id: string;
  name: string;
  legalName: string;
  code: string;
  country: string;
  industry: string;
  founded: number;
  headquarters: string;
  website: string;
  supportEmail?: string;
  totalEmployees: number;
  activeEmployees: number;
  workWeek: string;
  payrollCycle: string;
  financialYear: string;
  timezone: string;
  status: 'Active' | 'Inactive';
}

export interface Department {
  id: string;
  organizationId: string;
  name: string;
  head: string;
  employees: number;
  description: string;
}

export interface Branch {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  city: string;
  state: string;
  country: string;
  address: string;
  employees: number;
  phone: string;
  status: 'Active' | 'Inactive';
}

export interface ProjectAuthorizedSource {
  name: string;
  designation: string;
  phone: string;
  email: string;
}

export interface Project {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  branchId?: string;
  manager: string;
  managerId?: string;
  employees: number;
  status: 'Active' | 'On Hold' | 'Completed';
  description: string;
  customerId?: string;
  customerName?: string;
  startDate?: string;
  endDate?: string;
  budget?: string;
  billable?: boolean;
  reseller?: boolean;
  emailDl?: string;
  authorizedSource?: ProjectAuthorizedSource;
}

export interface Shift {
  id: string;
  organizationId: string;
  branchId: string;
  name: string;
  startTime: string;
  endTime: string;
  gracePeriod: string;
  workDays: string[];
}

export interface Designation {
  id: string;
  title: string;
  department: string;
  level: string;
  employees: number;
}

export interface Team {
  id: string;
  name: string;
  department: string;
  lead: string;
  members: number;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  type: 'National' | 'Regional' | 'Optional' | 'Company';
  /** Owning company — holidays never cross orgs */
  organizationId: string;
  /** org = entire company; branch = that branch only */
  scope: 'org' | 'branch';
  branchId?: string;
  branchName?: string;
}

/** Branch leave/WFH intimation routing policy */
export type LeaveIntimateMode = 'branch' | 'project' | 'employee_choice';

export interface BranchLeavePolicy {
  branchId: string;
  branchName?: string;
  /** How employees intimate leave/WFH for this branch */
  intimateMode: LeaveIntimateMode;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  author: string;
  authorId?: string;
  date: string;
  priority: 'High' | 'Medium' | 'Low';
  /** org = everyone in company; branch = that branch only */
  scope: 'org' | 'branch';
  branchId?: string;
  branchName?: string;
  image?: string;
  link?: string;
}

export interface DashboardNewsItem {
  id: string;
  source: string;
  title: string;
  summary: string;
  date: string;
  image?: string;
}

export interface Activity {
  id: string;
  title: string;
  description: string;
  time: string;
  type: 'leave' | 'attendance' | 'onboarding' | 'asset' | 'profile' | 'announcement';
  user: string;
}

export type CelebrationType = 'birthday' | 'work_anniversary';

export interface Birthday {
  id: string;
  /** Links to employees.json — name/department/avatar resolved in data layer */
  employeeId: string;
  name: string;
  department: string;
  date: string;
  avatar?: string;
  /** Birthday or work anniversary */
  type: CelebrationType;
  /** Years completed (work anniversaries) */
  years?: number;
}

/** Alias — celebrations = birthdays + work anniversaries */
export type Celebration = Birthday;

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'info' | 'success' | 'warning' | 'leave' | 'attendance';
}

export interface TimelineEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  status?: StatusVariant;
}

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface TableColumn<T> {
  key: string;
  header: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  render?: (row: T) => import('react').ReactNode;
  sortable?: boolean;
}

export interface StatMetric {
  label: string;
  value: string | number;
  change?: string;
  changeType?: 'up' | 'down' | 'neutral';
  icon?: import('react').ReactNode;
  color?: string;
}
