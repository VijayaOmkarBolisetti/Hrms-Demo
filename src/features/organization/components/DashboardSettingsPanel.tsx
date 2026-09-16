import { useMemo, useState } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Tabs,
} from '@/components/ui';
import {
  canManageDashboardSettings,
  getLeavePoliciesForAdmin,
  getVisibleBranches,
  setLeaveIntimatePolicy,
  useSession,
} from '@/shared/data';
import { useQueryTab } from '@/shared/hooks/useRoutedTab';
import type { BranchLeavePolicy, LeaveIntimateMode } from '@/shared/types';
import { cn } from '@/shared/utils/cn';
import { HolidaysAdminPanel } from './HolidaysAdminPanel';

const INTIMATE_OPTIONS: { value: LeaveIntimateMode; label: string; hint: string }[] = [
  {
    value: 'branch',
    label: 'Branch only',
    hint: 'Leave/WFH intimations always go to the branch',
  },
];

export function DashboardSettingsPanel({ onBack }: { onBack: () => void }) {
  const { session } = useSession();
  const canManage = canManageDashboardSettings(session);
  const [subTab, setSubTab] = useQueryTab('dashboardTab', ['holidays', 'leavePolicy'], 'holidays');
  const branches = useMemo(
    () => getVisibleBranches(session).filter((b) => b.status === 'Active'),
    [session],
  );

  const [policies, setPolicies] = useState(() => getLeavePoliciesForAdmin(session));
  const [toast, setToast] = useState('');

  if (!canManage) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowBackIcon className="!text-[16px]" /> Back
        </Button>
        <p className="text-sm text-surface-500">
          Only org or branch admins can manage dashboard settings.
        </p>
      </div>
    );
  }

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const onPolicyChange = (branchIdKey: string, mode: LeaveIntimateMode) => {
    const branch = branches.find((b) => b.id === branchIdKey);
    const next: BranchLeavePolicy = {
      branchId: branchIdKey,
      branchName: branch?.name,
      intimateMode: mode,
    };
    setLeaveIntimatePolicy(next);
    setPolicies(getLeavePoliciesForAdmin(session));
    showToast('Leave/WFH policy updated');
  };

  const policiesToShow = session.isBranchAdmin
    ? policies.filter((p) => p.branchId === session.branchId)
    : policies;

  return (
    <div className="space-y-5">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
        >
          <ArrowBackIcon className="!text-[16px]" /> Organization settings
        </button>
        <h3 className="font-display text-base font-semibold text-surface-900">
          Dashboard settings
        </h3>
        <p className="text-sm text-surface-500">
          {session.isOrgAdmin
            ? 'Manage holidays and leave/WFH intimation policy for the organization.'
            : `Manage holidays and leave/WFH policy for ${session.branchName ?? 'your branch'} only.`}
        </p>
      </div>

      {toast ? (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
          {toast}
        </div>
      ) : null}

      <Tabs
        variant="underline"
        activeId={subTab}
        onChange={setSubTab}
        items={[
          {
            id: 'holidays',
            label: 'Holidays',
            content: (
              <div className="pt-2">
                <HolidaysAdminPanel />
              </div>
            ),
          },
          {
            id: 'leavePolicy',
            label: 'Leave / WFH policy',
            content: (
              <div className="pt-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Leave / WFH intimation policy</CardTitle>
                    <CardDescription>
                      Leave/WFH intimations are sent to the employee&apos;s branch.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {policiesToShow.map((policy) => (
                      <div
                        key={policy.branchId}
                        className="rounded-xl border border-surface-100 px-4 py-3"
                      >
                        <p className="text-sm font-semibold text-surface-800">
                          {policy.branchName ?? policy.branchId}
                        </p>
                        <div className="mt-3 grid gap-2 sm:grid-cols-3">
                          {INTIMATE_OPTIONS.map((opt) => {
                            const active = policy.intimateMode === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => onPolicyChange(policy.branchId, opt.value)}
                                className={cn(
                                  'rounded-xl border px-3 py-2.5 text-left transition',
                                  active
                                    ? 'border-brand-300 bg-brand-50'
                                    : 'border-surface-100 hover:border-brand-200',
                                )}
                              >
                                <p
                                  className={cn(
                                    'text-sm font-semibold',
                                    active ? 'text-brand-800' : 'text-surface-800',
                                  )}
                                >
                                  {opt.label}
                                </p>
                                <p className="mt-0.5 text-[11px] text-surface-500">{opt.hint}</p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
