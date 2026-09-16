import { useEffect, useMemo, useState } from 'react';
import { Button, Checkbox, Modal, Select } from '@/components/ui';
import {
  clearBranchModuleOverride,
  DEFAULT_ORG_MODULES,
  getOrgModuleAccess,
  HRMS_MODULES,
  listBranchesForModuleUi,
  setBranchModules,
  setOrgModules,
  type HrmsModuleId,
  type OrgModuleAccess,
} from '@/shared/data';

export function OrgModuleAccessModal({
  open,
  onClose,
  organizationId,
  organizationName,
}: {
  open: boolean;
  onClose: () => void;
  organizationId: string;
  organizationName: string;
}) {
  const [access, setAccess] = useState<OrgModuleAccess>(() => getOrgModuleAccess(organizationId));
  const [branchId, setBranchId] = useState('');
  const [toast, setToast] = useState('');

  const branches = useMemo(() => listBranchesForModuleUi(organizationId), [organizationId, open]);

  useEffect(() => {
    if (!open) return;
    setAccess(getOrgModuleAccess(organizationId));
    setBranchId('');
    setToast('');
  }, [open, organizationId]);

  const editingModules: HrmsModuleId[] =
    branchId && access.branchModules?.[branchId]
      ? access.branchModules[branchId]
      : access.modules;

  const usingBranchOverride = Boolean(branchId && access.branchModules?.[branchId]);

  const reload = () => setAccess(getOrgModuleAccess(organizationId));

  const persist = (next: HrmsModuleId[]) => {
    if (branchId) setBranchModules(organizationId, branchId, next);
    else setOrgModules(organizationId, next);
    reload();
    setToast('Saved');
    window.setTimeout(() => setToast(''), 1500);
  };

  const toggle = (moduleId: HrmsModuleId) => {
    const base =
      branchId && !access.branchModules?.[branchId]
        ? [...access.modules]
        : [...editingModules];
    const next = base.includes(moduleId)
      ? base.filter((m) => m !== moduleId)
      : [...base, moduleId];
    persist(next);
  };

  const enableAll = () => persist(HRMS_MODULES.map((m) => m.id));

  const resetDefaults = () => {
    if (branchId) {
      clearBranchModuleOverride(organizationId, branchId);
      reload();
      setToast('Branch override cleared');
      window.setTimeout(() => setToast(''), 1500);
      return;
    }
    persist([...DEFAULT_ORG_MODULES]);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Module access · ${organizationName}`}
      description="All modules are on by default. Turn off any this organization (or branch) should not use."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={resetDefaults}>
            {branchId ? 'Clear branch override' : 'Reset to all on'}
          </Button>
          <Button variant="outline" onClick={enableAll}>
            Enable all
          </Button>
          <Button onClick={onClose}>Done</Button>
        </>
      }
    >
      <div className="space-y-4">
        {toast ? (
          <p className="rounded-lg border border-success-200 bg-success-50 px-3 py-2 text-xs text-success-800">
            {toast}
          </p>
        ) : null}

        <Select
          label="Scope"
          options={[
            { label: 'Entire organization', value: '' },
            ...branches.map((b) => ({
              label: `Branch · ${b.name}`,
              value: b.id,
            })),
          ]}
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
        />

        {branchId ? (
          <p className="text-xs text-surface-500">
            {usingBranchOverride
              ? 'Branch override is active — these modules apply only to this branch.'
              : 'No branch override yet. Toggle a module to create one (starts from the org list).'}
          </p>
        ) : (
          <p className="text-xs text-surface-500">
            Uncheck a module to hide it from this tenant’s nav, routes, and related tabs.
          </p>
        )}

        <div className="grid gap-2 sm:grid-cols-2">
          {HRMS_MODULES.map((mod) => (
            <div
              key={mod.id}
              className="rounded-xl border border-surface-100 bg-surface-50/60 px-3 py-2"
            >
              <Checkbox
                label={mod.label}
                checked={editingModules.includes(mod.id)}
                onCheckedChange={() => toggle(mod.id)}
                align="center"
              />
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
