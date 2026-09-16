import { useEffect, useMemo, useState } from 'react';
import { Button, DatePicker, Input, Modal, Select } from '@/components/ui';
import type { Employee } from '@/shared/types';
import {
  designations,
  getOrgDepartments,
  getEmployeesByOrganization,
  saveEmployeeJobInfo,
  toEmployeeSelectOptions,
} from '@/shared/data';

const employmentTypeOptions = [
  { label: 'Full-time', value: 'Full-time' },
  { label: 'Part-time', value: 'Part-time' },
  { label: 'Contract', value: 'Contract' },
  { label: 'Intern', value: 'Intern' },
];

export function EditJobInfoModal({
  open,
  onClose,
  employee,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  employee: Employee;
  onSave: () => void;
}) {
  const [employeeNumber, setEmployeeNumber] = useState(employee.employeeId);
  const [designation, setDesignation] = useState(employee.designation);
  const [department, setDepartment] = useState(employee.department);
  const [employmentType, setEmploymentType] = useState(employee.employmentType);
  const [joiningDate, setJoiningDate] = useState(employee.joiningDate);
  const [reportingManagerId, setReportingManagerId] = useState(
    employee.reportingManagerId || '',
  );

  const departmentOptions = useMemo(
    () =>
      getOrgDepartments(employee.organizationId)
        .map((d) => ({
          label: d.name,
          value: d.name,
        }))
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })),
    [employee.organizationId],
  );

  const designationOptions = useMemo(
    () =>
      [...designations]
        .map((d) => ({ label: d.title, value: d.title }))
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })),
    [],
  );

  const managerOptions = useMemo(
    () =>
      toEmployeeSelectOptions(getEmployeesByOrganization(employee.organizationId), {
        excludeId: employee.id,
      }),
    [employee.organizationId, employee.id],
  );

  useEffect(() => {
    if (!open) return;
    setEmployeeNumber(employee.employeeId);
    setDesignation(employee.designation);
    setDepartment(employee.department);
    setEmploymentType(employee.employmentType);
    setJoiningDate(employee.joiningDate);
    setReportingManagerId(employee.reportingManagerId || '');
  }, [open, employee]);

  const manager = managerOptions.find((m) => m.value === reportingManagerId);
  const canSave =
    Boolean(employeeNumber.trim()) &&
    Boolean(designation.trim()) &&
    Boolean(department.trim()) &&
    Boolean(joiningDate);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Job Information"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!canSave}
            onClick={() => {
              saveEmployeeJobInfo(employee.id, {
                employeeId: employeeNumber.trim(),
                designation: designation.trim(),
                department: department.trim(),
                employmentType,
                joiningDate,
                reportingManagerId: reportingManagerId || undefined,
                reportingManager: manager?.label || '—',
              });
              onSave();
              onClose();
            }}
          >
            Save Changes
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Employee Number*"
          value={employeeNumber}
          onChange={(e) => setEmployeeNumber(e.target.value)}
        />
        <Select
          label="Designation*"
          value={designation}
          onChange={(e) => setDesignation(e.target.value)}
          options={designationOptions}
        />
        <Select
          label="Department*"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          options={departmentOptions}
        />
        <Select
          label="Employee Type*"
          value={employmentType}
          onChange={(e) =>
            setEmploymentType(e.target.value as Employee['employmentType'])
          }
          options={employmentTypeOptions}
        />
        <DatePicker
          label="Date Of Joining*"
          value={joiningDate}
          onChange={(e) => setJoiningDate(e.target.value)}
        />
        <Select
          label="Reporting Manager"
          value={reportingManagerId}
          onChange={(e) => setReportingManagerId(e.target.value)}
          options={[{ label: 'No Manager', value: '' }, ...managerOptions]}
        />
      </div>
    </Modal>
  );
}
