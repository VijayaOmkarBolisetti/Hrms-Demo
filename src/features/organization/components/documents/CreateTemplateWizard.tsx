import { useEffect, useMemo, useRef, useState } from 'react';
import mammoth from 'mammoth';
import { Editor } from '@toast-ui/react-editor';
import '@toast-ui/editor/dist/toastui-editor.css';
import { ChevronLeft, FileText, Upload, X } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { cn } from '@/shared/utils/cn';

export type TemplateEditorType = 'msword' | 'webeditor';
export type TemplateCreateType = 'generation' | 'upload';

export type SavedDocumentTemplate = {
  name: string;
  description: string;
  content: string;
  editorType: TemplateEditorType;
  templateType: TemplateCreateType;
  uploadedFileName?: string;
};

const PLACEHOLDER_GROUPS = [
  {
    title: 'Employee Basic',
    items: ['{{employee_name}}', '{{employee_id}}', '{{employee_email}}', '{{current_date}}'],
  },
  {
    title: 'Contact',
    items: ['{{phone_number}}', '{{address}}'],
  },
  {
    title: 'Job',
    items: ['{{designation}}', '{{department}}', '{{joining_date}}', '{{last_working_day}}'],
  },
  {
    title: 'Salary',
    items: ['{{salary}}', '{{ctc}}'],
  },
  {
    title: 'Org',
    items: ['{{organization_name}}', '{{branch}}'],
  },
];

const DEFAULT_WEB_CONTENT = `Date: {{current_date}}

{{employee_name}}
{{employee_email}}

Sub: [Document Subject Here]

Dear {{employee_name}},

We are pleased to inform you that you have been selected for the position of {{designation}} in our {{department}} department.

Your employment will commence from {{joining_date}}.

Your annual compensation will be {{salary}}.

We look forward to working with you.

With Regards,
HR Manager
Human Resources Department`;

const STEPS = ['SETUP', 'COMPOSE', 'FINALIZE'] as const;

type Props = {
  open: boolean;
  templateType: TemplateCreateType;
  onClose: () => void;
  onSave: (template: SavedDocumentTemplate) => void;
};

export function CreateTemplateWizard({ open, templateType, onClose, onSave }: Props) {
  const descriptionEditorRef = useRef<Editor>(null);
  const [step, setStep] = useState(1);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [editorType, setEditorType] = useState<TemplateEditorType>('webeditor');
  const [webEditorContent, setWebEditorContent] = useState(DEFAULT_WEB_CONTENT);
  const [documentHtml, setDocumentHtml] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setTemplateName('');
    setTemplateDescription('');
    setEditorType('webeditor');
    setWebEditorContent(DEFAULT_WEB_CONTENT);
    setDocumentHtml('');
    setUploadedFileName('');
    setUploadError('');
  }, [open, templateType]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const insertPlaceholder = (token: string) => {
    if (editorType === 'webeditor') {
      setWebEditorContent((prev) => `${prev}${prev.endsWith('\n') || !prev ? '' : ' '}${token}`);
      return;
    }
    setDocumentHtml((prev) => `${prev}<p>${token}</p>`);
  };

  const onUploadDocx = async (file: File) => {
    setUploadError('');
    if (!/\.(docx|doc)$/i.test(file.name)) {
      setUploadError('Please upload a .doc or .docx file.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setUploadError('File must be 20MB or smaller.');
      return;
    }
    try {
      const arrayBuffer = await file.arrayBuffer();
      const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
      setDocumentHtml(htmlResult.value || '');
      setUploadedFileName(file.name);
      setEditorType('msword');
    } catch {
      setUploadError('Could not read this Word file. Try another .docx.');
    }
  };

  const canContinueStep1 = templateName.trim().length > 0;
  const canContinueStep2 =
    editorType === 'msword' ? documentHtml.trim().length > 0 : webEditorContent.trim().length > 0;

  const handleSaveTemplate = () => {
    if (!templateName.trim()) return;
    let body = editorType === 'msword' ? documentHtml : webEditorContent;
    if (!body.trim()) return;

    if (editorType === 'webeditor') {
      body = body
        .split('\n')
        .map((line) => `<p>${line || '&nbsp;'}</p>`)
        .join('');
    }

    const htmlDocument = `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body>${body}</body></html>`;
    onSave({
      name: templateName.trim(),
      description: templateDescription.trim(),
      content: htmlDocument,
      editorType,
      templateType,
      uploadedFileName: uploadedFileName || undefined,
    });
  };

  const stepTitle = useMemo(() => STEPS[step - 1], [step]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-white">
      <header className="flex items-center justify-between gap-4 border-b border-surface-200 px-5 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-surface-500 hover:bg-surface-100"
          >
            <X className="h-5 w-5" />
          </button>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-surface-400">
              Step {step} / 3 — {stepTitle}
            </p>
            <h2 className="font-display text-base font-semibold text-surface-900">
              {templateType === 'generation'
                ? 'Document generation template'
                : 'Upload request template'}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {step > 1 && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ChevronLeft className="h-4 w-4" />}
              onClick={() => setStep((s) => s - 1)}
            >
              Back
            </Button>
          )}
          {step < 3 ? (
            <Button
              size="sm"
              disabled={step === 1 ? !canContinueStep1 : !canContinueStep2}
              onClick={() => {
                if (step === 1) {
                  const md = descriptionEditorRef.current?.getInstance()?.getMarkdown?.() ?? '';
                  setTemplateDescription(md || templateDescription);
                }
                setStep((s) => s + 1);
              }}
            >
              Continue
            </Button>
          ) : (
            <Button size="sm" onClick={handleSaveTemplate}>
              Save Template
            </Button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto bg-surface-50/60 p-5">
        {step === 1 && (
          <div className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-surface-200 bg-white p-6">
            <Input
              label="Template name"
              required
              placeholder="e.g. Salary revision letter"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
            />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">Description</label>
              <div className="overflow-hidden rounded-xl border border-surface-200">
                <Editor
                  ref={descriptionEditorRef}
                  initialValue={templateDescription || ' '}
                  previewStyle="vertical"
                  height="220px"
                  initialEditType="wysiwyg"
                  useCommandShortcut
                  hideModeSwitch
                  onChange={() => {
                    const md = descriptionEditorRef.current?.getInstance()?.getMarkdown?.() ?? '';
                    setTemplateDescription(md);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-[240px_1fr]">
            <aside className="rounded-2xl border border-surface-200 bg-white p-4">
              <p className="mb-3 text-sm font-semibold text-surface-800">Placeholder fields</p>
              <div className="space-y-4">
                {PLACEHOLDER_GROUPS.map((group) => (
                  <div key={group.title}>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-surface-400">
                      {group.title}
                    </p>
                    <div className="flex flex-col gap-1">
                      {group.items.map((token) => (
                        <button
                          key={token}
                          type="button"
                          onClick={() => insertPlaceholder(token)}
                          className="rounded-lg border border-surface-100 bg-surface-50 px-2.5 py-1.5 text-left font-mono text-[11px] text-brand-700 hover:border-brand-200 hover:bg-brand-50"
                        >
                          {token}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </aside>

            <div className="space-y-4 rounded-2xl border border-surface-200 bg-white p-4">
              <div className="inline-flex rounded-lg border border-surface-200 bg-surface-50 p-1">
                <button
                  type="button"
                  onClick={() => setEditorType('msword')}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium',
                    editorType === 'msword'
                      ? 'bg-white text-surface-900 shadow-sm'
                      : 'text-surface-500',
                  )}
                >
                  MS Word
                </button>
                <button
                  type="button"
                  onClick={() => setEditorType('webeditor')}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium',
                    editorType === 'webeditor'
                      ? 'bg-white text-surface-900 shadow-sm'
                      : 'text-surface-500',
                  )}
                >
                  Web Editor
                </button>
              </div>

              {editorType === 'msword' ? (
                <div className="space-y-3">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) void onUploadDocx(file);
                    }}
                    className={cn(
                      'flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-10 text-center',
                      dragOver ? 'border-brand-400 bg-brand-50/50' : 'border-surface-200 bg-surface-50',
                    )}
                  >
                    <Upload className="h-8 w-8 text-surface-400" />
                    <p className="text-sm font-medium text-surface-700">
                      Upload or drag-drop .docx / .doc (max 20MB)
                    </p>
                    <label className="cursor-pointer text-sm font-semibold text-brand-700 hover:underline">
                      Browse files
                      <input
                        type="file"
                        accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void onUploadDocx(file);
                        }}
                      />
                    </label>
                    {uploadedFileName && (
                      <p className="flex items-center gap-1.5 text-xs text-surface-500">
                        <FileText className="h-3.5 w-3.5" />
                        {uploadedFileName}
                      </p>
                    )}
                    {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
                  </div>
                  {documentHtml && (
                    <div
                      className="prose prose-sm max-h-80 overflow-auto rounded-xl border border-surface-200 bg-white p-4"
                      dangerouslySetInnerHTML={{ __html: documentHtml }}
                    />
                  )}
                </div>
              ) : (
                <Textarea
                  rows={16}
                  value={webEditorContent}
                  onChange={(e) => setWebEditorContent(e.target.value)}
                  className="font-mono text-sm"
                />
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-surface-200 bg-white p-6">
            <h3 className="font-display text-base font-semibold text-surface-900">Review & save</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-surface-100 py-2">
                <dt className="text-surface-500">Template Name</dt>
                <dd className="font-medium text-surface-900">{templateName}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-surface-100 py-2">
                <dt className="text-surface-500">Description</dt>
                <dd className="max-w-[60%] text-right text-surface-800">
                  {templateDescription || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-surface-100 py-2">
                <dt className="text-surface-500">Editor Type</dt>
                <dd className="font-medium text-surface-900">
                  {editorType === 'msword' ? 'MS Word' : 'Web Editor'}
                </dd>
              </div>
              {uploadedFileName && (
                <div className="flex justify-between gap-4 border-b border-surface-100 py-2">
                  <dt className="text-surface-500">Uploaded file</dt>
                  <dd className="font-medium text-surface-900">{uploadedFileName}</dd>
                </div>
              )}
            </dl>
            <p className="rounded-xl bg-brand-50 px-3 py-2.5 text-xs text-brand-800">
              Placeholders like {'{{employee_name}}'} stay in the template. They autofill when you
              Generate for an employee later.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
