import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { Avatar, Button, Card } from '@/components/ui';
import {
  getOrgModuleUiCopy,
  useOrgTreeQuery,
  useSession,
  type OrgTreeNode,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

const NODE_W = 200;
const NODE_H = 76;
const GAP_X = 32;
const GAP_Y = 72;

function OrgPersonNode({
  data,
}: NodeProps<{ node: OrgTreeNode; collapsed?: boolean; childCount: number; isRoot: boolean }>) {
  const { node, collapsed, childCount, isRoot } = data;
  return (
    <div
      className={cn(
        'rounded-xl border bg-white px-3 py-2.5 shadow-sm',
        isRoot ? 'border-brand-300 ring-1 ring-brand-100' : 'border-surface-200',
        'w-[200px]',
      )}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !bg-sky-500 !border-white" />
      <div className="flex items-center gap-2.5">
        <Avatar name={node.name} src={node.avatar} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-surface-900">{node.name}</p>
          <p className="truncate text-xs text-surface-500">{node.designation}</p>
          <p className="truncate text-[11px] text-surface-400">{node.department}</p>
        </div>
      </div>
      {childCount > 0 && (
        <p className="mt-1.5 text-[10px] font-medium uppercase tracking-wide text-sky-600">
          {collapsed ? `${childCount} hidden` : `${childCount} reports`}
        </p>
      )}
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !bg-sky-500 !border-white" />
    </div>
  );
}

const nodeTypes = { orgPerson: OrgPersonNode };

function buildTreeLayout(
  all: OrgTreeNode[],
  collapsedIds: Set<string>,
  projectId: string,
): { nodes: Node[]; edges: Edge[] } {
  const filtered =
    projectId === 'all'
      ? all
      : all.filter((n) => !n.projectId || n.projectId === projectId || n.reportsTo == null);

  const byParent = new Map<string | null, OrgTreeNode[]>();
  for (const n of filtered) {
    const key = n.reportsTo;
    const list = byParent.get(key) ?? [];
    list.push(n);
    byParent.set(key, list);
  }

  const visible = new Set<string>();
  const walk = (id: string | null) => {
    const children = byParent.get(id) ?? [];
    for (const child of children) {
      visible.add(child.id);
      if (!collapsedIds.has(child.id)) walk(child.id);
    }
  };
  walk(null);

  const positions = new Map<string, { x: number; y: number }>();
  let leafIndex = 0;

  const layout = (id: string, depth: number): number => {
    const children = (byParent.get(id) ?? []).filter((c) => visible.has(c.id));
    if (children.length === 0 || collapsedIds.has(id)) {
      const x = leafIndex * (NODE_W + GAP_X);
      leafIndex += 1;
      positions.set(id, { x, y: depth * (NODE_H + GAP_Y) });
      return x;
    }
    const xs = children.map((c) => layout(c.id, depth + 1));
    const x = (Math.min(...xs) + Math.max(...xs)) / 2;
    positions.set(id, { x, y: depth * (NODE_H + GAP_Y) });
    return x;
  };

  const roots = byParent.get(null) ?? [];
  for (const root of roots) {
    if (visible.has(root.id)) layout(root.id, 0);
  }

  // Center the whole tree around x = 0 so fitView lands evenly.
  const xs = [...positions.values()].map((p) => p.x);
  if (xs.length > 0) {
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    for (const [id, pos] of positions) {
      positions.set(id, { x: pos.x - mid, y: pos.y });
    }
  }

  const nodes: Node[] = filtered
    .filter((n) => visible.has(n.id))
    .map((n) => {
      const childCount = (byParent.get(n.id) ?? []).length;
      const pos = positions.get(n.id) ?? { x: 0, y: 0 };
      return {
        id: n.id,
        type: 'orgPerson',
        position: pos,
        data: {
          node: n,
          collapsed: collapsedIds.has(n.id),
          childCount,
          isRoot: n.reportsTo == null,
        },
        style: { width: NODE_W },
        draggable: false,
      };
    });

  const edges: Edge[] = filtered
    .filter((n) => n.reportsTo && visible.has(n.id) && visible.has(n.reportsTo))
    .map((n) => ({
      id: `e-${n.reportsTo}-${n.id}`,
      source: n.reportsTo as string,
      target: n.id,
      type: 'smoothstep',
      animated: false,
      style: { stroke: '#38bdf8', strokeWidth: 1.5 },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 14,
        height: 14,
        color: '#38bdf8',
      },
    }));

  return { nodes, edges };
}

function FitViewSync({ layoutKey }: { layoutKey: string }) {
  const { fitView } = useReactFlow();

  useEffect(() => {
    const id = window.setTimeout(() => {
      fitView({ padding: 0.28, duration: 280, maxZoom: 1.05, minZoom: 0.45 });
    }, 40);
    return () => window.clearTimeout(id);
  }, [layoutKey, fitView]);

  return null;
}

function OrgTreeCanvas({
  tree,
  collapsedIds,
  onNodeClick,
}: {
  tree: OrgTreeNode[];
  collapsedIds: Set<string>;
  onNodeClick: (event: MouseEvent, node: Node) => void;
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const layoutKey = useMemo(
    () => `${[...collapsedIds].sort().join(',')}|${tree.length}`,
    [collapsedIds, tree.length],
  );

  useEffect(() => {
    const laid = buildTreeLayout(tree, collapsedIds, 'all');
    setNodes(laid.nodes);
    setEdges(laid.edges);
  }, [tree, collapsedIds, setNodes, setEdges]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={onNodeClick}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.22, maxZoom: 1.05, minZoom: 0.45 }}
      minZoom={0.35}
      maxZoom={1.5}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable
      panOnScroll
      zoomOnScroll
      proOptions={{ hideAttribution: true }}
      className="bg-surface-50"
    >
      <Background gap={20} size={1} color="#e2e8f0" />
      <Controls showInteractive={false} className="!shadow-md !border-surface-200 !bg-white" />
      <MiniMap
        nodeColor="#93c5fd"
        maskColor="rgba(15, 23, 42, 0.06)"
        className="!rounded-lg !border !border-surface-200 !bg-white !shadow-sm"
      />
      <FitViewSync layoutKey={layoutKey} />
    </ReactFlow>
  );
}

export function OrganizationTree() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const { data: tree = [], isLoading } = useOrgTreeQuery(session);

  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  const managersWithReports = useMemo(() => {
    const ids = new Set<string>();
    for (const n of tree) {
      if (n.reportsTo) ids.add(n.reportsTo);
    }
    return ids;
  }, [tree]);

  const expandAll = useCallback(() => setCollapsedIds(new Set()), []);
  const collapseAll = useCallback(() => {
    setCollapsedIds(new Set(managersWithReports));
  }, [managersWithReports]);

  const onNodeClick = useCallback(
    (_: MouseEvent, node: Node) => {
      if (!managersWithReports.has(node.id)) return;
      setCollapsedIds((prev) => {
        const next = new Set(prev);
        if (next.has(node.id)) next.delete(node.id);
        else next.add(node.id);
        return next;
      });
    },
    [managersWithReports],
  );

  if (isLoading) {
    return <p className="text-sm text-surface-500">Loading org structure…</p>;
  }

  return (
    <Card className="overflow-hidden">
      <div className="relative h-[min(68vh,720px)] min-h-[480px] w-full">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-end p-3 sm:p-4">
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2 rounded-xl border border-surface-200 bg-white/95 p-2 shadow-sm backdrop-blur">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<ChevronsUpDown className="h-4 w-4" />}
              onClick={expandAll}
            >
              {copy.buttons.expandAll}
            </Button>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<ChevronsDownUp className="h-4 w-4" />}
              onClick={collapseAll}
            >
              {copy.buttons.collapseAll}
            </Button>
          </div>
        </div>

        <ReactFlowProvider>
          <OrgTreeCanvas
            tree={tree}
            collapsedIds={collapsedIds}
            onNodeClick={onNodeClick}
          />
        </ReactFlowProvider>
      </div>
    </Card>
  );
}
