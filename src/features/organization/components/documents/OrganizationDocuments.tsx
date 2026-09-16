import { Building2 } from 'lucide-react';
import { Card, CardContent, EmptyState } from '@/components/ui';
import { getOrgModuleUiCopy, useDocumentsQuery, useSession } from '@/shared/data';

export function OrganizationDocuments() {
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
          {copy.documents.orgDocsTitle}
        </h3>
        <p className="text-sm text-surface-500">{copy.documents.orgDocsDescription}</p>
      </div>
      <Card>
        <CardContent className="pt-8 pb-8">
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title={`${data.orgDocsPlaceholder.count} documents`}
            description={data.orgDocsPlaceholder.hint + '. ' + copy.documents.emptyOrg}
          />
        </CardContent>
      </Card>
    </div>
  );
}
