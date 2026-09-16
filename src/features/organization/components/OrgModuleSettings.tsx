import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatusChip,
} from '@/components/ui';
import {
  getOrgModuleUiCopy,
  useOrgSettingsCardsQuery,
  useSession,
} from '@/shared/data';
import { useQueryParam } from '@/shared/hooks/useRoutedTab';
import { DashboardSettingsPanel } from './DashboardSettingsPanel';

export function OrgModuleSettings() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const { data: cards = [], isLoading } = useOrgSettingsCardsQuery(session);
  const [panel, setPanel] = useQueryParam('panel');
  const org = session.organization;

  if (isLoading) {
    return <p className="text-sm text-surface-500">Loading settings…</p>;
  }

  if (panel === 'dashboard') {
    return <DashboardSettingsPanel onBack={() => setPanel(null)} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-base font-semibold text-surface-900">
          {copy.settings.title}
        </h3>
        <p className="text-sm text-surface-500">{copy.settings.description}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const inner = (
            <>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>{card.title}</CardTitle>
                  <ChevronRight className="h-4 w-4 shrink-0 text-surface-400" />
                </div>
                <CardDescription>{card.description}</CardDescription>
              </CardHeader>
            </>
          );

          if (card.action === 'view-details') {
            return (
              <Card key={card.id} className="transition hover:border-brand-200">
                <a href={card.href} className="block">
                  {inner}
                </a>
              </Card>
            );
          }

          return (
            <Card key={card.id} className="transition hover:border-brand-200">
              <Link to={card.href} className="block">
                {inner}
              </Link>
            </Card>
          );
        })}
      </div>

      <Card id="org-details">
        <CardHeader>
          <div>
            <CardTitle>{copy.settings.orgDetailsTitle}</CardTitle>
            <CardDescription>{copy.settings.orgDetailsDescription}</CardDescription>
          </div>
          <StatusChip status={org.status} />
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              [copy.settings.detailFields.name, org.name],
              [copy.settings.detailFields.legalName, org.legalName],
              [copy.settings.detailFields.code, org.code],
              [copy.settings.detailFields.country, org.country],
              [copy.settings.detailFields.industry, org.industry],
              [copy.settings.detailFields.headquarters, org.headquarters],
              [copy.settings.detailFields.workWeek, org.workWeek],
              [copy.settings.detailFields.payroll, org.payrollCycle],
              [copy.settings.detailFields.timezone, org.timezone],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-surface-50 px-4 py-3">
                <dt className="text-xs text-surface-500">{label}</dt>
                <dd className="mt-1 text-sm font-medium text-surface-800">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex items-center gap-2">
            <Badge variant="brand">{org.code}</Badge>
            <span className="text-xs text-surface-500">{org.website}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
