import { CheckCircle2, FileText, Upload } from 'lucide-react';
import { Button, StatusChip } from '@/components/ui';
import type { OnboardingEmployeeTask, OrgModuleUiCopy } from '@/shared/data';

type OnboardingTaskChecklistProps = {
  copy: OrgModuleUiCopy;
  tasks: OnboardingEmployeeTask[];
  isAdmin: boolean;
  onUpload: (taskId: string) => void;
  onComplete: (taskId: string) => void;
  onSkip: (taskId: string) => void;
};

function taskStatusLabel(task: OnboardingEmployeeTask, copy: OrgModuleUiCopy) {
  if (task.status === 'Uploaded') return copy.onboardingTasks.uploadedLabel;
  if (task.status === 'Completed') return copy.onboardingTasks.itemStatuses.completed;
  if (task.status === 'Skipped') return copy.onboardingTasks.itemStatuses.skipped;
  return copy.onboardingTasks.pendingLabel;
}

function taskStatusChip(task: OnboardingEmployeeTask) {
  if (task.status === 'Uploaded') return 'Uploaded';
  if (task.status === 'Completed') return 'Completed';
  if (task.status === 'Skipped') return 'Skipped';
  return 'Pending';
}

export function OnboardingTaskChecklist({
  copy,
  tasks,
  isAdmin,
  onUpload,
  onComplete,
  onSkip,
}: OnboardingTaskChecklistProps) {
  if (tasks.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-surface-200 px-4 py-8 text-center text-sm text-surface-500">
        {copy.onboardingTasks.noTasks}
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {tasks.map((task) => (
        <li key={task.id} className="rounded-xl border border-surface-100 bg-white px-3 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2">
              {task.kind === 'document' ? (
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-surface-400" />
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-surface-800">{task.name}</p>
                <p className="text-xs text-surface-500">
                  {task.owner} · {task.when} · {task.dueDate}
                </p>
                {task.uploadedFileName && (
                  <p className="mt-1 truncate text-xs font-medium text-success-700">
                    {task.uploadedFileName}
                  </p>
                )}
              </div>
            </div>
            <StatusChip status={taskStatusChip(task)} />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 pl-6">
            {task.kind === 'document' && task.status === 'Pending' && (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => onUpload(task.id)}
              >
                {copy.onboardingTasks.uploadLabel}
              </Button>
            )}

            {isAdmin && task.kind === 'task' && task.status === 'Pending' && (
              <>
                <Button size="sm" variant="outline" onClick={() => onComplete(task.id)}>
                  {copy.buttons.complete}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onSkip(task.id)}>
                  {copy.buttons.skip}
                </Button>
              </>
            )}

            {isAdmin && task.kind === 'document' && task.status === 'Uploaded' && (
              <span className="text-xs text-success-700">{taskStatusLabel(task, copy)}</span>
            )}

            {task.status !== 'Pending' && task.status !== 'Uploaded' && (
              <span className="text-xs text-surface-500">{taskStatusLabel(task, copy)}</span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
