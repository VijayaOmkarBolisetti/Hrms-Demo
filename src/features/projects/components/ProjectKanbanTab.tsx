import { useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { Button } from '@/components/ui';
import {
  projectKanbanColumns,
  projectKanbanCopy,
  type KanbanTone,
  type ProjectTask,
  type ProjectTeamMember,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';
import type { Project } from '@/shared/types';
import { CreateTaskModal } from './CreateTaskModal';

const toneStyles: Record<KanbanTone, string> = {
  neutral: 'bg-surface-100 text-surface-700',
  info: 'bg-sky-100 text-sky-800',
  brand: 'bg-brand-100 text-brand-800',
  success: 'bg-emerald-100 text-emerald-800',
  dark: 'bg-surface-700 text-white',
};

export function ProjectKanbanTab({
  project,
  tasks,
  teamMembers,
  onCreateTask,
}: {
  project: Project;
  tasks: ProjectTask[];
  teamMembers: ProjectTeamMember[];
  onCreateTask: (task: ProjectTask) => void;
}) {
  const copy = projectKanbanCopy;
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-surface-900">{copy.title}</h2>
        <Button
          size="sm"
          leftIcon={<AddIcon className="!text-[16px]" />}
          onClick={() => setOpen(true)}
        >
          {copy.createButton}
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {projectKanbanColumns.map((col) => {
          const columnTasks = tasks.filter((t) => t.columnId === col.id);
          return (
            <div
              key={col.id}
              className="flex min-h-[280px] flex-col rounded-xl border border-surface-200 bg-white dark:bg-surface-50"
            >
              <div
                className={cn(
                  'flex items-center justify-between gap-2 rounded-t-xl px-3 py-2.5',
                  toneStyles[col.tone],
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{col.label}</span>
                  <span className="rounded-full bg-white/70 px-1.5 text-[11px] font-medium text-surface-700">
                    {columnTasks.length}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 opacity-80">
                  <button type="button" className="rounded p-0.5 hover:bg-black/5" aria-label="Delete">
                    <DeleteOutlineIcon className="!text-[15px]" />
                  </button>
                  <button type="button" className="rounded p-0.5 hover:bg-black/5" aria-label="Copy">
                    <ContentCopyIcon className="!text-[14px]" />
                  </button>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-3">
                {columnTasks.length === 0 ? (
                  <p className="m-auto text-sm text-surface-400">{copy.emptyColumn}</p>
                ) : (
                  columnTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded-lg border border-surface-200 bg-surface-50 px-3 py-2 text-sm text-surface-800 dark:bg-surface-100"
                    >
                      <p className="font-medium">{task.title}</p>
                      {task.assigneeName && (
                        <p className="mt-1 text-xs text-surface-500">{task.assigneeName}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <CreateTaskModal
        open={open}
        onClose={() => setOpen(false)}
        project={project}
        teamMembers={teamMembers}
        onCreate={onCreateTask}
      />
    </div>
  );
}
