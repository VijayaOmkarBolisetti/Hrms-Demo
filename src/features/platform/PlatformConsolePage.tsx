import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Modal,
  Select,
  Tabs,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import { billingCycleOptions, subscriptionHealth, usePlatform, useSession } from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';
import { OrgModuleAccessModal } from './OrgModuleAccessModal';
import type { Organization } from '@/shared/types';

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString('en-IN')}`;
  }
}

type PlatformTab = 'overview' | 'organizations' | 'subscriptions';

const TAB_PATH: Record<PlatformTab, string> = {
  overview: '/platform',
  organizations: '/platform/organizations',
  subscriptions: '/platform/subscriptions',
};

export function PlatformConsolePage({
  initialTab = 'overview',
}: {
  initialTab?: PlatformTab;
}) {
  const navigate = useNavigate();
  const { session, isAuthenticated } = useSession();
  const { customerOrganizations, subscriptions, plans, createOrganization } = usePlatform();
  const [tab, setTab] = useState<PlatformTab>(initialTab);
  const [createOpen, setCreateOpen] = useState(false);
  const [moduleOrg, setModuleOrg] = useState<Organization | null>(null);
  const [toast, setToast] = useState('');

  const [name, setName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [code, setCode] = useState('');
  const [country, setCountry] = useState('India');
  const [industry, setIndustry] = useState('IT Services');
  const [planId, setPlanId] = useState(plans[1]?.id ?? plans[0]?.id ?? '');
  const [seats, setSeats] = useState('100');
  const [billingCycle, setBillingCycle] = useState<'Monthly' | 'Annual'>('Annual');
  const [orgAdminEmail, setOrgAdminEmail] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const stats = useMemo(() => {
    const active = subscriptions.filter((s) => s.status === 'Active').length;
    const trial = subscriptions.filter((s) => s.status === 'Trial').length;
    const expiring = subscriptions.filter((s) => {
      const h = subscriptionHealth(s);
      return h.tone === 'warning' && s.status !== 'Trial';
    }).length;
    const seatsTotal = subscriptions.reduce((a, s) => a + s.seatsPurchased, 0);
    const revenue = subscriptions
      .filter((s) => s.status === 'Active')
      .reduce((a, s) => a + s.amount, 0);
    return {
      active,
      trial,
      expiring,
      seats: seatsTotal,
      orgs: customerOrganizations.length,
      revenue,
      currency: subscriptions[0]?.currency ?? 'INR',
    };
  }, [subscriptions, customerOrganizations]);

  if (!isAuthenticated || !session.isSuperAdmin) {
    return <Navigate to="/login" replace />;
  }

  const changeTab = (id: string) => {
    const next = id as PlatformTab;
    setTab(next);
    navigate(TAB_PATH[next]);
  };

  const resetForm = () => {
    setName('');
    setLegalName('');
    setCode('');
    setCountry('India');
    setIndustry('IT Services');
    setPlanId(plans[1]?.id ?? plans[0]?.id ?? '');
    setSeats('100');
    setBillingCycle('Annual');
    setOrgAdminEmail('');
  };

  const submitCreate = () => {
    if (!name.trim() || !code.trim()) {
      setToast('Organization name and code are required');
      setTimeout(() => setToast(''), 2000);
      return;
    }
    if (!orgAdminEmail.trim() || !orgAdminEmail.includes('@')) {
      setToast('Org Admin email is required');
      setTimeout(() => setToast(''), 2000);
      return;
    }
    try {
      const result = createOrganization({
        name,
        legalName: legalName || name,
        code,
        country,
        industry,
        planId,
        seats: Number(seats) || 50,
        billingCycle,
        orgAdminEmail,
      });
      setCreateOpen(false);
      resetForm();
      setToast(
        `Provisioned ${result.organization.name}. Org Admin: ${result.adminEmail} · password ${result.adminPassword}`,
      );
      setTimeout(() => setToast(''), 6000);
      changeTab('organizations');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Could not provision organization');
      setTimeout(() => setToast(''), 3000);
    }
  };

  return (
    <PageLayout>
      {toast && (
        <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
          {toast}
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-surface-900">
            Platform Console
          </h1>
          <p className="mt-1 text-sm text-surface-500">
            Companies using this product · subscriptions · new tenant setup
          </p>
        </div>
        <Button leftIcon={<AddIcon className="!text-[18px]" />} onClick={() => setCreateOpen(true)}>
          Create organization
        </Button>
      </div>

      <Tabs
        activeId={tab}
        onChange={changeTab}
        variant="pills"
        items={[
          {
            id: 'overview',
            label: 'Overview',
            content: (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  <Card>
                    <CardContent className="pt-5">
                      <p className="text-xs text-surface-500">Companies on platform</p>
                      <p className="mt-1 font-display text-3xl font-semibold">{stats.orgs}</p>
                      <p className="mt-1 text-[11px] text-surface-400">
                        {customerOrganizations.length === 0
                          ? 'No customer tenants yet'
                          : customerOrganizations
                              .slice(0, 3)
                              .map((o) => o.name)
                              .join(', ') +
                            (customerOrganizations.length > 3 ? ', and more' : '')}
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-5">
                      <p className="text-xs text-surface-500">Active subscriptions</p>
                      <p className="mt-1 font-display text-3xl font-semibold text-success-700">
                        {stats.active}
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-5">
                      <p className="text-xs text-surface-500">Trials</p>
                      <p className="mt-1 font-display text-3xl font-semibold text-warning-700">
                        {stats.trial}
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-5">
                      <p className="text-xs text-surface-500">Seats sold</p>
                      <p className="mt-1 font-display text-3xl font-semibold">{stats.seats}</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-5">
                      <p className="text-xs text-surface-500">Subscription revenue</p>
                      <p className="mt-1 font-display text-2xl font-semibold text-brand-800">
                        {money(stats.revenue, stats.currency)}
                      </p>
                      <p className="mt-1 text-[11px] text-surface-400">Paid contract value</p>
                    </CardContent>
                  </Card>
                </div>

                {stats.expiring > 0 && (
                  <div className="flex items-start gap-2 rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800">
                    <WarningAmberOutlinedIcon className="!text-[20px]" />
                    {stats.expiring} subscription(s) expire within 30 days — review renewals.
                  </div>
                )}

                <Card>
                  <CardContent className="pt-5">
                    <h2 className="font-display text-base font-semibold text-surface-900">
                      Who is using the product
                    </h2>
                    <p className="mt-1 text-xs text-surface-500">
                      Each company runs its own HRMS. Org Admins manage branches, employees, and
                      roles inside their tenant.
                    </p>
                    <div className="mt-3 space-y-2">
                      {subscriptions.map((s) => {
                        const health = subscriptionHealth(s);
                        return (
                          <div
                            key={s.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-100 px-3 py-2.5"
                          >
                            <div>
                              <p className="text-sm font-semibold text-surface-800">
                                {s.organizationName}
                              </p>
                              <p className="text-xs text-surface-500">
                                {s.planName} · {money(s.amount, s.currency)} · valid till{' '}
                                {formatDate(s.endDate)}
                              </p>
                            </div>
                            <Badge
                              variant={
                                health.tone === 'success'
                                  ? 'success'
                                  : health.tone === 'warning'
                                    ? 'warning'
                                    : 'danger'
                              }
                            >
                              {health.label}
                              {health.days >= 0 ? ` · ${health.days}d` : ''}
                            </Badge>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ),
          },
          {
            id: 'organizations',
            label: 'Organizations',
            content: (
              <Card>
                <CardContent className="pt-5">
                  <div className="mb-4 flex items-center gap-2">
                    <BusinessOutlinedIcon className="text-brand-600" />
                    <h2 className="font-display text-base font-semibold">
                      Customer organizations
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-surface-100 text-xs uppercase text-surface-400">
                          <th className="pb-2 font-medium">Organization</th>
                          <th className="pb-2 font-medium">Code</th>
                          <th className="pb-2 font-medium">Country</th>
                          <th className="pb-2 font-medium">Employees</th>
                          <th className="pb-2 font-medium">Status</th>
                          <th className="pb-2 font-medium">Modules</th>
                        </tr>
                      </thead>
                      <tbody>
                        {customerOrganizations.map((o) => (
                          <tr key={o.id} className="border-b border-surface-50 last:border-0">
                            <td className="py-3">
                              <p className="font-semibold text-surface-800">{o.name}</p>
                              <p className="text-xs text-surface-500">{o.legalName}</p>
                            </td>
                            <td className="py-3">{o.code}</td>
                            <td className="py-3">{o.country}</td>
                            <td className="py-3 tabular-nums">{o.activeEmployees}</td>
                            <td className="py-3">
                              <Badge variant={o.status === 'Active' ? 'success' : 'neutral'}>
                                {o.status}
                              </Badge>
                            </td>
                            <td className="py-3">
                              <Button size="sm" variant="outline" onClick={() => setModuleOrg(o)}>
                                Manage access
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'subscriptions',
            label: 'Subscriptions',
            content: (
              <Card>
                <CardContent className="pt-5">
                  <div className="mb-4 flex items-center gap-2">
                    <CreditCardOutlinedIcon className="text-brand-600" />
                    <h2 className="font-display text-base font-semibold">
                      Purchases, amount paid & validity
                    </h2>
                  </div>
                  <div className="space-y-3">
                    {subscriptions.map((s) => {
                      const health = subscriptionHealth(s);
                      const seatPct = Math.min(
                        100,
                        Math.round((s.seatsUsed / Math.max(1, s.seatsPurchased)) * 100),
                      );
                      return (
                        <div key={s.id} className="rounded-2xl border border-surface-100 p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-surface-900">
                                {s.organizationName}
                              </p>
                              <p className="mt-0.5 text-xs text-surface-500">
                                {s.planName} · {s.billingCycle} · purchased{' '}
                                {formatDate(s.purchasedOn)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={
                                  health.tone === 'success'
                                    ? 'success'
                                    : health.tone === 'warning'
                                      ? 'warning'
                                      : 'danger'
                                }
                              >
                                {s.status}
                              </Badge>
                              <span className="text-sm font-semibold text-surface-800">
                                {money(s.amount, s.currency)}
                              </span>
                            </div>
                          </div>
                          <div className="mt-3 grid gap-3 sm:grid-cols-3">
                            <div>
                              <p className="text-[11px] text-surface-400">Validity</p>
                              <p className="text-sm font-medium text-surface-800">
                                {formatDate(s.startDate)} – {formatDate(s.endDate)}
                              </p>
                              <p className="text-xs text-surface-500">
                                {health.days >= 0
                                  ? `${health.days} days remaining`
                                  : 'Expired'}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] text-surface-400">Seats</p>
                              <p className="text-sm font-medium text-surface-800">
                                {s.seatsUsed} / {s.seatsPurchased} used ({seatPct}%)
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] text-surface-400">Auto renew</p>
                              <p className="inline-flex items-center gap-1 text-sm font-medium text-surface-800">
                                {s.autoRenew ? (
                                  <>
                                    <VerifiedOutlinedIcon className="!text-[16px] text-success-600" />
                                    Enabled
                                  </>
                                ) : (
                                  'Off'
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ),
          },
        ]}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Provision organization"
        description="Create a customer company, attach a plan, and set the Org Admin login. That admin can add branches, branch admins, and employees."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submitCreate}>Create & subscribe</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Organization name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Acme Corp"
            required
          />
          <Input
            label="Legal name"
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
          />
          <Input
            label="Org code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ACM"
            required
          />
          <Input
            label="Org Admin email"
            type="email"
            value={orgAdminEmail}
            onChange={(e) => setOrgAdminEmail(e.target.value)}
            placeholder="org.admin@acme.com"
            required
            helper="Login email for the Org Admin (password Employee@123)"
          />
          <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
          <Input label="Industry" value={industry} onChange={(e) => setIndustry(e.target.value)} />
          <Input
            label="Seats"
            type="number"
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
          />
          <Select
            label="Plan"
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
            options={plans.map((p) => ({
              label: `${p.name} · ${money(p.monthlyPrice, p.currency)}/mo`,
              value: p.id,
            }))}
          />
          <Select
            label="Billing cycle"
            value={billingCycle}
            onChange={(e) => setBillingCycle(e.target.value as 'Monthly' | 'Annual')}
            options={billingCycleOptions}
          />
        </div>
      </Modal>

      <OrgModuleAccessModal
        open={moduleOrg != null}
        onClose={() => setModuleOrg(null)}
        organizationId={moduleOrg?.id ?? ''}
        organizationName={moduleOrg?.name ?? ''}
      />
    </PageLayout>
  );
}
