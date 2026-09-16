import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import MailOutlineOutlinedIcon from '@mui/icons-material/MailOutlineOutlined';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  SearchBox,
  Tabs,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  clientPageCopy,
  getClientById,
  listProjectsForClient,
  registerCreatedProject,
  useSession,
} from '@/shared/data';
import { usePathTab } from '@/shared/hooks/useRoutedTab';
import type { Project } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';
import { CreateProjectModal } from './components';

function ClientProjectCard({ project }: { project: Project }) {
  return (
    <Card className="h-full transition hover:border-brand-200 hover:shadow-md">
      <CardContent className="flex h-full flex-col gap-4 p-5">
        <div>
          <h3 className="font-display text-lg font-semibold text-surface-900">{project.name}</h3>
          <Badge variant="neutral" className="mt-2 uppercase tracking-wide">
            {project.status}
          </Badge>
        </div>

        <div className="space-y-2 text-sm text-surface-600">
          <div className="flex items-center gap-2">
            <CalendarMonthOutlinedIcon className="!text-[18px] text-surface-400" />
            <span>{project.startDate ? formatDate(project.startDate) : '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <WorkOutlineOutlinedIcon className="!text-[18px] text-surface-400" />
            <span>Budget: {project.budget?.trim() || 'N/A'}</span>
          </div>
          <div className="flex items-center gap-2">
            <PersonOutlineOutlinedIcon className="!text-[18px] text-surface-400" />
            <span>{project.employees}</span>
          </div>
          <div className="flex items-center gap-2 text-surface-400">
            <MailOutlineOutlinedIcon className="!text-[18px]" />
            {project.emailDl ? (
              <span className="truncate text-surface-600">{project.emailDl}</span>
            ) : null}
          </div>
        </div>

        <Link to={`/projects/${project.id}`} className="mt-auto block">
          <Button variant="outline" className="w-full">
            View Project Details
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

function ClientDetailsPanel({
  client,
}: {
  client: NonNullable<ReturnType<typeof getClientById>>;
}) {
  const rows: Array<{ label: string; value?: string }> = [
    { label: 'Company Name', value: client.name },
    { label: 'Customer Code', value: client.code },
    { label: 'Type', value: client.type },
    { label: 'Customer Type', value: client.customerType },
    { label: 'Industry', value: client.industry },
    { label: 'Line of Business', value: client.lineOfBusiness },
    { label: 'Website', value: client.website },
    { label: 'Tax ID', value: client.taxId },
    { label: 'Address', value: client.address },
    { label: 'Contact Person', value: client.contactPerson },
    { label: 'Designation', value: client.designation },
    { label: 'Email', value: client.email },
    { label: 'Phone', value: client.phone },
    { label: 'Description', value: client.description },
  ];

  return (
    <Card>
      <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className={row.label === 'Description' ? 'sm:col-span-2' : undefined}>
            <p className="text-xs font-medium uppercase tracking-wide text-surface-500">
              {row.label}
            </p>
            <p className="mt-1 text-sm text-surface-800">{row.value?.trim() || '—'}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function ClientDetailPage() {
  const { clientId = '' } = useParams();
  const { session } = useSession();
  const client = getClientById(clientId, session);
  const [projects, setProjects] = useState<Project[]>(() =>
    listProjectsForClient(clientId, session),
  );
  const [tab, setTab] = usePathTab({
    basePath: `/projects/clients/${clientId}`,
    validIds: clientPageCopy.tabs.map((t) => t.id),
    defaultId: 'projects',
  });
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const canCreate = session.isOrgAdmin || session.isBranchAdmin;

  const visibleProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.manager.toLowerCase().includes(q),
    );
  }, [projects, search]);

  if (!session.isOrgAdmin && !session.isBranchAdmin) {
    return <Navigate to="/" replace />;
  }

  if (!client) {
    return (
      <PageLayout>
        <EmptyState
          title="Client not found"
          description="This client is not available in your organization scope."
          action={
            <Link to="/projects" className="text-sm font-medium text-brand-700 hover:underline">
              {clientPageCopy.detailBackLabel}
            </Link>
          }
          className="py-20"
        />
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <Link
        to="/projects"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-surface-600 transition hover:text-brand-700"
      >
        <ArrowBackIcon className="!text-[16px]" />
        {clientPageCopy.detailBackLabel}
      </Link>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-surface-900">
            {client.name}
          </h1>
          <p className="mt-1 text-sm text-brand-600">{client.code}</p>
        </div>
        {tab === 'projects' && (
          <div className="flex flex-wrap items-center gap-2">
            <SearchBox
              value={search}
              onChange={setSearch}
              placeholder="Search projects..."
              className="w-full min-w-[200px] sm:w-56"
            />
            {canCreate && (
              <Button
                leftIcon={<AddIcon className="!text-[18px]" />}
                onClick={() => setCreateOpen(true)}
              >
                {clientPageCopy.addProjectLabel}
              </Button>
            )}
          </div>
        )}
      </div>

      <Tabs
        variant="pills"
        activeId={tab}
        onChange={setTab}
        items={clientPageCopy.tabs.map((t) => ({
          id: t.id,
          label: t.label,
          content:
            t.id === 'details' ? (
              <ClientDetailsPanel client={client} />
            ) : t.id === 'projects' ? (
              visibleProjects.length === 0 ? (
                <EmptyState title={clientPageCopy.projectsEmpty} className="py-16" />
              ) : (
                <div>
                  <h2 className="mb-4 font-display text-xl font-semibold text-surface-900">
                    Projects
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleProjects.map((project) => (
                      <ClientProjectCard key={project.id} project={project} />
                    ))}
                  </div>
                </div>
              )
            ) : (
              <EmptyState title={clientPageCopy.documentsEmpty} className="py-16" />
            ),
        }))}
      />

      {canCreate && (
        <CreateProjectModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          defaultCustomerId={client.id}
          onCreate={(project) => {
            registerCreatedProject(project);
            setProjects((prev) => [project, ...prev]);
          }}
        />
      )}
    </PageLayout>
  );
}
