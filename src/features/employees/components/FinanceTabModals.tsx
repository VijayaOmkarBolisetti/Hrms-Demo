import { useEffect, useState } from 'react';
import { addDays, format, parseISO } from 'date-fns';
import { Button, DatePicker, Input, Modal, Select } from '@/components/ui';
import type {
  BankDetails,
  BonusItem,
  DeductionItem,
  Employee,
  MonthlySalaryItem,
  SalaryRevision,
} from '@/shared/types';
import { appToday } from '@/shared/data';

const deductionTypeOptions = [
  { label: 'Statutory', value: 'Statutory' },
  { label: 'Benefit', value: 'Benefit' },
  { label: 'Loan', value: 'Loan' },
  { label: 'Other', value: 'Other' },
];

export function EditBankDetailsModal({
  open,
  onClose,
  bank,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  bank: BankDetails;
  onSave: (next: BankDetails) => void;
}) {
  const [draft, setDraft] = useState(bank);

  useEffect(() => {
    if (open) setDraft(bank);
  }, [open, bank]);

  const set =
    (key: keyof BankDetails) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setDraft((prev) => ({ ...prev, [key]: e.target.value }));

  const canSave =
    Boolean(draft.bankName.trim()) &&
    Boolean(draft.accountNumber.trim()) &&
    Boolean(draft.accountHolder.trim()) &&
    Boolean(draft.ifsc.trim());

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Bank Details"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!canSave}
            onClick={() => {
              onSave(draft);
              onClose();
            }}
          >
            Update Details
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Bank Name*" value={draft.bankName} onChange={set('bankName')} />
        <Input
          label="Account Number*"
          value={draft.accountNumber}
          onChange={set('accountNumber')}
        />
        <Input
          label="Name On Account*"
          value={draft.accountHolder}
          onChange={set('accountHolder')}
        />
        <Input label="IFSC Code*" value={draft.ifsc} onChange={set('ifsc')} />
        <Input
          label="PF Number"
          value={draft.pfNumber || ''}
          onChange={set('pfNumber')}
        />
        <Input label="UAN" value={draft.uan || ''} onChange={set('uan')} />
      </div>
    </Modal>
  );
}

export function AddSalaryRevisionModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (item: Omit<SalaryRevision, 'id'> & {
    netSalary?: number;
    fixedPay?: number;
    hra?: number;
    specialAllowance?: number;
    variablePay?: number;
  }) => void;
}) {
  const [effectiveDate, setEffectiveDate] = useState('');
  const [ctc, setCtc] = useState('');
  const [netSalary, setNetSalary] = useState('');
  const [fixedPay, setFixedPay] = useState('');
  const [hra, setHra] = useState('');
  const [specialAllowance, setSpecialAllowance] = useState('');
  const [variablePay, setVariablePay] = useState('');

  useEffect(() => {
    if (!open) return;
    setEffectiveDate('');
    setCtc('');
    setNetSalary('');
    setFixedPay('');
    setHra('');
    setSpecialAllowance('');
    setVariablePay('');
  }, [open]);

  const canSave = Boolean(effectiveDate) && Number(ctc) > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Salary Revision"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!canSave}
            onClick={() => {
              onSave({
                effectiveDate,
                ctc: Number(ctc),
                currency: 'INR',
                netSalary: Number(netSalary) || undefined,
                fixedPay: Number(fixedPay) || undefined,
                hra: Number(hra) || undefined,
                specialAllowance: Number(specialAllowance) || undefined,
                variablePay: Number(variablePay) || undefined,
              });
              onClose();
            }}
          >
            Save Changes
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <DatePicker
          label="Effective Date*"
          value={effectiveDate}
          onChange={(e) => setEffectiveDate(e.target.value)}
        />
        <Input
          label="CTC*"
          type="number"
          placeholder="Enter CTC"
          value={ctc}
          onChange={(e) => setCtc(e.target.value)}
        />
        <Input
          label="Net Salary"
          type="number"
          placeholder="Enter net salary"
          value={netSalary}
          onChange={(e) => setNetSalary(e.target.value)}
        />
        <Input
          label="Fixed Pay"
          type="number"
          placeholder="Enter fixed pay"
          value={fixedPay}
          onChange={(e) => setFixedPay(e.target.value)}
        />
        <Input
          label="HRA"
          type="number"
          placeholder="Enter HRA"
          value={hra}
          onChange={(e) => setHra(e.target.value)}
        />
        <Input
          label="Special Allowance"
          type="number"
          placeholder="Enter special allowance"
          value={specialAllowance}
          onChange={(e) => setSpecialAllowance(e.target.value)}
        />
        <div className="sm:col-span-2">
          <Input
            label="Variable Pay"
            type="number"
            placeholder="Enter variable pay"
            value={variablePay}
            onChange={(e) => setVariablePay(e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}

export function AddMonthlySalaryModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (item: Omit<MonthlySalaryItem, 'id'>) => void;
}) {
  const [date, setDate] = useState('');
  const [salary, setSalary] = useState('');

  useEffect(() => {
    if (!open) return;
    setDate('');
    setSalary('');
  }, [open]);

  const canSave = Boolean(date) && Number(salary) > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Monthly Salary"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!canSave}
            onClick={() => {
              onSave({
                month: date.slice(0, 7) || date,
                amount: Number(salary),
                currency: 'INR',
                status: 'Scheduled',
              });
              onClose();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <DatePicker label="Date*" value={date} onChange={(e) => setDate(e.target.value)} />
        <Input
          label="Salary*"
          type="number"
          placeholder="Enter amount"
          value={salary}
          onChange={(e) => setSalary(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export function AddBonusModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (item: Omit<BonusItem, 'id'>) => void;
}) {
  const minDate = format(addDays(parseISO(appToday), 1), 'yyyy-MM-dd');
  const [date, setDate] = useState('');
  const [amount, setAmount] = useState('');
  const [bonusType, setBonusType] = useState('');

  useEffect(() => {
    if (!open) return;
    setDate('');
    setAmount('');
    setBonusType('');
  }, [open]);

  const dateOk = Boolean(date) && date >= minDate;
  const canSave = dateOk && Number(amount) > 0 && Boolean(bonusType.trim());

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Bonus"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!canSave}
            onClick={() => {
              if (!dateOk) return;
              onSave({
                date,
                amount: Number(amount),
                currency: 'INR',
                title: bonusType.trim(),
              });
              onClose();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <DatePicker
          label="Date*"
          value={date}
          min={minDate}
          onChange={(e) => setDate(e.target.value)}
          helper="Bonus date must be in the future (past dates are not allowed)."
          error={date && !dateOk ? 'Select a future date only.' : undefined}
        />
        <Input
          label="Amount*"
          type="number"
          placeholder="Enter amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input
          label="Bonus Type*"
          placeholder="Enter bonus type"
          value={bonusType}
          onChange={(e) => setBonusType(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export function AddDeductionModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  employee: Employee;
  onSave: (item: Omit<DeductionItem, 'id'>) => void;
}) {
  const [type, setType] = useState('Statutory');
  const [amount, setAmount] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (!open) return;
    setType('Statutory');
    setAmount('');
    setEffectiveFrom('');
    setRemarks('');
  }, [open]);

  const canSave = Boolean(type) && Number(amount) > 0 && Boolean(effectiveFrom);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Deduction"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!canSave}
            onClick={() => {
              onSave({
                title: remarks.trim() || type,
                amount: Number(amount),
                currency: 'INR',
                type,
                status: 'Active',
                startDate: effectiveFrom,
              });
              onClose();
            }}
          >
            Add
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Select
          label="Deduction Type"
          options={deductionTypeOptions}
          value={type}
          onChange={(e) => setType(e.target.value)}
        />
        <Input
          label="Amount (INR)"
          type="number"
          placeholder="e.g. 5000"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <DatePicker
          label="Effective From"
          value={effectiveFrom}
          onChange={(e) => setEffectiveFrom(e.target.value)}
        />
        <Input
          label="Remarks (optional)"
          placeholder="Optional note"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </div>
    </Modal>
  );
}
