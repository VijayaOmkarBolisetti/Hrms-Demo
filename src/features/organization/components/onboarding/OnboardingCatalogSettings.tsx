import { useEffect, useState } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui';
import {
  getOnboardingOrgCatalog,
  removeOnboardingDepartment,
  removeOnboardingJobTitle,
  setOnboardingLegalEntity,
  upsertOnboardingDepartment,
  upsertOnboardingJobTitle,
  useSession,
  type OnboardingCatalogItem,
} from '@/shared/data';

function newId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function CatalogList({
  title,
  description,
  items,
  onAdd,
  onRename,
  onDelete,
  addPlaceholder,
}: {
  title: string;
  description: string;
  items: OnboardingCatalogItem[];
  onAdd: (label: string) => void;
  onRename: (id: string, label: string) => void;
  onDelete: (id: string) => void;
  addPlaceholder: string;
}) {
  const [draft, setDraft] = useState('');

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="divide-y divide-surface-100 rounded-xl border border-surface-100">
          {items.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-surface-500">None yet</li>
          ) : (
            items.map((item) => (
              <li key={item.id} className="flex items-center gap-2 px-3 py-2">
                <Input
                  value={item.label}
                  onChange={(e) => onRename(item.id, e.target.value)}
                  className="flex-1"
                />
                <button
                  type="button"
                  title="Delete"
                  onClick={() => onDelete(item.id)}
                  className="rounded-lg p-1.5 text-surface-400 transition hover:bg-danger-50 hover:text-danger-600"
                >
                  <DeleteOutlineIcon className="!text-[18px]" />
                </button>
              </li>
            ))
          )}
        </ul>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[200px] flex-1">
            <Input
              label="Add new"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={addPlaceholder}
            />
          </div>
          <Button
            size="sm"
            onClick={() => {
              if (!draft.trim()) return;
              onAdd(draft.trim());
              setDraft('');
            }}
          >
            Add
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function useCatalogToast() {
  const [toast, setToast] = useState('');
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };
  return {
    toastNode: toast ? (
      <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">
        {toast}
      </div>
    ) : null,
    showToast,
  };
}

export function LegalEntitySettingsPanel() {
  const { session } = useSession();
  const orgId = session.organization.id;
  const [legalEntityName, setLegalEntityName] = useState('');
  const { toastNode, showToast } = useCatalogToast();

  useEffect(() => {
    setLegalEntityName(getOnboardingOrgCatalog(orgId).legalEntityName);
  }, [orgId]);

  return (
    <div>
      {toastNode}
      <Card>
        <CardHeader>
          <CardTitle>Legal entity name</CardTitle>
          <CardDescription>
            Shown on Add Employee → Job Details (read-only there). Org and branch admins can edit
            it here.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-2">
          <div className="min-w-[240px] flex-1">
            <Input
              label="Legal entity name"
              value={legalEntityName}
              onChange={(e) => setLegalEntityName(e.target.value)}
              placeholder="Company legal name"
            />
          </div>
          <Button
            size="sm"
            onClick={() => {
              setOnboardingLegalEntity(orgId, legalEntityName);
              setLegalEntityName(getOnboardingOrgCatalog(orgId).legalEntityName);
              showToast('Legal entity saved');
            }}
          >
            Save
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export function JobTitlesSettingsPanel() {
  const { session } = useSession();
  const orgId = session.organization.id;
  const [jobTitles, setJobTitles] = useState<OnboardingCatalogItem[]>([]);
  const { toastNode, showToast } = useCatalogToast();

  const reload = () => setJobTitles(getOnboardingOrgCatalog(orgId).jobTitles);

  useEffect(() => {
    reload();
  }, [orgId]);

  return (
    <div>
      {toastNode}
      <CatalogList
        title="Job titles"
        description="Available in Add Employee → Job Title. Add roles used in your org."
        items={jobTitles}
        addPlaceholder="e.g. Senior Engineer"
        onAdd={(label) => {
          upsertOnboardingJobTitle(orgId, { id: newId('job'), label });
          reload();
          showToast('Job title added');
        }}
        onRename={(id, label) => {
          upsertOnboardingJobTitle(orgId, { id, label });
          reload();
        }}
        onDelete={(id) => {
          removeOnboardingJobTitle(orgId, id);
          reload();
          showToast('Job title removed');
        }}
      />
    </div>
  );
}

export function DepartmentsSettingsPanel() {
  const { session } = useSession();
  const orgId = session.organization.id;
  const [departments, setDepartments] = useState<OnboardingCatalogItem[]>([]);
  const { toastNode, showToast } = useCatalogToast();

  const reload = () => setDepartments(getOnboardingOrgCatalog(orgId).departments);

  useEffect(() => {
    reload();
  }, [orgId]);

  return (
    <div>
      {toastNode}
      <CatalogList
        title="Departments"
        description="Available in Add Employee → Department. Org and branch admins can create new ones."
        items={departments}
        addPlaceholder="e.g. Product Design"
        onAdd={(label) => {
          upsertOnboardingDepartment(orgId, { id: newId('dept'), label });
          reload();
          showToast('Department added');
        }}
        onRename={(id, label) => {
          upsertOnboardingDepartment(orgId, { id, label });
          reload();
        }}
        onDelete={(id) => {
          removeOnboardingDepartment(orgId, id);
          reload();
          showToast('Department removed');
        }}
      />
    </div>
  );
}
