import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, Drawer, ProgressBar, StatusChip } from '@/components/ui';
import {
  assignTasksFromTemplates,
  countCompletedTasks,
  getOnboardingConfig,
  getOnboardingDocumentCatalog,
  seedEmployeeTasksIfEmpty,
  updateEmployeeTask,
  uploadEmployeeTaskDocument,
  getOrgModuleUiCopy,
  useSession,
  type OnboardingEmployeeTask,
  type OnboardingTaskEmployee,
  type OnboardingTaskStatus,
  type TaskTemplate,
} from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';
import { OnboardingTaskAssignPanel } from './OnboardingTaskAssignPanel';
import { OnboardingTaskChecklist } from './OnboardingTaskChecklist';

type OnboardingTaskDetailDrawerProps = {
  open: boolean;
  onClose: () => void;
  employee: OnboardingTaskEmployee | null;
  templates: TaskTemplate[];
  onEmployeeUpdate: (employeeId: string, patch: Partial<OnboardingTaskEmployee>) => void;
  onStatusChange: (employee: OnboardingTaskEmployee, status: OnboardingTaskStatus) => void;
};

export function OnboardingTaskDetailDrawer({
  open,
  onClose,
  employee,
  templates,
  onEmployeeUpdate,
  onStatusChange,
}: OnboardingTaskDetailDrawerProps) {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const config = getOnboardingConfig();
  const documentCatalog = useMemo(
    () => getOnboardingDocumentCatalog(session.organization.id, session.branchId ?? null),
    [session.organization.id, session.branchId],
  );
  const isAdmin = !session.isEmployee;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tasks, setTasks] = useState<OnboardingEmployeeTask[]>([]);
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);
  const [uploadTaskId, setUploadTaskId] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !employee) {
      setTasks([]);
      setAssignOpen(false);
      return;
    }

    const loaded = seedEmployeeTasksIfEmpty(
      session.organization.id,
      employee,
      templates,
      documentCatalog,
    );
    setTasks(loaded);

    const done = countCompletedTasks(loaded);
    if (done !== employee.tasksDone || loaded.length !== employee.tasksTotal) {
      onEmployeeUpdate(employee.id, {
        tasksDone: done,
        tasksTotal: loaded.length || employee.tasksTotal,
      });
    }
  }, [open, employee, session.organization.id, templates]);

  const progress = useMemo(() => {
    if (tasks.length === 0) return 0;
    return Math.round((countCompletedTasks(tasks) / tasks.length) * 100);
  }, [tasks]);

  const refreshTasks = (next: OnboardingEmployeeTask[]) => {
    setTasks(next);
    if (!employee) return;
    onEmployeeUpdate(employee.id, {
      tasksDone: countCompletedTasks(next),
      tasksTotal: next.length,
    });
  };

  const handleAssignPack = () => {
    if (!employee) return;
    const next = assignTasksFromTemplates(
      session.organization.id,
      employee.id,
      templates,
      documentCatalog,
      templates.map((t) => t.id),
      [],
    );
    refreshTasks(next);
    setAssignOpen(false);
  };

  const handleAssignSelected = () => {
    if (!employee) return;
    const next = assignTasksFromTemplates(
      session.organization.id,
      employee.id,
      templates,
      documentCatalog,
      selectedTemplateIds,
      selectedDocumentIds,
    );
    refreshTasks(next);
    setAssignOpen(false);
    setSelectedTemplateIds([]);
    setSelectedDocumentIds([]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !employee || !uploadTaskId) return;
    refreshTasks(
      uploadEmployeeTaskDocument(
        session.organization.id,
        employee.id,
        uploadTaskId,
        file.name,
      ),
    );
    setUploadTaskId(null);
    e.target.value = '';
  };

  const openAssignPanel = () => {
    setSelectedTemplateIds(templates.map((t) => t.id));
    setSelectedDocumentIds([]);
    setAssignOpen(true);
  };

  const toggleTemplate = (id: string) => {
    setSelectedTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleDocument = (id: string) => {
    setSelectedDocumentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept={config.uploadAccept}
        onChange={handleFileChange}
      />

      <Drawer
        open={open}
        onClose={onClose}
        title={employee?.name ?? copy.onboardingTasks.drawerTitle}
        description={
          employee
            ? `${employee.employeeId} · ${employee.department} · Joining ${formatDate(employee.joiningDate)}`
            : undefined
        }
        width="max-w-md"
        footer={
          employee && isAdmin ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {employee.status === 'Not Initiated' && tasks.length > 0 && (
                <Button size="sm" onClick={() => onStatusChange(employee, 'In Progress')}>
                  {copy.onboardingTasks.initiatePack}
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={onClose}>
                {copy.buttons.cancel}
              </Button>
            </div>
          ) : undefined
        }
      >
        {employee && (
          <div className="space-y-5">
            <div className="rounded-xl border border-surface-200 bg-surface-50/80 p-4">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-surface-700">
                  {copy.onboardingTasks.progressLabel}
                </span>
                <span className="text-surface-600">
                  {countCompletedTasks(tasks)}/{tasks.length || employee.tasksTotal}{' '}
                  {copy.onboardingTasks.tasksCountSuffix}
                </span>
              </div>
              <ProgressBar value={progress} showValue />
              <div className="mt-3 flex items-center justify-between">
                <StatusChip status={employee.status} />
                <span className="text-xs text-surface-500">
                  {copy.onboardingTasks.ownerLabel}: {employee.owner}
                </span>
              </div>
            </div>

            {isAdmin && (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={openAssignPanel}
                >
                  {copy.onboardingTasks.addTasks}
                </Button>
                {tasks.length === 0 && (
                  <Button size="sm" onClick={handleAssignPack}>
                    {copy.onboardingTasks.assignPack}
                  </Button>
                )}
              </div>
            )}

            {assignOpen && isAdmin && (
              <OnboardingTaskAssignPanel
                copy={copy}
                templates={templates}
                documents={documentCatalog}
                selectedTemplateIds={selectedTemplateIds}
                selectedDocumentIds={selectedDocumentIds}
                onToggleTemplate={toggleTemplate}
                onToggleDocument={toggleDocument}
                onCancel={() => setAssignOpen(false)}
                onSave={handleAssignSelected}
              />
            )}

            <div>
              <h4 className="mb-3 text-sm font-semibold text-surface-800">
                {copy.onboardingTasks.checklistTitle}
              </h4>
              <OnboardingTaskChecklist
                copy={copy}
                tasks={tasks}
                isAdmin={isAdmin}
                onUpload={(taskId) => {
                  setUploadTaskId(taskId);
                  fileInputRef.current?.click();
                }}
                onComplete={(taskId) => {
                  if (!employee) return;
                  refreshTasks(
                    updateEmployeeTask(session.organization.id, employee.id, taskId, {
                      status: 'Completed',
                    }),
                  );
                }}
                onSkip={(taskId) => {
                  if (!employee) return;
                  refreshTasks(
                    updateEmployeeTask(session.organization.id, employee.id, taskId, {
                      status: 'Skipped',
                    }),
                  );
                }}
              />
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
