import { useState } from 'react';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import type { Project } from '@/shared/types';
import {
  formatProjectCurrency,
  projectDetailCopy,
  projectTeamCopy,
  type ProjectTeamMember,
} from '@/shared/data';
import { formatDate, getInitials } from '@/shared/utils/cn';
import { Avatar, Badge, Button, Card, CardContent } from '@/components/ui';
import { AddTeamMemberModal } from './AddTeamMemberModal';

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-surface-500">{label}</p>
      <p className="mt-1 text-sm text-surface-800">{value}</p>
    </div>
  );
}

export function ProjectSummaryCard({
  project,
  activeMembers,
  onAddMember,
}: {
  project: Project;
  activeMembers: ProjectTeamMember[];
  onAddMember: (member: ProjectTeamMember) => void;
}) {
  const copy = projectDetailCopy;
  const [addOpen, setAddOpen] = useState(false);
  const badge = project.reseller
    ? copy.resellerBadge
    : project.billable
      ? copy.billableBadge
      : copy.nonBillableBadge;

  const description = project.description?.trim() || copy.noDescription;
  const budget =
    project.budget && Number(project.budget) > 0
      ? formatProjectCurrency(Number(project.budget))
      : copy.noBudget;
  const manager = project.manager?.trim() || copy.noManager;

  return (
    <>
      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-semibold text-surface-900">
                {project.name}
              </h1>
              <Badge variant="success" className="rounded-full px-2.5 py-0.5">
                {badge}
              </Badge>
            </div>
            <button
              type="button"
              className="rounded-lg border border-surface-200 p-2 text-surface-500 transition hover:bg-surface-50 hover:text-surface-700"
              aria-label="Edit project"
            >
              <EditOutlinedIcon className="!text-[18px]" />
            </button>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="space-y-4">
              <Meta label="Description" value={description} />
              <Meta label="Project Code" value={project.code} />
              <Meta label="Start Date" value={formatDate(project.startDate ?? '')} />
            </div>
            <div className="space-y-4">
              <Meta label="Budget" value={budget} />
              <Meta label="Project Manager" value={manager} />
            </div>
          </div>

          <div className="mt-6 border-t border-surface-100 pt-4 dark:border-surface-200">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-surface-800">
                {copy.activeMembersLabel} ({activeMembers.length})
              </p>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<PersonAddAltOutlinedIcon className="!text-[16px]" />}
                onClick={() => setAddOpen(true)}
              >
                {projectTeamCopy.addButton}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeMembers.map((m) => (
                <span
                  key={m.employeeId}
                  className="inline-flex items-center gap-2 rounded-full border border-surface-200 bg-white px-2.5 py-1.5 shadow-sm dark:bg-surface-50"
                  title={getInitials(m.name)}
                >
                  <Avatar name={m.name} size="sm" />
                  <span className="pr-1 text-sm font-medium text-surface-800">{m.name}</span>
                </span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <AddTeamMemberModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        project={project}
        existingIds={activeMembers.map((m) => m.employeeId)}
        onAdd={onAddMember}
      />
    </>
  );
}
