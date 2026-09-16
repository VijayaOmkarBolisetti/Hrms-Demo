import type {
  BankDetails,
  DocumentItem,
  Education,
  Employee,
  Experience,
  IdentityDocument,
  TimelineEvent,
} from '@/shared/types';
import profileExtrasJson from '@/shared/mock/profileExtras.json';
import { getIdentityDocs, hasIdentityData, getSalaryRevisions, getMonthlySalary, getBonuses, getDeductions, getEmployeeCompensation } from './employeeProfile';
import { getCreatedFinance } from './createdEmployees';
import { getEmployeeFinanceOverride } from './employeeFinanceOverrides';
import { seedMonthlyCtc } from './employeeFinanceDefaults';
import { fullName, formatDate } from '@/shared/utils/cn';
import { appToday } from './dashboard';
import { getEmployeesByOrganization } from './employees';
import { branches } from './organization';
import {
  payrollAnalyticsCopy,
  usdExchangeRate,
} from './settings';
import { payGroupDefaults, payGroupsCopy } from './payGroupsSettings';
import { getVisibleBranches, getVisibleEmployees, getVisibleProjects, type AppSession } from './session';
import { getOrganizationById } from './organization';
import {
  getSalaryPreviewDefaults,
  getSalaryStructurePreset,
  isEsiEligibleForMonthlyWage,
} from './salaryStructures';
import { compensationSalaryBreakup } from './addEmployee';
import { addMonths, format, parseISO } from 'date-fns';

type Note = {
  id: string;
  author: string;
  date: string;
  note: string;
  visibility: 'Private' | 'Manager' | 'HR';
};

export const educationByEmployee = profileExtrasJson.educationByEmployee as Record<
  string,
  Education[]
>;
export const experienceByEmployee = profileExtrasJson.experienceByEmployee as Record<
  string,
  Experience[]
>;
export const documentsByEmployee = profileExtrasJson.documentsByEmployee as Record<
  string,
  DocumentItem[]
>;
export const bankByEmployee = profileExtrasJson.bankByEmployee as Record<string, BankDetails>;
export const profileTimeline = profileExtrasJson.profileTimeline as TimelineEvent[];
export const notesByEmployee = profileExtrasJson.notesByEmployee as Record<string, Note[]>;

function digitsFromId(id: string, len: number) {
  const n = id.replace(/\D/g, '') || '1000';
  return n.padStart(len, '0').slice(-len);
}

/** Demo ESI insurance number derived from employee id (17-digit mock format). */
export function getEmployeeEsiNumber(employee: Employee): string {
  return `31${digitsFromId(`${employee.id}-${employee.employeeId}-esi`, 15)}`;
}

/** Demo PAN from identity docs or employee-derived mock. */
export function getEmployeePanNumber(employee: Employee): string {
  const identityDocs = getIdentityDocs(employee.id);
  const panDoc = identityDocs.find((d) => d.type === 'PAN');
  const fromDoc = panDoc?.fields?.find((f) =>
    ['Permanent Account Number', 'PAN Number', 'PAN'].includes(f.label),
  )?.value;
  if (fromDoc) return fromDoc;
  const prefix = (employee.organizationName || 'DEMO').replace(/\W/g, '').slice(0, 5).toUpperCase().padEnd(5, 'X');
  return `${prefix}${digitsFromId(employee.id, 4)}A`;
}

/** Always show the full account number on Finance / profile (never XXXXXX…). */
export function unmaskAccountNumber(employee: Employee, accountNumber: string): string {
  const raw = (accountNumber || '').trim();
  if (!raw) {
    return digitsFromId(employee.id + employee.employeeId, 12);
  }
  if (!/[X*]/.test(raw)) return raw;
  const trailing = raw.replace(/\D/g, '');
  const prefixLen = Math.max(6, 12 - trailing.length);
  return `${digitsFromId(employee.id + 'acct', prefixLen)}${trailing}`;
}

function withVisibleBank(employee: Employee, bank: BankDetails): BankDetails {
  return {
    ...bank,
    accountNumber: unmaskAccountNumber(employee, bank.accountNumber),
  };
}

function synthesizeBank(employee: Employee): BankDetails {
  const banks = [
    { name: 'HDFC Bank', ifscPrefix: 'HDFC', branch: 'HITEC City' },
    { name: 'ICICI Bank', ifscPrefix: 'ICIC', branch: 'Gachibowli' },
    { name: 'Axis Bank', ifscPrefix: 'UTIB', branch: 'Madhapur' },
    { name: 'State Bank of India', ifscPrefix: 'SBIN', branch: 'Banjara Hills' },
  ];
  const pick = banks[Number(digitsFromId(employee.id, 1)) % banks.length]!;
  return {
    accountHolder: fullName(employee.firstName, employee.lastName),
    accountNumber: digitsFromId(employee.id + employee.employeeId, 12),
    bankName: pick.name,
    ifsc: `${pick.ifscPrefix}000${digitsFromId(employee.id, 4)}`,
    branch: employee.city || pick.branch,
    accountType: 'Salary Account',
    pfNumber: `${(employee.state || 'TS').slice(0, 2).toUpperCase()}/HYD/${digitsFromId(employee.id, 7)}/000/${digitsFromId(employee.employeeId, 7)}`,
    uan: `1${digitsFromId(employee.id + employee.employeeId, 11)}`,
  };
}

export function getBankDetails(employee: Employee): BankDetails {
  const override = getEmployeeFinanceOverride(employee.id);
  if (override?.bank) return withVisibleBank(employee, override.bank);

  const created = getCreatedFinance(employee.id);
  if (created?.bank) {
    return withVisibleBank(employee, {
      ...synthesizeBank(employee),
      ...created.bank,
    });
  }
  const stored = bankByEmployee[employee.id] ?? synthesizeBank(employee);
  return withVisibleBank(employee, stored);
}

/** Full account number for payslip / payment display. */
export function getPayslipBankAccount(employee: Employee, _accountPrefix?: string): string {
  return getBankDetails(employee).accountNumber;
}

function fieldValue(doc: IdentityDocument | undefined, label: string) {
  return doc?.fields?.find((f) => f.label.toLowerCase() === label.toLowerCase())?.value;
}

function fieldValueAny(doc: IdentityDocument | undefined, labels: string[]) {
  for (const label of labels) {
    const value = fieldValue(doc, label);
    if (value) return value;
  }
  return undefined;
}

/** Full 12-digit Aadhaar for Finance Summary (never XXXX-masked). */
function fullAadhaarNumber(employee: Employee, raw?: string) {
  if (raw && !/[X*]/.test(raw)) return raw;
  const digits = digitsFromId(employee.id + employee.employeeId + 'aadhaar', 12);
  return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8, 12)}`;
}

/** Annual CTC from Finance tab (compensation / salary revisions), else synthetic fallback. */
export function resolveEmployeeAnnualCtc(employee: Employee): number {
  const compensation = getEmployeeCompensation(employee.id);
  if (compensation?.annualCtc && compensation.annualCtc > 0) return compensation.annualCtc;
  const revisions = getSalaryRevisions(employee.id);
  const latest = revisions[0];
  if (latest?.ctc && latest.ctc > 0) return latest.ctc;
  return baseMonthlyCtc(employee) * 12;
}

function resolveMonthlyGrossForPeriod(employee: Employee, year: number, month: number): number {
  const key = `${year}-${String(month).padStart(2, '0')}`;
  const monthlyRows = getMonthlySalary(employee.id);
  const match = monthlyRows.find(
    (row) => row.month === key || row.month.startsWith(key) || row.month.includes(key),
  );
  if (match?.amount && match.amount > 0) return match.amount;
  return Math.round(resolveEmployeeAnnualCtc(employee) / 12);
}

export function getFinanceOverview(employee: Employee) {
  const bank = getBankDetails(employee);
  const identityDocs = getIdentityDocs(employee.id);
  const panDoc = identityDocs.find((d) => d.type === 'PAN');
  const aadhaarDoc = identityDocs.find((d) => d.type === 'Aadhaar');
  const name = fullName(employee.firstName, employee.lastName);
  const dob = employee.dateOfBirth ? formatDate(employee.dateOfBirth) : '—';
  const address = [employee.address, employee.city, employee.state, employee.zipCode]
    .filter(Boolean)
    .join(', ');

  const panVerified = panDoc ? hasIdentityData(panDoc) && panDoc.status === 'Verified' : true;
  const aadhaarVerified = aadhaarDoc
    ? hasIdentityData(aadhaarDoc) && aadhaarDoc.status === 'Verified'
    : true;

  const compensation = getEmployeeCompensation(employee.id);
  const monthlyRows = getMonthlySalary(employee.id);
  const latestMonthly = monthlyRows[0];
  const slips = getPayslipsForEmployee(employee);
  const latestSlip = slips[0];

  return {
    payroll: {
      lastProcessedCycle: latestSlip
        ? `${latestSlip.monthLabel.slice(0, 3)} ${latestSlip.year}`
        : latestMonthly?.month || 'Jun 2026',
      workingDays: latestSlip?.workingDays ?? 30,
      lossOfPay: latestSlip?.lossOfPayDays ?? 0,
    },
    payment: {
      mode: 'Bank Transfer',
      status: 'Not Initiated' as const,
      bankName: bank.bankName,
      accountNumber: bank.accountNumber,
      ifsc: bank.ifsc,
      branch: bank.branch,
      accountHolder: bank.accountHolder,
    },
    statutory: {
      pf: {
        status: compensation?.pfEligible || Boolean(bank.pfNumber) ? 'Enabled' : 'Not Enabled',
        pfNumber: bank.pfNumber || '—',
        uan: bank.uan || '—',
        joinDate: employee.joiningDate ? formatDate(employee.joiningDate) : '—',
        nameOnAccount: bank.accountHolder,
        calculationMode: compensation?.pfCalculationMode,
        pfMonthly: compensation?.pfMonthly ?? 0,
      },
      esi: {
        status: compensation?.esiEligible ? 'Eligible' : 'Not Eligible',
        esiNumber: compensation?.esiEligible ? getEmployeeEsiNumber(employee) : '—',
      },
      pt: {
        state: employee.state || 'Telangana',
        registeredLocation: employee.branch || employee.location || '—',
      },
    },
    compensation: compensation
      ? {
          annualCtc: compensation.annualCtc,
          structureName: compensation.structureName,
          pfEligible: compensation.pfEligible,
          esiEligible: compensation.esiEligible,
        }
      : null,
    identity: {
      pan: {
        status: panVerified ? ('Verified' as const) : ('Pending' as const),
        number:
          fieldValueAny(panDoc, ['Permanent Account Number', 'PAN Number', 'PAN']) ||
          getEmployeePanNumber(employee),
        name: fieldValue(panDoc, 'Name') || name,
        dob: fieldValueAny(panDoc, ['Date of Birth', 'DOB']) || dob,
        parentName: fieldValueAny(panDoc, ["Parent's Name", 'Father Name']) || '—',
      },
      aadhaar: {
        status: aadhaarVerified ? ('Verified' as const) : ('Pending' as const),
        number: fullAadhaarNumber(
          employee,
          fieldValueAny(aadhaarDoc, ['Aadhaar Number', 'Aadhaar']),
        ),
        enrollmentNumber: fieldValue(aadhaarDoc, 'Enrollment Number') || '—',
        dob: fieldValueAny(aadhaarDoc, ['Date of Birth', 'DOB']) || dob,
        name: fieldValue(aadhaarDoc, 'Name') || name,
        address: fieldValue(aadhaarDoc, 'Address') || address || '—',
        gender: fieldValue(aadhaarDoc, 'Gender') || employee.gender || '—',
      },
    },
  };
}

export type FinanceOverview = ReturnType<typeof getFinanceOverview>;

export type PayslipLine = { label: string; amount: number };

export type EmployeePayslip = {
  id: string;
  year: number;
  month: number;
  monthLabel: string;
  periodLabel: string;
  payableDays: number;
  workingDays: number;
  lossOfPayDays: number;
  earnings: PayslipLine[];
  contributions: PayslipLine[];
  deductions: PayslipLine[];
  totalEarnings: number;
  totalContributions: number;
  totalDeductions: number;
  netPay: number;
  netPayWords: string;
};

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n] ?? '';
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ` ${ONES[o]}` : ''}`.trim();
}

/** Convert integer INR amount to words (Indian numbering). */
export function amountInWordsInr(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 0) return 'Zero only';
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));
  return `${parts.join(' ')} only`;
}

function baseMonthlyCtc(employee: Employee): number {
  return seedMonthlyCtc(employee);
}

/** Calendar attendance for a payslip month — prorate when joining mid-month. */
function resolvePayslipAttendance(
  joining: Date | null,
  year: number,
  month: number,
): {
  workingDays: number;
  payableDays: number;
  lossOfPayDays: number;
  prorationFactor: number;
} {
  const periodStart = new Date(year, month - 1, 1);
  const periodEnd = new Date(year, month, 0);
  const calendarDays = periodEnd.getDate();

  if (joining && periodEnd < joining) {
    return {
      workingDays: calendarDays,
      payableDays: 0,
      lossOfPayDays: calendarDays,
      prorationFactor: 0,
    };
  }

  let payableFrom = periodStart;
  if (
    joining &&
    joining.getFullYear() === year &&
    joining.getMonth() === month - 1 &&
    joining > periodStart
  ) {
    payableFrom = joining;
  }

  const payableDays = Math.max(0, periodEnd.getDate() - payableFrom.getDate() + 1);
  const lossOfPayDays = Math.max(0, calendarDays - payableDays);
  const prorationFactor = calendarDays > 0 ? payableDays / calendarDays : 1;

  return {
    workingDays: calendarDays,
    payableDays,
    lossOfPayDays,
    prorationFactor,
  };
}

function proratePayslipAmount(amount: number, factor: number) {
  return Math.round(amount * factor);
}

/** Payslip lines from the same breakup used on Add Employee → last step. */
function resolvePayslipStructureBreakup(employee: Employee, annualCtc: number) {
  const compensation = getEmployeeCompensation(employee.id);
  const presetId =
    compensation?.structurePresetId ||
    (employee.employmentType === 'Intern'
      ? 'interns'
      : /consultant/i.test(employee.employmentType || '')
        ? 'consultants'
        : 'general-pf-insurance');

  const preset = getSalaryStructurePreset(presetId);
  const pfEligible = compensation?.pfEligible ?? false;
  const esiEligible = compensation?.esiEligible ?? false;

  return compensationSalaryBreakup({
    annualCtc: compensation?.annualCtc && compensation.annualCtc > 0
      ? compensation.annualCtc
      : annualCtc,
    structurePresetId: presetId,
    pfEligible: preset.stipendOnly || preset.consultantFlatDeduction ? false : pfEligible,
    esiEligible: preset.stipendOnly || preset.consultantFlatDeduction ? false : esiEligible,
    pfCalculationMode: compensation?.pfCalculationMode || 'formula',
    pfFixedAmount: compensation?.pfFixedAmount,
  });
}

export function getPayslipsForEmployee(employee: Employee, year = 2026): EmployeePayslip[] {
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const annualCtc = resolveEmployeeAnnualCtc(employee);
  const base = Math.round(annualCtc / 12);
  const compensation = getEmployeeCompensation(employee.id);
  const deductionRows = getDeductions(employee.id);
  const bonusRows = getBonuses(employee.id);
  const joining = employee.joiningDate ? new Date(employee.joiningDate + 'T00:00:00') : null;
  const now = new Date(`${appToday}T00:00:00`);
  const breakup = resolvePayslipStructureBreakup(employee, annualCtc);
  const preset = getSalaryStructurePreset(
    compensation?.structurePresetId ||
      (employee.employmentType === 'Intern' ? 'interns' : 'general-pf-insurance'),
  );
  const isIntern = preset.stipendOnly || employee.employmentType === 'Intern';
  const isConsultant =
    preset.consultantFlatDeduction || /consultant/i.test(preset.name || '');

  const slips: EmployeePayslip[] = [];
  for (let month = 1; month <= 12; month++) {
    const periodEnd = new Date(year, month, 0);
    if (joining && periodEnd < joining) continue;
    if (new Date(year, month - 1, 1) > now) continue;

    const monthKey = `${year}-${String(month).padStart(2, '0')}`;
    const monthBonus = bonusRows
      .filter((b) => b.amount > 0 && b.date.slice(0, 7) === monthKey)
      .reduce((sum, b) => sum + b.amount, 0);
    const bonusLabel =
      bonusRows.find((b) => b.amount > 0 && b.date.slice(0, 7) === monthKey)?.title || 'Bonus';

    const attendance = resolvePayslipAttendance(joining, year, month);
    if (attendance.payableDays <= 0) continue;

    const gross = resolveMonthlyGrossForPeriod(employee, year, month) || base;
    const scale =
      breakup.monthly > 0 ? gross / breakup.monthly : 1;
    const prorate = (amount: number) => proratePayslipAmount(amount, attendance.prorationFactor);

    const earnings: PayslipLine[] = (breakup.earnings?.length ? breakup.earnings : breakup.rows).map(
      (row) => ({
        label: row.label,
        amount: prorate(Math.round(row.monthly * scale)),
      }),
    );
    if (monthBonus > 0) earnings.push({ label: bonusLabel, amount: monthBonus });

    const totalEarnings =
      earnings.reduce((sum, row) => sum + row.amount, 0) || prorate(gross) + monthBonus;

    // Structure-driven contributions (PF / ESI only when eligible — never invent for Intern/Consultant).
    const contributions: PayslipLine[] = [];
    if (!isIntern && !isConsultant) {
      const pfFromBreakup =
        breakup.deductions.find((d) => d.key === 'pf-employee')?.monthly ?? 0;
      const esiFromBreakup =
        breakup.deductions.find((d) => d.key === 'esi-employee')?.monthly ?? 0;
      const pfFull =
        compensation?.pfEligible === false
          ? 0
          : pfFromBreakup > 0
            ? Math.round(pfFromBreakup * scale)
            : compensation?.pfEligible
              ? compensation.pfMonthly > 0
                ? compensation.pfMonthly
                : compensation.pfCalculationMode === 'fixed'
                  ? compensation.pfFixedAmount || 1800
                  : 0
              : deductionRows.find((d) => /pf/i.test(d.title))?.amount ?? 0;
      const esiFull =
        compensation?.esiEligible === false
          ? 0
          : esiFromBreakup > 0
            ? Math.round(esiFromBreakup * scale)
            : deductionRows.find((d) => /esi/i.test(d.title))?.amount ?? 0;
      const pf = prorate(pfFull);
      const esi = prorate(esiFull);
      if (pf > 0) contributions.push({ label: 'PF Employee', amount: pf });
      if (esi > 0) contributions.push({ label: 'ESI Employee', amount: esi });
    }

    // Taxes & other deductions — consultant 10% / structure lines; Interns: none.
    const deductions: PayslipLine[] = [];
    if (isIntern) {
      // No cuttings for interns (same as last create-employee step).
    } else if (isConsultant) {
      const consultantLine = breakup.deductions.find((d) =>
        /consultant/i.test(d.key) || /consultant/i.test(d.label),
      );
      const consultantFull = consultantLine
        ? Math.round(consultantLine.monthly * scale)
        : Math.round(gross * 0.1);
      const consultantAmt = prorate(consultantFull);
      if (consultantAmt > 0) {
        deductions.push({
          label: consultantLine?.label || 'Consultant Deduction (10%)',
          amount: consultantAmt,
        });
      }
    } else {
      for (const row of breakup.deductions) {
        if (row.key === 'pf-employee' || row.key === 'esi-employee') continue;
        const amount = prorate(Math.round(row.monthly * scale));
        if (amount > 0) deductions.push({ label: row.label, amount });
      }
      const hasPt = deductions.some((d) => /professional tax/i.test(d.label));
      if (!hasPt) {
        const ptFull =
          deductionRows.find((d) => /professional tax/i.test(d.title))?.amount ??
          (gross >= 20000 ? 200 : 150);
        const pt = prorate(ptFull);
        if (pt > 0) deductions.push({ label: 'Professional Tax', amount: pt });
      }
      const hasTds = deductions.some((d) => /tds|income tax/i.test(d.label));
      if (!hasTds) {
        const tds = prorate(Math.round(gross * 0.015));
        if (tds > 0) deductions.push({ label: 'Income Tax (TDS)', amount: tds });
      }
    }

    const totalContributions = contributions.reduce((sum, row) => sum + row.amount, 0);
    const otherDeductions = deductions.reduce((sum, row) => sum + row.amount, 0);
    const netPay = totalEarnings - totalContributions - otherDeductions;
    const { workingDays, payableDays, lossOfPayDays } = attendance;

    slips.push({
      id: `${employee.id}-${year}-${String(month).padStart(2, '0')}`,
      year,
      month,
      monthLabel: months[month - 1]!,
      periodLabel: `${months[month - 1]} ${year}`,
      payableDays,
      workingDays,
      lossOfPayDays,
      earnings,
      contributions,
      deductions,
      totalEarnings,
      totalContributions,
      totalDeductions: otherDeductions,
      netPay,
      netPayWords: amountInWordsInr(netPay),
    });
  }

  return slips.sort((a, b) => b.month - a.month);
}

export type PayrollCycleStatus = 'completed' | 'current' | 'upcoming';

export type PayrollCycle = {
  id: string;
  label: string;
  month: number;
  year: number;
  status: PayrollCycleStatus;
  rangeLabel: string;
  calendarDays: number;
};

export type PayrollStep = {
  id: string;
  title: string;
  lastChange?: string;
  done: boolean;
};

export function getPayrollCycles(demoDate = appToday): PayrollCycle[] {
  const current = new Date(demoDate + 'T00:00:00');
  const start = new Date(current.getFullYear(), current.getMonth() - 3, 1);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const cycles: PayrollCycle[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const isCurrent =
      d.getFullYear() === current.getFullYear() && d.getMonth() === current.getMonth();
    const isPast = end < current && !isCurrent;
    cycles.push({
      id: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: `${months[d.getMonth()]} ${d.getFullYear()}`,
      month: d.getMonth() + 1,
      year: d.getFullYear(),
      status: isCurrent ? 'current' : isPast ? 'completed' : 'upcoming',
      rangeLabel: `${months[d.getMonth()]} 1 - ${months[d.getMonth()]} ${end.getDate()}, ${end.getDate()} days`,
      calendarDays: end.getDate(),
    });
  }
  return cycles;
}

export function getPayrollRunSummary(employeeCount: number, cycle: PayrollCycle) {
  const processed = cycle.status === 'completed' ? employeeCount : 0;
  const costPer = 42000;
  const totalCost = cycle.status === 'completed' ? employeeCount * costPer : 0;
  const deductions = cycle.status === 'completed' ? Math.round(totalCost * 0.08) : 0;
  const contributions = cycle.status === 'completed' ? Math.round(totalCost * 0.05) : 0;
  const deposit = totalCost - deductions - contributions;
  const prevCost = employeeCount * (costPer - 800);
  return {
    totalEmployees: employeeCount,
    calendarDays: cycle.calendarDays,
    processed,
    processedLabel: `${processed}/${employeeCount} Employees`,
    totalPayrollCost: totalCost,
    employeeDeposit: deposit,
    totalDeductions: deductions,
    totalContributions: contributions,
    prevMonthCost: prevCost,
    stepsCompleted: cycle.status === 'completed' ? 6 : cycle.status === 'current' ? 0 : 0,
    steps: [
      {
        id: 'attendance',
        title: 'Leave, Attendance & Payable Units',
        lastChange: cycle.status === 'current' ? 'Jul 10, 2026 · HR Ops' : undefined,
        done: cycle.status === 'completed',
      },
      {
        id: 'joinees',
        title: 'New Joinees & Exits',
        lastChange: cycle.status === 'current' ? 'Jul 08, 2026 · People Ops' : undefined,
        done: cycle.status === 'completed',
      },
      {
        id: 'bonus',
        title: 'Bonus, Salary Revisions & Overtime',
        done: cycle.status === 'completed',
      },
      {
        id: 'reimb',
        title: 'Reimbursement, Adhoc Payment, Deduction',
        done: cycle.status === 'completed',
      },
      {
        id: 'hold',
        title: 'Salaries on Hold & Arrears',
        done: cycle.status === 'completed',
      },
      {
        id: 'override',
        title: 'Override (PT, ESI, TDS, LWF)',
        done: cycle.status === 'completed',
      },
    ] as PayrollStep[],
    helpLinks: [
      'How to override statutory contributions & deductions?',
      'How to release payslips?',
      'How to download salary bulk upload format of your bank?',
      'How to run off cycle payroll?',
      'How to check if my payroll values are calculated correctly?',
    ],
  };
}

type PayrollAnalyticsOrgData = {
  projects: Record<string, Array<{ name: string; amountInr: number }>>;
  branches: Array<{ branchId: string; amountInr: number }>;
  branchesByProject?: Record<string, Array<{ branchId: string; amountInr: number }>>;
};

const payrollAnalyticsConfig = (
  profileExtrasJson as {
    payrollAnalytics: {
      sliceColors: string[];
      costPerEmployee: number;
      byOrganization: Record<string, PayrollAnalyticsOrgData>;
    };
  }
).payrollAnalytics;

export type PayrollAnalyticsSlice = {
  name: string;
  amountInr: number;
  color: string;
};

export type PayrollAnalyticsHighlight = {
  periodLabel: string;
  amountInr: number;
};

export function getPayrollAnalytics(session: AppSession) {
  const cycles = getPayrollCycles();
  const lastReleasedCycle =
    [...cycles].reverse().find((c) => c.status === 'completed') ?? cycles[cycles.length - 2];
  const upcomingCycle =
    cycles.find((c) => c.status === 'current') ??
    cycles.find((c) => c.status === 'upcoming') ??
    cycles[cycles.length - 1];

  const scopedEmployees = session.isBranchAdmin
    ? getVisibleEmployees(session)
    : getEmployeesByOrganization(session.organization.id);
  const employeeCount = scopedEmployees.length;
  const costPer = payrollAnalyticsConfig.costPerEmployee;
  const lastSummary = getPayrollRunSummary(employeeCount, lastReleasedCycle!);
  const upcomingAmountInr = employeeCount * costPer;

  const orgAnalytics =
    payrollAnalyticsConfig.byOrganization[session.organization.id] ??
    Object.values(payrollAnalyticsConfig.byOrganization)[0];

  const colors = payrollAnalyticsConfig.sliceColors;
  const withColors = (slices: Array<{ name: string; amountInr: number }>): PayrollAnalyticsSlice[] =>
    slices.map((slice, index) => ({
      ...slice,
      color: colors[index % colors.length]!,
    }));

  const visibleProjects = getVisibleProjects(session);
  const visibleBranches = getVisibleBranches(session);
  const visibleProjectIds = new Set(visibleProjects.map((p) => p.id));
  const isBranchScoped = session.isBranchAdmin && Boolean(session.branchId);

  const aggregateProjectSlices = (projectIds: string[]) => {
    const totals = new Map<string, number>();
    for (const projectId of projectIds) {
      const slices = orgAnalytics.projects[projectId];
      if (!slices) continue;
      for (const slice of slices) {
        totals.set(slice.name, (totals.get(slice.name) ?? 0) + slice.amountInr);
      }
    }
    return withColors(
      Array.from(totals.entries()).map(([name, amountInr]) => ({ name, amountInr })),
    );
  };

  const projectBreakdown: Record<string, PayrollAnalyticsSlice[]> = {};
  if (isBranchScoped) {
    const branchProjectIds = visibleProjects.map((p) => p.id);
    projectBreakdown.all = aggregateProjectSlices(branchProjectIds);
    for (const projectId of branchProjectIds) {
      const slices = orgAnalytics.projects[projectId];
      if (slices) projectBreakdown[projectId] = withColors(slices);
    }
  } else {
    for (const [key, slices] of Object.entries(orgAnalytics.projects)) {
      projectBreakdown[key] = withColors(slices);
    }
  }

  const filterBranchRows = (rows: Array<{ branchId: string; amountInr: number }>) => {
    if (isBranchScoped && session.branchId) {
      return rows.filter((row) => row.branchId === session.branchId);
    }
    return rows;
  };

  const branchRowsForProject = (projectKey: string) => {
    const mapped =
      orgAnalytics.branchesByProject?.[projectKey] ??
      orgAnalytics.branchesByProject?.all ??
      orgAnalytics.branches;
    return filterBranchRows(mapped);
  };

  const branchBreakdownByProject: Record<string, PayrollAnalyticsSlice[]> = {};
  const branchKeys = new Set([
    'all',
    ...Object.keys(orgAnalytics.projects),
    ...Object.keys(orgAnalytics.branchesByProject ?? {}),
    ...visibleProjects.map((p) => p.id),
  ]);

  for (const key of branchKeys) {
    if (isBranchScoped && key !== 'all' && !visibleProjectIds.has(key)) continue;
    const rows = branchRowsForProject(key);
    if (rows.length === 0 && isBranchScoped && key !== 'all') continue;
    branchBreakdownByProject[key] = rows.map((row, index) => {
      const branch = branches.find((b) => b.id === row.branchId);
      return {
        name: branch?.name ?? row.branchId,
        amountInr: row.amountInr,
        color: colors[index % colors.length]!,
      };
    });
  }

  if (isBranchScoped && session.branchId) {
    const branchRow =
      orgAnalytics.branches.find((row) => row.branchId === session.branchId) ??
      orgAnalytics.branchesByProject?.all?.find((row) => row.branchId === session.branchId);
    if (branchRow) {
      const branch = branches.find((b) => b.id === branchRow.branchId);
      const singleBranchSlice = [
        {
          name: branch?.name ?? branchRow.branchId,
          amountInr: branchRow.amountInr,
          color: colors[0]!,
        },
      ];
      branchBreakdownByProject.all = singleBranchSlice;
      for (const projectId of visibleProjectIds) {
        const projectRows = orgAnalytics.branchesByProject?.[projectId];
        const scoped = projectRows?.filter((row) => row.branchId === session.branchId);
        if (scoped?.length) {
          branchBreakdownByProject[projectId] = scoped.map((row, index) => {
            const b = branches.find((br) => br.id === row.branchId);
            return {
              name: b?.name ?? row.branchId,
              amountInr: row.amountInr,
              color: colors[index % colors.length]!,
            };
          });
        } else if (orgAnalytics.projects[projectId]) {
          const projectTotal = orgAnalytics.projects[projectId].reduce(
            (sum, slice) => sum + slice.amountInr,
            0,
          );
          branchBreakdownByProject[projectId] = [
            {
              name: branch?.name ?? session.branchId,
              amountInr: projectTotal,
              color: colors[0]!,
            },
          ];
        }
      }
    }
  }

  const branchBreakdown = branchBreakdownByProject.all ?? [];

  const projectOptions = [
    { label: payrollAnalyticsCopy.allProjectsLabel, value: 'all' },
    ...visibleProjects.map((p) => ({ label: p.name, value: p.id })),
  ];

  const projectBreakdownByBranch: Record<string, PayrollAnalyticsSlice[]> = {};
  for (const branch of visibleBranches) {
    const branchProjectIds = visibleProjects
      .filter((project) => project.branchId === branch.id)
      .map((project) => project.id);
    projectBreakdownByBranch[branch.id] = aggregateProjectSlices(branchProjectIds);
  }

  const projectOptionsByBranch: Record<string, Array<{ label: string; value: string }>> = {
    all: projectOptions,
  };
  for (const branch of visibleBranches) {
    const branchProjects = visibleProjects.filter((project) => project.branchId === branch.id);
    projectOptionsByBranch[branch.id] = [
      { label: payrollAnalyticsCopy.allProjectsLabel, value: 'all' },
      ...branchProjects.map((project) => ({ label: project.name, value: project.id })),
    ];
  }

  const branchOptions =
    isBranchScoped && session.branchId
      ? [
          {
            label:
              visibleBranches.find((branch) => branch.id === session.branchId)?.name ??
              session.branchId,
            value: session.branchId,
          },
        ]
      : [
          { label: payrollAnalyticsCopy.allBranchesLabel, value: 'all' },
          ...visibleBranches.map((branch) => ({ label: branch.name, value: branch.id })),
        ];

  const defaultBranchId = isBranchScoped && session.branchId ? session.branchId : 'all';
  const lockBranchFilter = isBranchScoped;

  const currentMonthLabel =
    upcomingCycle?.label ?? cycles.find((c) => c.status === 'current')?.label ?? '';

  const branchScopedTotal = isBranchScoped
    ? branchBreakdown.reduce((sum, slice) => sum + slice.amountInr, 0)
    : 0;

  return {
    copy: payrollAnalyticsCopy,
    exchangeRate: usdExchangeRate,
    lastReleased: {
      periodLabel: lastReleasedCycle?.label ?? '—',
      amountInr:
        (isBranchScoped && branchScopedTotal > 0
          ? branchScopedTotal
          : lastSummary.totalPayrollCost) || employeeCount * costPer,
    } satisfies PayrollAnalyticsHighlight,
    upcoming: {
      periodLabel: upcomingCycle?.label ?? '—',
      amountInr:
        (isBranchScoped && branchScopedTotal > 0 ? branchScopedTotal : upcomingAmountInr),
    } satisfies PayrollAnalyticsHighlight,
    currentMonthLabel,
    projectOptions,
    projectOptionsByBranch,
    branchOptions,
    defaultBranchId,
    lockBranchFilter,
    projectBreakdown,
    projectBreakdownByBranch,
    branchBreakdown,
    branchBreakdownByProject,
    isBranchScoped,
  };
}

export type CompensationAdjustmentType =
  | 'bonus'
  | 'new_joiner'
  | 'employee_exit'
  | 'overtime'
  | 'reimbursement'
  | 'statutory'
  | 'other';

export type CompensationAdjustment = {
  id: string;
  monthKey: string;
  type: CompensationAdjustmentType;
  amountInr: number;
  reason: string;
  isRecurring?: boolean;
  endMonthKey?: string;
  employeeId?: string;
  employeeName?: string;
  compensationCountImpact?: number;
};

export function prevCompensationMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function compensationAdjustmentAppliesInMonth(
  adjustment: CompensationAdjustment,
  rowMonthKey: string,
): boolean {
  const isRecurring = adjustment.isRecurring ?? adjustment.type === 'new_joiner';
  if (rowMonthKey < adjustment.monthKey) return false;
  if (adjustment.endMonthKey && rowMonthKey > adjustment.endMonthKey) return false;
  if (isRecurring) return true;
  return adjustment.monthKey === rowMonthKey;
}

export type CompensationBaseForecastRow = {
  id: string;
  monthKey: string;
  monthLabel: string;
  compensationCount: number;
  fixedPay: number;
  bonusVariablePay: number;
  other: number;
  baseEstimated: number;
};

export type CompensationForecastNoteItem = {
  adjId: string;
  label: string;
};

export type CompensationForecastRow = CompensationBaseForecastRow & {
  estimatedAmount: number;
  adjustmentFixedPay: number;
  adjustmentBonus: number;
  adjustmentOther: number;
  compensationCountDelta: number;
  increaseReasons: string[];
  recurringReasons: CompensationForecastNoteItem[];
  oneTimeReasons: CompensationForecastNoteItem[];
  joinMonthReasons: CompensationForecastNoteItem[];
};

export function getCompensationDomainsBaseForecast(
  session: AppSession,
): CompensationBaseForecastRow[] {
  const scopedEmployees = session.isBranchAdmin
    ? getVisibleEmployees(session)
    : getEmployeesByOrganization(session.organization.id);
  const count = scopedEmployees.length;
  const costPer = payrollAnalyticsConfig.costPerEmployee;
  const fixedPay = count * costPer;
  const start = parseISO(appToday);

  return Array.from({ length: 12 }, (_, index) => {
    const monthDate = addMonths(start, index);
    const monthKey = format(monthDate, 'yyyy-MM');
    const monthLabel = format(monthDate, 'MMM yyyy');
    const bonusVariablePay = Math.round(fixedPay * (0.018 + (index % 4) * 0.004));
    const other = Math.round(fixedPay * 0.006 + index * 1200);
    return {
      id: monthKey,
      monthKey,
      monthLabel,
      compensationCount: count,
      fixedPay,
      bonusVariablePay,
      other,
      baseEstimated: fixedPay + bonusVariablePay + other,
    };
  });
}

export function buildCompensationForecastRows(
  baseRows: CompensationBaseForecastRow[],
  adjustments: CompensationAdjustment[],
): CompensationForecastRow[] {
  const isRecurringAdjustment = (a: CompensationAdjustment) =>
    a.isRecurring ?? a.type === 'new_joiner';

  const appliesInMonth = (a: CompensationAdjustment, rowMonthKey: string) =>
    compensationAdjustmentAppliesInMonth(a, rowMonthKey);

  const isBonusType = (type: CompensationAdjustmentType) =>
    type === 'bonus' || type === 'overtime';
  const isFixedType = (type: CompensationAdjustmentType) =>
    type === 'new_joiner' || type === 'employee_exit';
  const isOtherType = (type: CompensationAdjustmentType) =>
    type === 'other' || type === 'reimbursement' || type === 'statutory';

  const typeLabel = (type: CompensationAdjustmentType) => {
    if (type === 'bonus') return 'Bonus';
    if (type === 'new_joiner') return 'New Joiner';
    if (type === 'employee_exit') return 'Outgoing';
    if (type === 'overtime') return 'Overtime';
    if (type === 'reimbursement') return 'Reimbursement';
    if (type === 'statutory') return 'Statutory';
    return 'Other';
  };

  const formatReason = (a: CompensationAdjustment) => {
    const sign = a.amountInr >= 0 ? '+' : '-';
    const employeePart = a.employeeName ? ` (${a.employeeName})` : '';
    const countPart =
      a.compensationCountImpact && a.compensationCountImpact !== 0
        ? ` · Count ${a.compensationCountImpact > 0 ? '+' : ''}${a.compensationCountImpact}`
        : '';
    return `${typeLabel(a.type)}${employeePart}: ${sign}INR ${Math.abs(a.amountInr).toLocaleString('en-IN')} — ${a.reason}${countPart}`;
  };

  return baseRows.map((row) => {
    const monthAdjustments = adjustments.filter((a) => a.monthKey === row.monthKey);
    const activeAdjustments = adjustments.filter((a) => appliesInMonth(a, row.monthKey));

    const adjustmentBonus = activeAdjustments
      .filter((a) => isBonusType(a.type))
      .reduce((sum, a) => sum + a.amountInr, 0);
    const adjustmentOther = activeAdjustments
      .filter((a) => isOtherType(a.type))
      .reduce((sum, a) => sum + a.amountInr, 0);
    const adjustmentFixedPay = activeAdjustments
      .filter((a) => isFixedType(a.type))
      .reduce((sum, a) => sum + a.amountInr, 0);

    const recurringCountDelta = adjustments
      .filter((a) => isRecurringAdjustment(a) && appliesInMonth(a, row.monthKey))
      .reduce((sum, a) => sum + (a.compensationCountImpact ?? 0), 0);
    const oneTimeCountDelta = adjustments
      .filter((a) => !isRecurringAdjustment(a) && a.monthKey === row.monthKey)
      .reduce((sum, a) => sum + (a.compensationCountImpact ?? 0), 0);
    const compensationCountDelta = recurringCountDelta + oneTimeCountDelta;

    const oneTimeReasons: CompensationForecastNoteItem[] = [];
    const joinMonthReasons: CompensationForecastNoteItem[] = [];
    const recurringReasons: CompensationForecastNoteItem[] = [];

    monthAdjustments
      .filter((a) => !isRecurringAdjustment(a))
      .forEach((a) => oneTimeReasons.push({ adjId: a.id, label: formatReason(a) }));

    monthAdjustments
      .filter((a) => isRecurringAdjustment(a))
      .forEach((a) => {
        joinMonthReasons.push({
          adjId: a.id,
          label: `${formatReason(a)} · Carries forward from this month`,
        });
      });

    adjustments
      .filter(
        (a) =>
          isRecurringAdjustment(a) &&
          a.monthKey < row.monthKey &&
          appliesInMonth(a, row.monthKey),
      )
      .forEach((a) => {
        const startLabel =
          baseRows.find((baseRow) => baseRow.monthKey === a.monthKey)?.monthLabel ?? a.monthKey;
        const employeePart = a.employeeName ? ` (${a.employeeName})` : '';
        recurringReasons.push({
          adjId: a.id,
          label: `Recurring ${typeLabel(a.type)}${employeePart}: ${a.amountInr >= 0 ? '+' : '-'}INR ${Math.abs(a.amountInr).toLocaleString('en-IN')}/mo (from ${startLabel})`,
        });
      });

    const increaseReasons = [
      ...oneTimeReasons.map((n) => n.label),
      ...joinMonthReasons.map((n) => n.label),
      ...recurringReasons.map((n) => n.label),
    ];

    const fixedPay = row.fixedPay + adjustmentFixedPay;
    const bonusVariablePay = row.bonusVariablePay + adjustmentBonus;
    const other = row.other + adjustmentOther;

    return {
      ...row,
      compensationCount: Math.max(0, row.compensationCount + compensationCountDelta),
      fixedPay,
      bonusVariablePay,
      other,
      adjustmentFixedPay,
      adjustmentBonus,
      adjustmentOther,
      compensationCountDelta,
      estimatedAmount: fixedPay + bonusVariablePay + other,
      increaseReasons,
      oneTimeReasons,
      joinMonthReasons,
      recurringReasons,
    };
  });
}

export function compensationAdjustmentsStorageKey(session: AppSession) {
  const branch = session.branchId ?? 'org';
  return `hrms-compensation-adjustments-${session.organization.id}-${branch}`;
}

export type OrgLoan = {
  id: string;
  employeeId: string;
  name: string;
  loanAmount: number;
  outstandingAmount: number;
  disbursalMode: string;
  emiAmount: number;
  remainingEmiTerms: number;
  emiDeductionStarts: string;
  status: 'Ongoing' | 'Cleared' | 'Requested';
  category: string;
};

export function getOrgLoansMock(
  people: Array<{ id: string; firstName: string; lastName: string }>,
): OrgLoan[] {
  if (people.length === 0) return [];
  const templates: Array<Omit<OrgLoan, 'id' | 'employeeId' | 'name'>> = [
    {
      loanAmount: 120000,
      outstandingAmount: 72000,
      disbursalMode: 'Bank Transfer',
      emiAmount: 8000,
      remainingEmiTerms: 9,
      emiDeductionStarts: '2026-02-01',
      status: 'Ongoing',
      category: 'Personal',
    },
    {
      loanAmount: 75000,
      outstandingAmount: 0,
      disbursalMode: 'Bank Transfer',
      emiAmount: 6250,
      remainingEmiTerms: 0,
      emiDeductionStarts: '2025-04-01',
      status: 'Cleared',
      category: 'Medical',
    },
    {
      loanAmount: 50000,
      outstandingAmount: 50000,
      disbursalMode: 'Cheque',
      emiAmount: 5000,
      remainingEmiTerms: 10,
      emiDeductionStarts: '2026-08-01',
      status: 'Requested',
      category: 'Education',
    },
  ];
  return templates.map((t, i) => {
    const person = people[i % people.length]!;
    return {
      id: `loan-${person.id}-${i}`,
      employeeId: person.id,
      name: fullName(person.firstName, person.lastName),
      ...t,
    };
  });
}

export function getLoanSummary(loans: OrgLoan[]) {
  const ongoing = loans.filter((l) => l.status === 'Ongoing');
  const outstanding = ongoing.reduce((a, l) => a + l.outstandingAmount, 0);
  const emi = ongoing.reduce((a, l) => a + l.emiAmount, 0);
  const issued = loans
    .filter((l) => l.status !== 'Requested')
    .reduce((a, l) => a + l.loanAmount, 0);
  return {
    outstandingPrincipal: outstanding,
    totalOngoingEmi: emi,
    ongoingCount: ongoing.length,
    totalIssuedCount: loans.filter((l) => l.status !== 'Requested').length,
    totalLoanAmountIssued: issued,
  };
}

export type SalaryTimelineEntry = {
  id: string;
  effectiveDate: string;
  effectiveLabel: string;
  isCurrent: boolean;
  regularAnnual: number;
  otherAnnual: number;
  /** Monthly PF or ESI amount shown under Other */
  otherMonthly: number;
  otherLabel: string;
  bonus: number;
  totalAnnual: number;
  monthly: number;
  pfEmployerMonthly: number;
  bonusNote?: string;
  bonusType?: string;
  bonusStatus?: string;
  bonusDue?: string;
  note?: string;
};

function resolveStatutoryOther({
  totalAnnual,
  structurePresetId,
  employmentType,
  compensation,
  deductions,
}: {
  totalAnnual: number;
  structurePresetId?: string;
  employmentType?: Employee['employmentType'];
  compensation: ReturnType<typeof getEmployeeCompensation>;
  deductions: ReturnType<typeof getDeductions>;
}) {
  const monthlyGross = Math.round(totalAnnual / 12);
  const preset = getSalaryStructurePreset(
    structurePresetId || compensation?.structurePresetId || 'general-pf-insurance',
  );
  const isIntern =
    preset.stipendOnly ||
    employmentType === 'Intern';
  const isConsultant =
    preset.consultantFlatDeduction ||
    /consultant/i.test(employmentType || '') ||
    /consultant/i.test(preset.name || '');

  // Interns: full CTC as regular — no cuttings (same as create-employee last step).
  if (isIntern) {
    return {
      otherAnnual: 0,
      otherMonthly: 0,
      otherLabel: '',
      pfEmployerMonthly: 0,
    };
  }

  // Consultants: flat 10% deduction of gross (no PF / ESI).
  if (isConsultant) {
    const consultantMonthly = Math.round(monthlyGross * 0.1);
    return {
      otherAnnual: consultantMonthly * 12,
      otherMonthly: consultantMonthly,
      otherLabel: 'Consultant Deduction / Month',
      pfEmployerMonthly: 0,
    };
  }

  const pfFromDeduction = deductions.find((d) => /pf/i.test(d.title))?.amount ?? 0;
  const esiFromDeduction = deductions.find((d) => /esi/i.test(d.title))?.amount ?? 0;

  let pfMonthly = 0;
  if (compensation?.pfEligible || pfFromDeduction > 0) {
    if (compensation && compensation.pfMonthly > 0) pfMonthly = compensation.pfMonthly;
    else if (compensation?.pfCalculationMode === 'fixed') {
      pfMonthly = compensation.pfFixedAmount || 1800;
    } else if (pfFromDeduction > 0) {
      pfMonthly = pfFromDeduction;
    } else if (compensation?.pfEligible) {
      // Statutory formula fallback: ~12% of basic (~40% of gross), capped at ₹1,800.
      pfMonthly = Math.min(1800, Math.round(monthlyGross * 0.4 * 0.12));
    }
  }

  const esiLimit = getSalaryPreviewDefaults().copy.esiMonthlyWageLimit || 21000;
  const inEsiWageBand = isEsiEligibleForMonthlyWage(monthlyGross, esiLimit);
  const esiEligible =
    (compensation?.esiEligible ?? inEsiWageBand) && inEsiWageBand;
  let esiMonthly = 0;
  if (esiEligible) {
    if (esiFromDeduction > 0) {
      esiMonthly = esiFromDeduction;
    } else {
      const percent = payGroupsCopy.contributions.defaultEmployeePercent || 0.75;
      esiMonthly = Math.round((monthlyGross * percent) / 100);
    }
  }

  const otherMonthly = pfMonthly + esiMonthly;
  if (otherMonthly <= 0) {
    return {
      otherAnnual: 0,
      otherMonthly: 0,
      otherLabel: '',
      pfEmployerMonthly: 0,
    };
  }

  const otherLabel =
    pfMonthly > 0 && esiMonthly > 0
      ? 'PF + ESI / Month'
      : pfMonthly > 0
        ? 'PF Employee / Month'
        : 'ESI Employee / Month';

  return {
    otherAnnual: otherMonthly * 12,
    otherMonthly,
    otherLabel,
    pfEmployerMonthly: pfMonthly,
  };
}

export function getMyPayTimeline(employee: Employee): {
  currentCompensation: number;
  payCycle: string;
  entries: SalaryTimelineEntry[];
} {
  const compensation = getEmployeeCompensation(employee.id);
  const revisions = getSalaryRevisions(employee.id);
  const bonuses = getBonuses(employee.id);
  const deductions = getDeductions(employee.id);
  const fallbackAnnual = resolveEmployeeAnnualCtc(employee);

  const resolveBonusForRevision = (revisionDate: string) => {
    // Offer bonus baked into CTC (from onboarding compensation).
    const offerAmount =
      compensation?.bonusIncluded && compensation.bonusAnnual > 0
        ? compensation.bonusAnnual
        : 0;
    const offerTitle = offerAmount > 0 ? 'Offer Bonus' : '';

    // Finance-tab bonuses always reflect on My Pay once added.
    // New rows are restricted to future dates in the Add Bonus modal.
    const financeRows = bonuses
      .filter((b) => b.amount > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
    const financeAmount = financeRows.reduce((sum, b) => sum + b.amount, 0);
    const financeTitle = financeRows.map((b) => b.title).filter(Boolean).join(', ');
    const financeDue = financeRows.find((b) => b.date >= appToday)?.date
      ?? financeRows[financeRows.length - 1]?.date
      ?? revisionDate;

    const amount = offerAmount + financeAmount;
    const title = [offerTitle, financeTitle].filter(Boolean).join(' · ') || 'Bonus';
    return {
      amount,
      title,
      due: amount > 0 ? financeDue : undefined,
      /** Amount that is part of CTC (reduces Regular). Finance-tab bonuses are additive. */
      ctcIncludedAmount: offerAmount,
      type: financeRows[0]?.title || (offerAmount > 0 ? 'Fixed' : undefined),
      status:
        amount > 0
          ? financeRows.some((b) => b.date > appToday)
            ? 'Scheduled'
            : financeRows.some((b) => b.date === appToday)
              ? 'Due'
              : offerAmount > 0
                ? 'Pending'
                : 'Paid'
          : undefined,
    };
  };

  const buildEntry = ({
    id,
    effectiveDate,
    total,
    isCurrent,
    bonusAnnual,
    bonusTitle,
    bonusDue,
    bonusType,
    bonusStatus,
    ctcIncludedBonus,
    note,
  }: {
    id: string;
    effectiveDate: string;
    total: number;
    isCurrent: boolean;
    bonusAnnual: number;
    bonusTitle: string;
    bonusDue?: string;
    bonusType?: string;
    bonusStatus?: string;
    ctcIncludedBonus: number;
    note?: string;
  }): SalaryTimelineEntry => {
    const statutory = resolveStatutoryOther({
      totalAnnual: total,
      structurePresetId: compensation?.structurePresetId,
      employmentType: employee.employmentType,
      compensation,
      deductions,
    });
    const financeBonus = Math.max(0, bonusAnnual - ctcIncludedBonus);
    const regular = Math.max(0, total - ctcIncludedBonus - statutory.otherAnnual);
    return {
      id,
      effectiveDate,
      effectiveLabel: formatDate(effectiveDate),
      isCurrent,
      regularAnnual: regular,
      otherAnnual: statutory.otherAnnual,
      otherMonthly: statutory.otherMonthly,
      otherLabel: statutory.otherLabel,
      bonus: bonusAnnual,
      // Regular + Other + Bonus = Total (Finance bonuses sit on top of CTC).
      totalAnnual: total + financeBonus,
      monthly: Math.round(total / 12),
      pfEmployerMonthly: statutory.pfEmployerMonthly,
      bonusNote: bonusAnnual > 0 ? bonusTitle || 'Bonus' : undefined,
      bonusType: bonusAnnual > 0 ? bonusType || 'Fixed' : undefined,
      bonusStatus: bonusAnnual > 0 ? bonusStatus : undefined,
      bonusDue: bonusAnnual > 0 ? bonusDue || effectiveDate : undefined,
      note,
    };
  };

  let entries: SalaryTimelineEntry[] = [];

  if (revisions.length > 0) {
    entries = revisions.map((revision, idx) => {
      const total = revision.ctc;
      const bonus = resolveBonusForRevision(revision.effectiveDate);
      return buildEntry({
        id: revision.id || `rev-${employee.id}-${idx}`,
        effectiveDate: revision.effectiveDate,
        total,
        isCurrent: idx === 0,
        bonusAnnual: bonus.amount,
        bonusTitle: bonus.title,
        bonusDue: bonus.due,
        bonusType: bonus.type,
        bonusStatus: bonus.status,
        ctcIncludedBonus: bonus.ctcIncludedAmount,
        note:
          idx === 0
            ? compensation?.structureName
              ? `Current structure: ${compensation.structureName}`
              : 'Current compensation from Finance profile.'
            : undefined,
      });
    });
  } else {
    const total = fallbackAnnual;
    const bonus = resolveBonusForRevision(employee.joiningDate || appToday);
    entries = [
      buildEntry({
        id: `rev-${employee.id}-current`,
        effectiveDate: employee.joiningDate || appToday,
        total,
        isCurrent: true,
        bonusAnnual: bonus.amount,
        bonusTitle: bonus.title,
        bonusDue: bonus.due,
        bonusType: bonus.type,
        bonusStatus: bonus.status,
        ctcIncludedBonus: bonus.ctcIncludedAmount,
        note: compensation?.structureName
          ? `Current structure: ${compensation.structureName}`
          : 'Current compensation structure.',
      }),
    ];
  }

  return {
    currentCompensation: entries[0]?.totalAnnual ?? fallbackAnnual,
    payCycle: 'Monthly',
    entries,
  };
}

export type TaxDeclarationRow = {
  id: string;
  declarations: string;
  numberOfDeclarations: number;
  amountDeclared: number;
  proofSubmitted: number;
  amountRejected: number;
  amountAccepted: number;
};

export function getTaxDeclarationMock(employee: Employee) {
  const annual = getMyPayTimeline(employee).currentCompensation;
  const netTaxable = Math.max(0, annual - 75000);
  const rows: TaxDeclarationRow[] = [
    {
      id: 'd1',
      declarations: '1.5 Lac Deductions',
      numberOfDeclarations: 2,
      amountDeclared: 75000,
      proofSubmitted: 1,
      amountRejected: 0,
      amountAccepted: 50000,
    },
    {
      id: 'd2',
      declarations: 'Other Deductions',
      numberOfDeclarations: 1,
      amountDeclared: 25000,
      proofSubmitted: 0,
      amountRejected: 0,
      amountAccepted: 0,
    },
    {
      id: 'd3',
      declarations: 'Tax Saving Allowances',
      numberOfDeclarations: 0,
      amountDeclared: 0,
      proofSubmitted: 0,
      amountRejected: 0,
      amountAccepted: 0,
    },
    {
      id: 'd4',
      declarations: 'House Property',
      numberOfDeclarations: 0,
      amountDeclared: 0,
      proofSubmitted: 0,
      amountRejected: 0,
      amountAccepted: 0,
    },
    {
      id: 'd5',
      declarations: 'Income & TDS/TCS From Other Sources',
      numberOfDeclarations: 0,
      amountDeclared: 0,
      proofSubmitted: 0,
      amountRejected: 0,
      amountAccepted: 0,
    },
  ];
  const months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  const monthlyTax = months.map((m, i) => ({
    month: m,
    amount: i < 3 ? Math.round((netTaxable * 0.05) / 12) : 0,
  }));
  const taxPaid = monthlyTax.reduce((a, m) => a + m.amount, 0);
  return {
    financialYear: 'APR 2026 - MAR 2027',
    regime: 'New Tax Regime',
    declarationWindow: 'Open',
    currentWindowEnds: '31 Jul 2026',
    monthlyWindowEnds: '10th of every month',
    netTaxableIncome: netTaxable,
    totalTaxPayable: taxPaid,
    taxAlreadyPaid: taxPaid,
    remainingTax: 0,
    rows,
    monthlyTax,
  };
}

export type PayGroupPayScheduleConfig = {
  runningPayrollSince: string;
  payScheduleEndDate: string;
  payDaysInMonth: string;
  weeklyOffsPaid: boolean;
  holidaysPaid: boolean;
  annualRemuneration: boolean;
  monthlyRemuneration: boolean;
  dailyRemuneration: boolean;
  hourlyRemuneration: boolean;
  lopDeduction: string;
  pieceRemuneration: boolean;
  lastPayrollRunTill: string;
  attendanceCutoffDifferent: boolean;
  newCycleEndDate: string;
};

export type PfCalculationMode = 'formula' | 'fixed';

export type PayGroupContributionsConfig = {
  pf: {
    enabled: boolean;
    calculationMode: PfCalculationMode;
    fixedAmount: number;
    overridden: boolean;
  };
  esi: {
    enabled: boolean;
    employeePercent: number;
    employerPercent: number;
  };
};

export type PayGroupConfig = {
  paySchedule: PayGroupPayScheduleConfig;
  contributions: PayGroupContributionsConfig;
  salaryStructures: { rangeBased: boolean; custom: boolean };
  taxesDeductions: { itDeclarations: boolean; taxRegimeChanges: boolean; professionalTax: boolean };
  filingDetails: { it: boolean; pf: boolean; esi: boolean; pt: boolean };
};

export type PayGroup = {
  id: string;
  name: string;
  legalEntity: string;
  country: string;
  payCycle: string;
  employeeIds: string[];
  isDefault?: boolean;
  lastPayrollRunLabel: string;
  payrollProvider: string;
  currency: string;
  config: PayGroupConfig;
};

function defaultPayGroupConfig(): PayGroupConfig {
  const d = payGroupDefaults;
  const c = payGroupsCopy.contributions;
  return {
    paySchedule: { ...d.paySchedule },
    contributions: {
      pf: {
        enabled: d.contributions.pfEnabled,
        calculationMode: d.contributions.pfCalculationMode,
        fixedAmount: c.defaultFixedAmount,
        overridden: false,
      },
      esi: {
        enabled: d.contributions.esiEnabled,
        employeePercent: c.defaultEmployeePercent,
        employerPercent: c.defaultEmployerPercent,
      },
    },
    salaryStructures: { ...d.salaryStructures },
    taxesDeductions: { ...d.taxesDeductions },
    filingDetails: { ...d.filingDetails },
  };
}

export function payGroupsStorageKey(session: AppSession) {
  const branch = session.branchId ?? 'org';
  return `hrms-pay-groups-${session.organization.id}-${branch}`;
}

function normalizePayGroupConfig(config?: Partial<PayGroupConfig>): PayGroupConfig {
  const defaults = defaultPayGroupConfig();
  const legacy = config?.paySchedule as PayGroupPayScheduleConfig & {
    startDate?: string;
    payPeriodEnd?: string;
    unitsProductionRemuneration?: boolean;
    fixedAmountRemuneration?: boolean;
  };

  return {
    ...defaults,
    ...config,
    paySchedule: {
      ...defaults.paySchedule,
      ...legacy,
      runningPayrollSince:
        legacy?.runningPayrollSince ?? legacy?.startDate ?? defaults.paySchedule.runningPayrollSince,
      payScheduleEndDate:
        legacy?.payScheduleEndDate ?? legacy?.payPeriodEnd ?? defaults.paySchedule.payScheduleEndDate,
      pieceRemuneration:
        legacy?.pieceRemuneration ??
        legacy?.unitsProductionRemuneration ??
        defaults.paySchedule.pieceRemuneration,
    },
    contributions: normalizeContributions(config?.contributions),
    salaryStructures: { ...defaults.salaryStructures, ...config?.salaryStructures },
    taxesDeductions: { ...defaults.taxesDeductions, ...config?.taxesDeductions },
    filingDetails: { ...defaults.filingDetails, ...config?.filingDetails },
  };
}

function normalizeContributions(
  contributions?: Partial<PayGroupContributionsConfig> | { pf?: boolean; esi?: boolean; lwf?: boolean },
): PayGroupContributionsConfig {
  const defaults = defaultPayGroupConfig().contributions;
  if (!contributions) return defaults;

  const legacy = contributions as {
    pf?: boolean | PayGroupContributionsConfig['pf'];
    esi?: boolean | PayGroupContributionsConfig['esi'];
  };

  return {
    pf:
      typeof legacy.pf === 'boolean'
        ? { ...defaults.pf, enabled: legacy.pf }
        : { ...defaults.pf, ...legacy.pf },
    esi:
      typeof legacy.esi === 'boolean'
        ? { ...defaults.esi, enabled: legacy.esi }
        : {
            enabled: legacy.esi?.enabled ?? defaults.esi.enabled,
            employeePercent: legacy.esi?.employeePercent ?? defaults.esi.employeePercent,
            employerPercent: legacy.esi?.employerPercent ?? defaults.esi.employerPercent,
          },
  };
}

function normalizePayGroup(group: PayGroup): PayGroup {
  return {
    ...group,
    config: normalizePayGroupConfig(group.config),
  };
}

function buildDefaultPayGroups(session: AppSession): PayGroup[] {
  const org = getOrganizationById(session.organization.id) ?? session.organization;
  const employees = getVisibleEmployees(session);
  const cycles = getPayrollCycles();
  const groupDefaults = payGroupDefaults.group;
  const lastReleased =
    [...cycles].reverse().find((cycle) => cycle.status === 'completed') ?? cycles[cycles.length - 2];
  const lastLabel = lastReleased
    ? `${groupDefaults.lastRunPrefix}${lastReleased.label}`
    : '—';

  return [
    {
      id: 'pay-group-default',
      name: groupDefaults.defaultName,
      legalEntity: org.legalName,
      country: org.country?.slice(0, 2).toUpperCase() || groupDefaults.defaultCountry,
      payCycle: groupDefaults.payCycle,
      employeeIds: employees.map((employee) => employee.id),
      isDefault: true,
      lastPayrollRunLabel: lastLabel,
      payrollProvider: groupDefaults.payrollProvider,
      currency: groupDefaults.currency,
      config: defaultPayGroupConfig(),
    },
  ];
}

export function readPayGroups(session: AppSession): PayGroup[] {
  const key = payGroupsStorageKey(session);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return buildDefaultPayGroups(session);
    const parsed = JSON.parse(raw) as PayGroup[];
    return parsed.length > 0 ? parsed.map(normalizePayGroup) : buildDefaultPayGroups(session);
  } catch {
    return buildDefaultPayGroups(session);
  }
}

export function writePayGroups(session: AppSession, groups: PayGroup[]) {
  try {
    localStorage.setItem(payGroupsStorageKey(session), JSON.stringify(groups));
  } catch {
    /* ignore */
  }
}

export function getEmployeePayGroupMap(groups: PayGroup[]) {
  const map = new Map<string, string>();
  for (const group of groups) {
    for (const employeeId of group.employeeIds) {
      map.set(employeeId, group.id);
    }
  }
  return map;
}

export function normalizePayGroupAssignments(groups: PayGroup[], groupId: string, employeeIds: string[]) {
  const selected = new Set(employeeIds);
  return groups.map((group) => {
    if (group.id === groupId) {
      return { ...group, employeeIds: [...selected] };
    }
    return {
      ...group,
      employeeIds: group.employeeIds.filter((id) => !selected.has(id)),
    };
  });
}

export function createPayGroup(
  session: AppSession,
  input: {
    name: string;
    legalEntity: string;
    country: string;
    payCycle: string;
    employeeIds: string[];
  },
): PayGroup[] {
  const existing = readPayGroups(session);
  const cycles = getPayrollCycles();
  const lastReleased =
    [...cycles].reverse().find((cycle) => cycle.status === 'completed') ?? cycles[cycles.length - 2];
  const groupDefaults = payGroupDefaults.group;
  const nextGroup: PayGroup = {
    id: `pay-group-${Date.now()}`,
    name: input.name.trim(),
    legalEntity: input.legalEntity.trim(),
    country: input.country.trim(),
    payCycle: input.payCycle,
    employeeIds: input.employeeIds,
    lastPayrollRunLabel: lastReleased
      ? `${groupDefaults.notRunPrefix}${lastReleased.label}`
      : '—',
    payrollProvider: groupDefaults.payrollProvider,
    currency: groupDefaults.currency,
    config: defaultPayGroupConfig(),
  };
  const updated = normalizePayGroupAssignments([...existing, nextGroup], nextGroup.id, input.employeeIds);
  writePayGroups(session, updated);
  return updated;
}

export function updatePayGroupEmployees(
  session: AppSession,
  groupId: string,
  employeeIds: string[],
): PayGroup[] {
  const existing = readPayGroups(session);
  const updated = normalizePayGroupAssignments(existing, groupId, employeeIds);
  writePayGroups(session, updated);
  return updated;
}

export function updatePayGroup(
  session: AppSession,
  groupId: string,
  patch: Partial<Pick<PayGroup, 'name' | 'legalEntity' | 'country' | 'payCycle' | 'config'>>,
): PayGroup[] {
  const existing = readPayGroups(session);
  const updated = existing.map((group) =>
    group.id === groupId ? { ...group, ...patch, config: patch.config ?? group.config } : group,
  );
  writePayGroups(session, updated);
  return updated;
}
