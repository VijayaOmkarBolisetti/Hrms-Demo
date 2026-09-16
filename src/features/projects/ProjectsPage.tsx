import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  PageHeader,
  SearchBox,
  Select,
  Tabs,
  type TabItem,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  clientPageCopy,
  filterProjects,
  listProjectClientsForSession,
  listProjectsForSession,
  projectFilterOptions,
  projectPageCopy,
  registerCreatedClient,
  registerCreatedProject,
  type ProjectClientSummary,
  type ProjectFilterId,
  useSession,
} from '@/shared/data';
import { usePathTab } from '@/shared/hooks/useRoutedTab';
import type { Project } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';
import { CreateClientModal, CreateProjectModal, ProjectCard } from './components';

function ClientCard({ client }: { client: ProjectClientSummary }) {
  return (
    <Link to={`/projects/clients/${client.id}`} className="block h-full">
      <Card className="h-full transition hover:border-brand-200 hover:shadow-md">
        <CardContent className="flex h-full flex-col gap-6 p-5">
          <div>
            <h3 className="font-display text-base font-semibold text-surface-900">{client.name}</h3>
            <p className="mt-1 text-sm font-medium text-brand-600">{client.code}</p>
          </div>
          <div className="mt-auto grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-surface-500">Start Date</p>
              <p className="mt-1 text-sm font-medium text-surface-800">
                {client.latestStartDate ? formatDate(client.latestStartDate) : '-'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-surface-500">Projects</p>
              <p className="mt-1 text-sm font-medium text-surface-800">{client.projectCount}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export function ProjectsPage() {
  const { session } = useSession();
  const [items, setItems] = useState<Project[]>(() => listProjectsForSession(session));
  const [clientTick, setClientTick] = useState(0);
  const [tab, setTab] = usePathTab({
    basePath: '/projects/list',
    validIds: ['clients', 'projects'],
    defaultId: 'projects',
  });
  const [filter, setFilter] = useState<ProjectFilterId>('all');
  const [search, setSearch] = useState('');
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [createClientOpen, setCreateClientOpen] = useState(false);

  const canCreate = session.isOrgAdmin || session.isBranchAdmin;

  const visible = useMemo(
    () => filterProjects(items, filter, search),
    [items, filter, search],
  );
  const clientSummaries = useMemo(
    () => listProjectClientsForSession(session, items),
    [session, items, clientTick],
  );
  const clientQuery = search.trim().toLowerCase();
  const visibleClients = useMemo(
    () =>
      clientSummaries.filter((client) =>
        !clientQuery
          ? true
          : client.name.toLowerCase().includes(clientQuery) ||
            client.code.toLowerCase().includes(clientQuery),
      ),
    [clientSummaries, clientQuery],
  );

  const tabs: TabItem[] = [
    {
      id: 'clients',
      label: 'Clients',
      content:
        visibleClients.length === 0 ? (
          <EmptyState title={clientPageCopy.emptyMessage} className="py-16" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleClients.map((client) => (
              <ClientCard key={client.id} client={client} />
            ))}
          </div>
        ),
    },
    {
      id: 'projects',
      label: projectPageCopy.title,
      content:
        visible.length === 0 ? (
          <EmptyState title={projectPageCopy.emptyMessage} className="py-16" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        ),
    },
  ];

  return (
    <PageLayout>
      <PageHeader
        title={projectPageCopy.title}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: projectPageCopy.title }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {tab === 'projects' && (
              <div className="w-[150px]">
                <Select
                  options={projectFilterOptions}
                  value={filter}
                  placeholder="Filter"
                  onChange={(e) =>
                    setFilter((e.target.value || 'all') as ProjectFilterId)
                  }
                />
              </div>
            )}
            <SearchBox
              value={search}
              onChange={setSearch}
              placeholder={tab === 'projects' ? projectPageCopy.searchPlaceholder : 'Search clients...'}
              className="w-full min-w-[200px] sm:w-56"
            />
            {canCreate && tab === 'clients' && (
              <Button
                leftIcon={<AddIcon className="!text-[18px]" />}
                onClick={() => setCreateClientOpen(true)}
              >
                {clientPageCopy.newButtonLabel}
              </Button>
            )}
            {canCreate && tab === 'projects' && (
              <Button
                leftIcon={<AddIcon className="!text-[18px]" />}
                onClick={() => setCreateProjectOpen(true)}
              >
                {projectPageCopy.newButtonLabel}
              </Button>
            )}
          </div>
        }
      />
      <Tabs
        variant="underline"
        activeId={tab}
        onChange={(id) => setTab(id as 'clients' | 'projects')}
        items={tabs}
      />

      {canCreate && (
        <>
          <CreateClientModal
            open={createClientOpen}
            onClose={() => setCreateClientOpen(false)}
            onCreate={(client) => {
              registerCreatedClient(client);
              setClientTick((n) => n + 1);
            }}
          />
          <CreateProjectModal
            open={createProjectOpen}
            onClose={() => setCreateProjectOpen(false)}
            onCreate={(project) => {
              registerCreatedProject(project);
              setItems((prev) => [project, ...prev]);
            }}
          />
        </>
      )}
    </PageLayout>
  );
}
