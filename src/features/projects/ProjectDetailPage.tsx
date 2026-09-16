import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { EmptyState, Tabs } from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  getProjectById,
  getProjectDetailBundle,
  projectDetailCopy,
  useSession,
  type ProjectDetailTabId,
  type ProjectDocument,
  type ProjectTask,
  type ProjectTeamMember,
} from '@/shared/data';
import { usePathTab } from '@/shared/hooks/useRoutedTab';
import {
  ProjectCostTab,
  ProjectDocumentsTab,
  ProjectKanbanTab,
  ProjectSummaryCard,
  ProjectTeamTab,
} from './components';

export function ProjectDetailPage() {
  const { projectId = '' } = useParams();
  const { session } = useSession();
  const project = getProjectById(projectId, session);
  const initialBundle = useMemo(() => getProjectDetailBundle(projectId), [projectId]);
  const [team, setTeam] = useState<ProjectTeamMember[]>(initialBundle.team);
  const [tasks, setTasks] = useState<ProjectTask[]>(initialBundle.tasks);
  const [documents, setDocuments] = useState<ProjectDocument[]>(initialBundle.documents);
  const [tab, setTab] = usePathTab({
    basePath: `/projects/${projectId}`,
    validIds: ['kanban', 'team', 'cost', 'documents'],
    defaultId: 'kanban',
  });

  if (!session.isOrgAdmin && !session.isBranchAdmin) {
    return <Navigate to="/" replace />;
  }

  if (!project) {
    return (
      <PageLayout>
        <EmptyState
          title="Project not found"
          description="This project is not available in your organization scope."
          action={
            <Link to="/projects" className="text-sm font-medium text-brand-700 hover:underline">
              {projectDetailCopy.backLabel}
            </Link>
          }
          className="py-20"
        />
      </PageLayout>
    );
  }

  const activeMembers = team.filter((m) => m.status === 'Active');
  const addMember = (member: ProjectTeamMember) => setTeam((prev) => [...prev, member]);

  return (
    <PageLayout>
      <Link
        to="/projects"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-surface-600 transition hover:text-brand-700"
      >
        <ArrowBackIcon className="!text-[16px]" />
        {projectDetailCopy.backLabel}
      </Link>

      <ProjectSummaryCard
        project={project}
        activeMembers={activeMembers}
        onAddMember={addMember}
      />

      <div className="mt-5">
        <Tabs
          activeId={tab}
          onChange={(id) => setTab(id as ProjectDetailTabId)}
          variant="pills"
          items={projectDetailCopy.tabs.map((t) => ({
            id: t.id,
            label: t.label,
            content:
              t.id === 'kanban' ? (
                <ProjectKanbanTab
                  project={project}
                  tasks={tasks}
                  teamMembers={team}
                  onCreateTask={(task) => setTasks((prev) => [task, ...prev])}
                />
              ) : t.id === 'team' ? (
                <ProjectTeamTab
                  project={project}
                  members={team}
                  onAddMember={addMember}
                />
              ) : t.id === 'cost' ? (
                <ProjectCostTab cost={initialBundle.cost} members={team} />
              ) : (
                <ProjectDocumentsTab
                  documents={documents}
                  onUpload={(doc) => setDocuments((prev) => [doc, ...prev])}
                />
              ),
          }))}
        />
      </div>
    </PageLayout>
  );
}
