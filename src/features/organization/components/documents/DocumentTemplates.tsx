import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, FileText, Folder, MoreVertical, Plus } from 'lucide-react';
import { Button, DataTable, SearchBox, Select } from '@/components/ui';
import {
  getOrgModuleUiCopy,
  useDocumentsQuery,
  useSession,
  type DocumentTemplate,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';
import {
  CreateTemplateWizard,
  type SavedDocumentTemplate,
  type TemplateCreateType,
} from './CreateTemplateWizard';
import { GenerateDocument, type GenerateTemplate } from './GenerateDocument';

export type ListTemplate = DocumentTemplate & {
  folder?: string;
  workflowEnabled?: boolean;
  actionType?: string;
  lastUsed?: string;
  content?: string;
  description?: string;
};

export function DocumentTemplates() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const { data, isLoading } = useDocumentsQuery(session);
  const [templates, setTemplates] = useState<ListTemplate[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rowMenuId, setRowMenuId] = useState<string | null>(null);
  const [showWizard, setShowWizard] = useState(false);
  const [templateType, setTemplateType] = useState<TemplateCreateType>('generation');
  const [actionFilter, setActionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [generateTemplate, setGenerateTemplate] = useState<GenerateTemplate | null>(null);
  const [showGenerate, setShowGenerate] = useState(false);

  useEffect(() => {
    if (!data) return;
    setTemplates(
      data.templates.map((t) => ({
        ...t,
        folder: t.category,
        workflowEnabled: false,
        actionType: 'Document Generation',
        lastUsed: 'Not Generated',
        description: '',
        content: t.content ?? '',
      })),
    );
  }, [data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (actionFilter && t.actionType !== actionFilter) return false;
      if (statusFilter === 'generated' && t.lastUsed === 'Not Generated') return false;
      if (statusFilter === 'unused' && t.lastUsed !== 'Not Generated') return false;
      if (q && !t.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [templates, actionFilter, statusFilter, search]);

  const handleCreateTemplate = (type: TemplateCreateType) => {
    setTemplateType(type);
    setMenuOpen(false);
    setShowWizard(true);
  };

  const handleSaveTemplate = (templateData: SavedDocumentTemplate) => {
    const newTemplate: ListTemplate = {
      id: Date.now().toString(),
      name: templateData.name,
      description: templateData.description,
      category: 'Employee Letters',
      folder: 'Employee Letters',
      format: templateData.editorType === 'msword' ? 'DOCX' : 'HTML',
      updatedAt: new Date().toISOString().slice(0, 10),
      owner: 'HR',
      workflowEnabled: false,
      actionType:
        templateData.templateType === 'generation'
          ? 'Document Generation'
          : 'Upload Request',
      lastUsed: 'Not Generated',
      content: templateData.content,
    };
    setTemplates((prev) => [newTemplate, ...prev]);
    setShowWizard(false);
  };

  const handleGenerate = useCallback((template: ListTemplate) => {
    setGenerateTemplate({
      id: template.id,
      name: template.name,
      content: template.content || '',
    });
    setShowGenerate(true);
    setRowMenuId(null);
  }, []);

  const handleGenerated = useCallback((templateId: string) => {
    setTemplates((prev) =>
      prev.map((t) =>
        t.id === templateId
          ? { ...t, lastUsed: new Date().toISOString().slice(0, 10) }
          : t,
      ),
    );
  }, []);

  const columns: TableColumn<ListTemplate>[] = [
    {
      key: 'name',
      header: 'Document Name',
      render: (r) => (
        <div>
          <p className="font-medium text-brand-700">{r.name}</p>
          {r.description ? (
            <p className="text-xs text-surface-500">{r.description}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'folder',
      header: 'Folder',
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 text-sm text-surface-700">
          <Folder className="h-3.5 w-3.5 text-surface-400" />
          {r.folder || r.category}
        </span>
      ),
    },
    {
      key: 'workflowEnabled',
      header: 'Workflow Enabled',
      render: (r) => (r.workflowEnabled ? 'Yes' : 'No'),
    },
    {
      key: 'actionType',
      header: 'Action Type',
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 text-sm text-surface-700">
          <FileText className="h-3.5 w-3.5 text-surface-400" />
          {r.actionType || 'Document Generation'}
        </span>
      ),
    },
    {
      key: 'lastUsed',
      header: 'Last Used',
      render: (r) =>
        r.lastUsed === 'Not Generated' || !r.lastUsed
          ? 'Not Generated'
          : formatDate(r.lastUsed),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="relative flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => handleGenerate(r)}>
            {copy.buttons.generate}
          </Button>
          <button
            type="button"
            className="rounded-lg p-1.5 text-surface-500 hover:bg-surface-100"
            onClick={() => setRowMenuId((id) => (id === r.id ? null : r.id))}
          >
            <MoreVertical className="h-4 w-4" />
          </button>
          {rowMenuId === r.id && (
            <div className="absolute right-0 top-8 z-20 w-40 rounded-lg border border-surface-200 bg-white py-1 shadow-lg">
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-50"
                onClick={() => setRowMenuId(null)}
              >
                Edit Template
              </button>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-50"
                onClick={() => {
                  setTemplates((prev) => [
                    {
                      ...r,
                      id: `${r.id}-copy-${Date.now()}`,
                      name: `${r.name} (copy)`,
                    },
                    ...prev,
                  ]);
                  setRowMenuId(null);
                }}
              >
                Duplicate
              </button>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                onClick={() => {
                  setTemplates((prev) => prev.filter((t) => t.id !== r.id));
                  setRowMenuId(null);
                }}
              >
                Delete
              </button>
            </div>
          )}
        </div>
      ),
    },
  ];

  if (isLoading || !data) {
    return <p className="text-sm text-surface-500">Loading templates…</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-surface-900">
            {copy.documents.templatesTitle}
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-surface-500">
            {copy.documents.templatesDescription}
          </p>
        </div>
        <div className="relative">
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            rightIcon={<ChevronDown className="h-4 w-4" />}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {copy.documents.createTemplate}
          </Button>
          {menuOpen && (
            <div className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-surface-200 bg-white py-1 shadow-lg">
              <button
                type="button"
                className="block w-full px-4 py-2.5 text-left text-sm hover:bg-surface-50"
                onClick={() => handleCreateTemplate('generation')}
              >
                {copy.documents.createGeneration}
              </button>
              <button
                type="button"
                className="block w-full px-4 py-2.5 text-left text-sm hover:bg-surface-50"
                onClick={() => handleCreateTemplate('upload')}
              >
                {copy.documents.createUploadRequest}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-44 shrink-0">
          <Select
            label="Action Type"
            placeholder="All"
            options={copy.documents.actionTypeFilterOptions}
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          />
        </div>
        <div className="w-44 shrink-0">
          <Select
            label="Template Status"
            placeholder="All"
            options={copy.documents.templateStatusFilterOptions}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
        <div className="ml-auto w-full min-w-[200px] sm:w-64">
          <SearchBox placeholder="Search templates…" value={search} onChange={setSearch} />
        </div>
      </div>

      <DataTable columns={columns} data={filtered} />

      <CreateTemplateWizard
        open={showWizard}
        templateType={templateType}
        onClose={() => setShowWizard(false)}
        onSave={handleSaveTemplate}
      />

      <GenerateDocument
        open={showGenerate}
        template={generateTemplate}
        onClose={() => setShowGenerate(false)}
        onGenerated={handleGenerated}
      />
    </div>
  );
}
