import { FileText } from 'lucide-react';
import { Card, CardContent, EmptyState } from '@/components/ui';
import { getOrgModuleUiCopy, useDocumentsQuery, useSession } from '@/shared/data';

export function EmployeeDocuments() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const { data, isLoading } = useDocumentsQuery(session);

  if (isLoading || !data) {
    return <p className="text-sm text-surface-500">Loading…</p>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-display text-base font-semibold text-surface-900">
          {copy.documents.employeeDocsTitle}
        </h3>
        <p className="text-sm text-surface-500">{copy.documents.employeeDocsDescription}</p>
      </div>
      <Card>
        <CardContent className="pt-8 pb-8">
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title={`${data.employeeDocsPlaceholder.count} documents`}
            description={
              data.employeeDocsPlaceholder.hint + '. ' + copy.documents.emptyEmployee
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
