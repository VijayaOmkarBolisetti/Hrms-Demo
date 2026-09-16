import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PageHeader, Tabs } from '@/components/ui';
import { PageLayout } from '@/layouts';
import { getOrgModuleUiCopy, useSession } from '@/shared/data';
import { usePathTab, useQueryTab } from '@/shared/hooks/useRoutedTab';
import {
  DocumentTemplates,
  EmployeeDocuments,
  ExitTasks,
  OnboardingSettings,
  OnboardingTasks,
  OrgCompanySetup,
  OrgDashboard,
  OrganizationDocuments,
  OrganizationTree,
  OrgModuleSettings,
  TaskTemplates,
} from './components';

const orgQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function OrganizationModule() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const [mainTab, setMainTab] = usePathTab({
    basePath: '/organization',
    validIds: [
      'dashboard',
      'orgStructure',
      'onboarding',
      'exits',
      'documents',
      'companySetup',
      'settings',
    ],
    defaultId: 'dashboard',
  });
  const [onboardingTab, setOnboardingTab] = useQueryTab(
    'onboardingTab',
    ['onboardingTasks', 'taskTemplates', 'settings'],
    'onboardingTasks',
  );
  const [documentsTab, setDocumentsTab] = useQueryTab(
    'documentsTab',
    ['templates', 'employeeDocs', 'orgDocs'],
    'templates',
  );

  const mainTabs = [
    {
      id: 'dashboard',
      label: copy.mainTabs.dashboard,
      content: <OrgDashboard />,
    },
    {
      id: 'orgStructure',
      label: copy.mainTabs.orgStructure,
      content: <OrganizationTree />,
    },
    {
      id: 'onboarding',
      label: copy.mainTabs.onboarding,
      content: (
        <Tabs
          variant="underline"
          activeId={onboardingTab}
          onChange={setOnboardingTab}
          items={[
            // Pre-onboarding hidden for now
            // {
            //   id: 'preOnboarding',
            //   label: copy.onboardingSubTabs.preOnboarding,
            //   content: <PreOnboarding />,
            // },
            {
              id: 'onboardingTasks',
              label: copy.onboardingSubTabs.onboardingTasks,
              content: <OnboardingTasks />,
            },
            {
              id: 'taskTemplates',
              label: copy.onboardingSubTabs.taskTemplates,
              content: <TaskTemplates />,
            },
            ...(session.isEmployee
              ? []
              : [
                  {
                    id: 'settings',
                    label: copy.onboardingSubTabs.settings,
                    content: <OnboardingSettings />,
                  },
                ]),
          ]}
        />
      ),
    },
    {
      id: 'exits',
      label: copy.mainTabs.exits,
      content: <ExitTasks />,
    },
    {
      id: 'documents',
      label: copy.mainTabs.documents,
      content: (
        <Tabs
          variant="underline"
          activeId={documentsTab}
          onChange={setDocumentsTab}
          items={[
            {
              id: 'templates',
              label: copy.documentSubTabs.templates,
              content: <DocumentTemplates />,
            },
            {
              id: 'employeeDocs',
              label: copy.documentSubTabs.employeeDocs,
              content: <EmployeeDocuments />,
            },
            {
              id: 'orgDocs',
              label: copy.documentSubTabs.orgDocs,
              content: <OrganizationDocuments />,
            },
          ]}
        />
      ),
    },
    ...(session.isEmployee
      ? []
      : [
          {
            id: 'companySetup',
            label: copy.mainTabs.companySetup,
            content: <OrgCompanySetup />,
          },
          {
            id: 'settings',
            label: copy.mainTabs.settings,
            content: <OrgModuleSettings />,
          },
        ]),
  ];

  return (
    <PageLayout>
      <PageHeader
        title={copy.pageTitle}
        subtitle={`${session.organization.name} · ${copy.pageSubtitle}`}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: copy.pageTitle }]}
      />

      <Tabs variant="pills" activeId={mainTab} onChange={setMainTab} items={mainTabs} />
    </PageLayout>
  );
}

export function OrganizationPage() {
  return (
    <QueryClientProvider client={orgQueryClient}>
      <OrganizationModule />
    </QueryClientProvider>
  );
}
