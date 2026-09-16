import { Link } from 'react-router-dom';
import type { Project } from '@/shared/types';
import { projectCardLabels } from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';
import { Card, CardContent } from '@/components/ui';

export function ProjectCard({ project }: { project: Project }) {
  return (
    <Link to={`/projects/${project.id}`} className="block h-full">
      <Card className="h-full transition hover:border-brand-200 hover:shadow-md">
        <CardContent className="flex h-full flex-col gap-6 p-5">
          <div>
            <h3 className="font-display text-base font-semibold text-surface-900">
              {project.name}
            </h3>
            <p className="mt-1 text-sm font-medium text-brand-600">{project.code}</p>
          </div>
          <div className="mt-auto grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-surface-500">{projectCardLabels.startDate}</p>
              <p className="mt-1 text-sm font-medium text-surface-800">
                {formatDate(project.startDate ?? '')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-surface-500">{projectCardLabels.activeEmployees}</p>
              <p className="mt-1 text-sm font-medium text-surface-800">{project.employees}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
