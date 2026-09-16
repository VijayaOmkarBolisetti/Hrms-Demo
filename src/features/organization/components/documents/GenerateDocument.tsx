import { useEffect, useMemo, useState } from 'react';
import { Download, Send } from 'lucide-react';
import { Button, DatePicker, Drawer, Input, Select, Textarea } from '@/components/ui';
import {
  getOrgModuleUiCopy,
  getVisibleEmployees,
  useSession,
} from '@/shared/data';
import type { Employee } from '@/shared/types';
import { fullName } from '@/shared/utils/cn';
import {
  downloadDocumentPdf,
  employeeOptionLabel,
  generateDocumentContent,
  todayIsoDate,
  type GenerateFormState,
} from './documentGenerateUtils';

export type GenerateTemplate = {
  id: string;
  name: string;
  content: string;
};

type Props = {
  template: GenerateTemplate | null;
  open: boolean;
  onClose: () => void;
  onGenerated?: (templateId: string) => void;
};

const EMPTY_FORM: GenerateFormState = {
  employeeName: '',
  employeeEmail: '',
  designation: '',
  department: '',
  branch: '',
  dateOfJoining: '',
  lastWorkingDay: todayIsoDate(),
  employeeId: '',
  address: '',
  phoneNumber: '',
  ctc: '',
  issuingDate: todayIsoDate(),
};

export function GenerateDocument({ template, open, onClose, onGenerated }: Props) {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const employees = useMemo(() => getVisibleEmployees(session), [session]);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [form, setForm] = useState<GenerateFormState>(EMPTY_FORM);
  const [updateCounter, setUpdateCounter] = useState(0);
  const [downloading, setDownloading] = useState(false);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedEmployeeId),
    [employees, selectedEmployeeId],
  );

  useEffect(() => {
    if (!open) return;
    setSelectedEmployeeId('');
    setForm({ ...EMPTY_FORM, issuingDate: todayIsoDate(), lastWorkingDay: todayIsoDate() });
    setUpdateCounter(0);
  }, [open, template?.id]);

  useEffect(() => {
    if (!open) return;

    if (selectedEmployeeId === 'new') {
      setForm((prev) => ({
        ...EMPTY_FORM,
        issuingDate: prev.issuingDate || todayIsoDate(),
        lastWorkingDay: todayIsoDate(),
      }));
      return;
    }

    if (!selectedEmployee) return;

    const address = [
      selectedEmployee.address,
      selectedEmployee.city,
      selectedEmployee.state,
      selectedEmployee.zipCode,
    ]
      .filter(Boolean)
      .join('\n');

    setForm((prev) => ({
      ...prev,
      employeeName: fullName(selectedEmployee.firstName, selectedEmployee.lastName),
      employeeEmail: selectedEmployee.workEmail || selectedEmployee.email,
      designation: selectedEmployee.designation,
      department: selectedEmployee.department,
      branch: selectedEmployee.branch || selectedEmployee.location || '',
      dateOfJoining: selectedEmployee.joiningDate?.slice(0, 10) ?? '',
      lastWorkingDay: prev.lastWorkingDay || todayIsoDate(),
      employeeId: selectedEmployee.employeeId,
      address,
      phoneNumber: selectedEmployee.phone ?? '',
      ctc: prev.ctc,
    }));
  }, [open, selectedEmployeeId, selectedEmployee]);

  useEffect(() => {
    if (form.employeeName.trim()) {
      setUpdateCounter((n) => n + 1);
    }
  }, [
    form.employeeName,
    form.employeeEmail,
    form.designation,
    form.department,
    form.branch,
    form.dateOfJoining,
    form.lastWorkingDay,
    form.employeeId,
    form.address,
    form.phoneNumber,
    form.ctc,
    form.issuingDate,
  ]);

  const previewHtml = useMemo(() => {
    if (!template?.content || !form.employeeName.trim()) return '';
    return generateDocumentContent(
      template.content,
      form,
      session.organization.id,
      session.organization.name,
    );
  }, [template, form, session.organization.id, session.organization.name, updateCounter]);

  const patchForm = (patch: Partial<GenerateFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const employeeOptions = useMemo(
    () => [
      copy.documents.createNewEmployeeOption,
      ...employees.map((e: Employee) => ({
        label: employeeOptionLabel(e),
        value: e.id,
      })),
    ],
    [employees, copy.documents.createNewEmployeeOption],
  );

  const handleDownloadPdf = async () => {
    const el = document.getElementById('document-preview-content');
    if (!el || !template || !form.employeeName.trim()) return;
    setDownloading(true);
    try {
      const safeName = form.employeeName.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
      await downloadDocumentPdf(el, `${template.name}_${safeName}.pdf`);
      onGenerated?.(template.id);
    } finally {
      setDownloading(false);
    }
  };

  const handleSend = () => {
    if (!form.employeeEmail.trim()) return;
    onGenerated?.(template?.id ?? '');
    window.alert(`Document queued to send to ${form.employeeEmail} (demo).`);
  };

  const showDetails = Boolean(selectedEmployeeId);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={template ? `Generate Document: ${template.name}` : 'Generate Document'}
      width="max-w-3xl"
      footer={
        template && (
          <div className="flex gap-3">
            <Button
              className="flex-1"
              leftIcon={<Download className="h-4 w-4" />}
              disabled={!previewHtml || downloading}
              onClick={() => void handleDownloadPdf()}
            >
              {downloading ? 'Preparing PDF…' : 'Download PDF'}
            </Button>
            <Button
              className="flex-1 bg-emerald-600 hover:bg-emerald-700"
              leftIcon={<Send className="h-4 w-4" />}
              disabled={!previewHtml || !form.employeeEmail.trim()}
              onClick={handleSend}
            >
              Send to Employee
            </Button>
          </div>
        )
      }
    >
      {!template ? (
        <p className="text-sm text-surface-500">No template selected.</p>
      ) : (
        <div className="space-y-5">
          <Select
            label="Select Employee"
            required
            placeholder="Choose an employee or create new"
            options={employeeOptions}
            value={selectedEmployeeId}
            onChange={(e) => setSelectedEmployeeId(e.target.value)}
          />

          <DatePicker
            label="Issuing Date"
            required
            value={form.issuingDate}
            onChange={(e) => patchForm({ issuingDate: e.target.value })}
          />
          <p className="-mt-3 text-xs text-surface-500">
            This date will appear in the document as &quot;Date: [selected date]&quot;
          </p>

          {showDetails && (
            <div className="space-y-4 rounded-xl border border-sky-200 bg-sky-50/60 p-4">
              <p className="text-sm font-semibold text-sky-900">
                Employee Details (Editable — changes update preview instantly)
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Name"
                  required
                  value={form.employeeName}
                  onChange={(e) => patchForm({ employeeName: e.target.value })}
                />
                <Input
                  label="Designation"
                  value={form.designation}
                  onChange={(e) => patchForm({ designation: e.target.value })}
                />
                <DatePicker
                  label="Date of Joining"
                  value={form.dateOfJoining}
                  onChange={(e) => patchForm({ dateOfJoining: e.target.value })}
                />
                <Input
                  label="CTC (Cost to Company)"
                  required
                  placeholder="e.g., 4.2 LPA"
                  value={form.ctc}
                  onChange={(e) => patchForm({ ctc: e.target.value })}
                />
                <Input
                  label="Employee ID"
                  value={form.employeeId}
                  onChange={(e) => patchForm({ employeeId: e.target.value })}
                  className="sm:col-span-2"
                />
                <Textarea
                  label="Address"
                  placeholder="Enter full address (each line will appear on a new line)"
                  value={form.address}
                  onChange={(e) => patchForm({ address: e.target.value })}
                  className="sm:col-span-2"
                  rows={3}
                />
                <Input
                  label="Phone Number"
                  placeholder="e.g., (+91) 7893217494"
                  value={form.phoneNumber}
                  onChange={(e) => patchForm({ phoneNumber: e.target.value })}
                  className="sm:col-span-2"
                />
                <Input
                  label="Email"
                  value={form.employeeEmail}
                  onChange={(e) => patchForm({ employeeEmail: e.target.value })}
                  className="sm:col-span-2"
                />
                <DatePicker
                  label="Last Working Day"
                  value={form.lastWorkingDay}
                  onChange={(e) => patchForm({ lastWorkingDay: e.target.value })}
                  className="sm:col-span-2"
                />
              </div>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-surface-800">Document Preview</p>
              {previewHtml ? (
                <span className="text-xs font-medium text-emerald-600">
                  ✓ Updates automatically as you edit employee details
                </span>
              ) : (
                <span className="text-xs text-surface-400">
                  Select employee or create new to preview
                </span>
              )}
            </div>

            {!previewHtml ? (
              <div className="flex min-h-[280px] items-center justify-center rounded-xl border border-dashed border-surface-200 bg-surface-50 px-6 text-center text-sm text-surface-500">
                Select an employee or create new, then fill in the details to preview the
                document
              </div>
            ) : (
              <div
                id="document-preview-content"
                key={`preview-${updateCounter}-${template.id}`}
                className="document-preview-frame max-h-[520px] min-h-[320px] overflow-auto rounded-xl border border-surface-200 bg-surface-100 p-4 shadow-inner [&_.doc-page]:mx-auto [&_.doc-page]:max-w-[720px] [&_.doc-page]:rounded-lg [&_.doc-page]:shadow-sm"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
}
