import { useMemo, useState } from 'react';
import {
  Button,
  DatePicker,
  Modal,
  Select,
} from '@/components/ui';
import {
  getProjectManagerOptions,
  employees,
  projectAddTeamModalCopy,
  useSession,
  type ProjectTeamMember,
} from '@/shared/data';
import { formatDate, fullName } from '@/shared/utils/cn';
import type { Project } from '@/shared/types';

export function AddTeamMemberModal({
  open,
  onClose,
  project,
  existingIds,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  project: Project;
  existingIds: string[];
  onAdd: (member: ProjectTeamMember) => void;
}) {
  const { session } = useSession();
  const copy = projectAddTeamModalCopy;
  const [employeeId, setEmployeeId] = useState('');
  const [onBoardDate, setOnBoardDate] = useState(project.startDate ?? '');
  const [allocation, setAllocation] = useState(copy.defaultAllocation);
  const [error, setError] = useState('');

  const employeeOptions = useMemo(() => {
    const taken = new Set(existingIds);
    return getProjectManagerOptions(session).filter((o) => !taken.has(o.value));
  }, [session, existingIds]);

  const reset = () => {
    setEmployeeId('');
    setOnBoardDate(project.startDate ?? '');
    setAllocation(copy.defaultAllocation);
    setError('');
    onClose();
  };

  const submit = () => {
    const emp = employees.find((e) => e.id === employeeId);
    if (!emp || !onBoardDate) {
      setError('Please select an employee and on-board date.');
      return;
    }
    const name = fullName(emp.firstName, emp.lastName);
    onAdd({
      employeeId: emp.id,
      employeeCode: emp.employeeId,
      name,
      email: emp.workEmail || emp.email,
      onBoardDate,
      exitDate: '',
      status: 'Active',
      allocationPct: allocation,
      ctc: 0,
      ctp: 0,
      expectedHours: 0,
      actualHours: 0,
      completionPct: 0,
    });
    reset();
  };

  return (
    <Modal
      open={open}
      onClose={reset}
      title={copy.title}
      description={copy.description}
      size="md"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={reset}>
            {copy.cancelButton}
          </Button>
          <Button onClick={submit}>{copy.submitButton}</Button>
        </div>
      }
    >
      <div className="space-y-4">
        {error && (
          <p className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
            {error}
          </p>
        )}
        <Select
          label={copy.employeeLabel}
          required
          options={employeeOptions}
          placeholder={copy.employeePlaceholder}
          value={employeeId}
          onChange={(e) => {
            setEmployeeId(e.target.value);
            setError('');
          }}
        />
        <DatePicker
          label={copy.onBoardLabel}
          required
          value={onBoardDate}
          helper={`${copy.onBoardHelperPrefix} ${formatDate(project.startDate ?? '')}`}
          onChange={(e) => setOnBoardDate(e.target.value)}
        />
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-medium text-surface-700">
              {copy.allocationLabel}: {allocation}%
            </label>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={allocation}
            onChange={(e) => setAllocation(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-surface-200 accent-[var(--brand-600)]"
          />
        </div>
      </div>
    </Modal>
  );
}
