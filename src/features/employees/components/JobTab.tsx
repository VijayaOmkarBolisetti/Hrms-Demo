import { useMemo, useState } from 'react';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import type { Employee, JobHistoryEntry } from '@/shared/types';
import { getEmployeeById, getJobHistory, useSession } from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';
import { EmptyBlock, InfoField, InfoGrid, ProfileSection } from './ProfileShared';
import { EditJobInfoModal } from './JobTabModals';

function JobFields({ entry }: { entry: JobHistoryEntry }) {
  const joining = entry.exitDate
    ? `${formatDate(entry.dateOfJoining)} (Exit: ${formatDate(entry.exitDate)})`
    : formatDate(entry.dateOfJoining);

  return (
    <InfoGrid cols={3}>
      <InfoField label="Employee Number" value={entry.employeeNumber} />
      <InfoField label="Designation" value={entry.designation} />
      <InfoField label="Department" value={entry.department} />
      <InfoField label="Employee Type" value={entry.employeeType} />
      <InfoField label="Date Of Joining" value={joining} />
      <InfoField label="Reporting Manager" value={entry.reportingManager || 'No Manager'} />
    </InfoGrid>
  );
}

export function JobTab({
  employee,
  onEmployeeChange,
}: {
  employee: Employee;
  onEmployeeChange?: () => void;
}) {
  const { session } = useSession();
  const [editOpen, setEditOpen] = useState(false);
  const [tick, setTick] = useState(0);

  const liveEmployee = useMemo(
    () => getEmployeeById(employee.id) ?? employee,
    [employee, employee.id, tick],
  );

  const canEdit =
    session.isOrgAdmin || session.isBranchAdmin || session.role === 'hr';

  const history = getJobHistory(liveEmployee.id);
  const current =
    history.find((h) => h.isCurrent) ??
    ({
      id: 'derived-current',
      title: 'Current Role',
      employeeNumber: liveEmployee.employeeId,
      designation: liveEmployee.designation,
      department: liveEmployee.department,
      employeeType: liveEmployee.employmentType,
      dateOfJoining: liveEmployee.joiningDate,
      reportingManager: liveEmployee.reportingManager,
      isCurrent: true,
    } satisfies JobHistoryEntry);

  const previous = history.filter((h) => !h.isCurrent && h.id !== current.id);

  const handleSave = () => {
    setTick((n) => n + 1);
    onEmployeeChange?.();
  };

  return (
    <div className="space-y-4">
      <ProfileSection
        title="Current Job Information"
        subtitle="Latest job details and current position"
        onEdit={canEdit ? () => setEditOpen(true) : undefined}
      >
        <JobFields entry={current} />
      </ProfileSection>

      <ProfileSection
        title="Job Timeline"
        subtitle="Job history and timeline information"
      >
        {previous.length === 0 ? (
          <EmptyBlock message="No previous job history." />
        ) : (
          <div className="space-y-3">
            {previous.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-surface-100 p-4"
              >
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-100 text-surface-500">
                    <WorkOutlineIcon className="!text-[18px]" />
                  </span>
                  <p className="text-sm font-semibold text-surface-800">{entry.title}</p>
                </div>
                <JobFields entry={entry} />
              </div>
            ))}
          </div>
        )}
      </ProfileSection>

      <EditJobInfoModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        employee={liveEmployee}
        onSave={handleSave}
      />
    </div>
  );
}
