import { useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import { Button, Drawer, PageHeader, StatusChip, Tabs } from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  ASSET_ADMIN_TABS,
  ASSET_EMPLOYEE_TABS,
  getAssetsForSession,
  useSession,
} from '@/shared/data';
import type { Asset, AssetAcknowledgement, AssetRequest } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';
import { usePathTab } from '@/shared/hooks/useRoutedTab';
import { AssignedAssetsPanel } from './components/AssignedAssetsPanel';
import { AssetSummaryPanel } from './components/AssetSummaryPanel';
import { AssetAckPanel, AssetRequestsPanel } from './components/AssetRequestsAckPanels';
import {
  AssetCategoriesPanel,
  AssetListPanel,
  AssetReportsPanel,
  AssetSettingsPanel,
  MyAssetsPanel,
} from './components/AssetAdminPanels';
import {
  AddAssetModal,
  RequestAssetModal,
  TotalAssetsDrawer,
  ViewRequestDrawer,
} from './components/AssetActions';

export function AssetsPage() {
  const { session } = useSession();
  const isEmployee = session.isEmployee;

  const validIds = isEmployee ? [...ASSET_EMPLOYEE_TABS] : [...ASSET_ADMIN_TABS];

  const [tab, setTab] = usePathTab({
    basePath: '/assets',
    validIds,
    defaultId: isEmployee ? 'assigned' : 'summary',
  });

  const [tick, setTick] = useState(0);
  const [selected, setSelected] = useState<Asset | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [totalOpen, setTotalOpen] = useState(false);
  const [viewRequest, setViewRequest] = useState<AssetRequest | null>(null);
  const [viewAck, setViewAck] = useState<AssetAcknowledgement | null>(null);

  const assets = useMemo(() => {
    void tick;
    return getAssetsForSession(session);
  }, [session, tick]);

  const refresh = () => setTick((n) => n + 1);

  const openRequestModal = () => {
    setViewRequest(null);
    setViewAck(null);
    setRequestOpen(true);
  };

  const adminItems = [
    {
      id: 'summary',
      label: 'Summary',
      content: (
        <AssetSummaryPanel
          assets={assets}
          organizationId={session.organization.id}
          onNavigate={setTab}
          onOpenTotalAssets={() => setTotalOpen(true)}
        />
      ),
    },
    {
      id: 'assigned',
      label: 'Assigned Assets',
      content: <AssignedAssetsPanel session={session} onSelectAsset={setSelected} />,
    },
    {
      id: 'requests',
      label: 'Asset Requests',
      content: (
        <AssetRequestsPanel
          session={session}
          refreshKey={tick}
          onNewRequest={openRequestModal}
          onViewRequest={(r) => {
            setViewAck(null);
            setViewRequest(r);
          }}
        />
      ),
    },
    {
      id: 'acknowledgement',
      label: 'Asset Acknowledgement',
      content: (
        <AssetAckPanel
          session={session}
          onViewRequest={(ack) => {
            setViewRequest(null);
            setViewAck(ack);
          }}
        />
      ),
    },
    {
      id: 'list',
      label: 'Asset List',
      content: (
        <AssetListPanel
          assets={assets}
          onSelect={setSelected}
          onAdd={() => setAddOpen(true)}
        />
      ),
    },
    {
      id: 'categories',
      label: 'Asset Categories & Asset Types',
      content: (
        <AssetCategoriesPanel
          organizationId={session.organization.id}
          assets={assets}
          onSelectAsset={setSelected}
        />
      ),
    },
    {
      id: 'reports',
      label: 'Reports',
      content: <AssetReportsPanel assets={assets} />,
    },
    {
      id: 'settings',
      label: 'Settings',
      content: <AssetSettingsPanel />,
    },
  ];

  const employeeItems = [
    {
      id: 'assigned',
      label: 'My Assets',
      content: (
        <MyAssetsPanel
          assets={assets.filter((a) => a.status === 'Assigned')}
          onSelect={setSelected}
        />
      ),
    },
    {
      id: 'requests',
      label: 'My Requests',
      content: (
        <AssetRequestsPanel
          session={session}
          refreshKey={tick}
          onNewRequest={openRequestModal}
          onViewRequest={(r) => {
            setViewAck(null);
            setViewRequest(r);
          }}
        />
      ),
    },
  ];

  return (
    <PageLayout>
      <PageHeader
        title={isEmployee ? 'My Assets' : 'Asset management'}
        subtitle={
          isEmployee
            ? 'Devices assigned to you and your open requests'
            : session.isBranchAdmin
              ? `Assets for ${session.branchName ?? 'your branch'}`
              : 'Track inventory, assignments, requests, and acknowledgements'
        }
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Assets' }]}
        actions={
          isEmployee ? (
            <Button variant="outline" onClick={openRequestModal}>
              Request asset
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={openRequestModal}>
                New request
              </Button>
              <Button leftIcon={<AddIcon className="!text-[18px]" />} onClick={() => setAddOpen(true)}>
                Add asset
              </Button>
            </div>
          )
        }
      />

      <Tabs activeId={tab} onChange={setTab} items={isEmployee ? employeeItems : adminItems} />

      <AddAssetModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        session={session}
        onCreated={(asset) => {
          refresh();
          setSelected(asset);
        }}
      />

      <RequestAssetModal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        session={session}
        onCreated={(req) => {
          refresh();
          setViewRequest(req);
          setTab('requests');
        }}
      />

      <TotalAssetsDrawer
        open={totalOpen}
        onClose={() => setTotalOpen(false)}
        assets={assets}
        onSelectAsset={(asset) => {
          setSelected(asset);
        }}
      />

      <ViewRequestDrawer
        open={!!viewRequest || !!viewAck}
        onClose={() => {
          setViewRequest(null);
          setViewAck(null);
        }}
        session={session}
        request={viewRequest}
        acknowledgement={viewAck}
      />

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name || 'Asset'}
        description={selected?.assetCode}
      >
        {selected && (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Asset ID</dt>
              <dd className="font-mono text-xs font-medium text-surface-800">
                {selected.assetCode}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Category</dt>
              <dd className="font-medium text-surface-800">{selected.category}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Type</dt>
              <dd className="font-medium text-surface-800">{selected.typeName || '—'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Serial</dt>
              <dd className="font-medium text-surface-800">{selected.serialNumber}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Assigned to</dt>
              <dd className="font-medium text-surface-800">{selected.assignedTo || '—'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Assigned on</dt>
              <dd className="font-medium text-surface-800">
                {selected.assignedOn ? formatDate(selected.assignedOn) : '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Location</dt>
              <dd className="font-medium text-surface-800">{selected.location || '—'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Condition</dt>
              <dd className="font-medium text-surface-800">{selected.condition}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Status</dt>
              <dd>
                <StatusChip status={selected.status} />
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Purchase date</dt>
              <dd className="font-medium text-surface-800">
                {formatDate(selected.purchaseDate)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-surface-500">Warranty until</dt>
              <dd className="font-medium text-surface-800">
                {selected.warranty ? formatDate(selected.warranty) : '—'}
              </dd>
            </div>
          </dl>
        )}
      </Drawer>
    </PageLayout>
  );
}
