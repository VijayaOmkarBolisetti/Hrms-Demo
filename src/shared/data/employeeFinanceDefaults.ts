import type {
  BonusItem,
  DeductionItem,
  Employee,
  MonthlySalaryItem,
  SalaryRevision,
} from '@/shared/types';
import { appToday } from './dashboard';

function digitsFromId(id: string, len: number) {
  const n = id.replace(/\D/g, '') || '1000';
  return n.padStart(len, '0').slice(-len);
}

/** Same seed CTC used by My Pay / payslips when no Finance-tab rows exist yet. */
export function seedMonthlyCtc(employee: Employee): number {
  const seed = Number(digitsFromId(employee.id + employee.employeeId, 5));
  return 28000 + (seed % 22000);
}

export function seedAnnualCtc(employee: Employee): number {
  return seedMonthlyCtc(employee) * 12;
}

export function synthesizeSalaryRevisions(employee: Employee): SalaryRevision[] {
  const annual = seedAnnualCtc(employee);
  const effectiveDate = employee.joiningDate || appToday;
  return [
    {
      id: `${employee.id}-rev-seed`,
      effectiveDate,
      ctc: annual,
      currency: 'INR',
    },
  ];
}

export function synthesizeMonthlySalary(employee: Employee): MonthlySalaryItem[] {
  const monthly = seedMonthlyCtc(employee);
  const month = (employee.joiningDate || appToday).slice(0, 7);
  return [
    {
      id: `${employee.id}-ms-seed`,
      month,
      amount: monthly,
      currency: 'INR',
      status: 'Paid',
    },
  ];
}

export function synthesizeBonuses(employee: Employee): BonusItem[] {
  const annual = seedAnnualCtc(employee);
  const amount = Math.round(annual * 0.07);
  return [
    {
      id: `${employee.id}-bon-seed`,
      title: 'Performance Bonus',
      amount,
      currency: 'INR',
      date: employee.joiningDate || appToday,
    },
  ];
}

export function synthesizeDeductions(employee: Employee): DeductionItem[] {
  const basic = Math.round(seedMonthlyCtc(employee) * 0.47);
  const pf = Math.min(1800, Math.round(basic * 0.12));
  const startDate = employee.joiningDate || appToday;
  return [
    {
      id: `${employee.id}-ded-pf`,
      title: 'PF Employee',
      amount: pf,
      currency: 'INR',
      type: 'Statutory',
      status: 'Active',
      startDate,
    },
    {
      id: `${employee.id}-ded-pt`,
      title: 'Professional Tax',
      amount: 200,
      currency: 'INR',
      type: 'Statutory',
      status: 'Active',
      startDate,
    },
  ];
}
