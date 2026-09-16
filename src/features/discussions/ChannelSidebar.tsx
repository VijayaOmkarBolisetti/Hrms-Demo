import { useEffect, useMemo, useRef, useState } from 'react';
import CheckIcon from '@mui/icons-material/Check';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import TagIcon from '@mui/icons-material/Tag';
import { discussionChannels, discussionCopy } from '@/shared/data';
import type { Branch } from '@/shared/types';
import { cn, getInitials } from '@/shared/utils/cn';

const copy = discussionCopy;

function BranchHeader({
  branch,
  branches,
  canSelect,
  onSelect,
}: {
  branch: Branch | null;
  branches: Branch[];
  canSelect: boolean;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  if (!canSelect) {
    return (
      <div className="discussion-board-border border-b px-4 py-4">
        <p className="truncate text-sm font-semibold text-surface-900">
          {branch?.name ?? copy.selectBranch}
        </p>
        <p className="discussion-board-muted mt-0.5 truncate text-[11px]">
          {branch ? `${branch.city} · ${branch.code}` : copy.branchLockedHint}
        </p>
      </div>
    );
  }

  return (
    <div ref={ref} className="discussion-board-border relative border-b px-3 py-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="discussion-board-hover flex w-full items-start gap-2 rounded-xl px-2 py-1.5 text-left transition"
      >
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-xs font-bold text-white">
          {getInitials(branch?.code || branch?.name || 'BR')}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-surface-900">
            {branch?.name ?? copy.selectBranch}
          </p>
          <p className="discussion-board-muted mt-0.5 truncate text-[11px]">
            {branch ? `${branch.city} · ${branch.code}` : copy.orgAdminHint}
          </p>
        </div>
        <KeyboardArrowDownIcon
          className={cn(
            'discussion-board-muted mt-1 !text-[20px] transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      {open ? (
        <div className="discussion-board-elevated absolute left-3 right-3 top-[calc(100%-4px)] z-30 max-h-64 overflow-y-auto rounded-xl border py-1 shadow-xl scrollbar-thin">
          {branches.map((item) => {
            const active = item.id === branch?.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition',
                  active
                    ? 'discussion-board-active font-medium text-brand-700'
                    : 'discussion-board-hover text-surface-700',
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface-200 text-[10px] font-bold text-surface-700">
                  {getInitials(item.code || item.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.name}</span>
                  <span className="discussion-board-muted block truncate text-[11px]">
                    {item.city} · {item.code}
                  </span>
                </span>
                {active ? <CheckIcon className="!text-[16px] text-brand-600" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function ChannelSidebar({
  branch,
  branches,
  canSelectBranch,
  onSelectBranch,
  channelId,
  onSelectChannel,
  memberCount,
}: {
  branch: Branch | null;
  branches: Branch[];
  canSelectBranch: boolean;
  onSelectBranch: (id: string) => void;
  channelId: string;
  onSelectChannel: (id: string) => void;
  memberCount: number;
}) {
  const categories = useMemo(() => {
    const map = new Map<string, typeof discussionChannels>();
    for (const ch of discussionChannels) {
      const list = map.get(ch.category) ?? [];
      list.push(ch);
      map.set(ch.category, list);
    }
    return [...map.entries()];
  }, []);

  return (
    <aside className="discussion-board-sidebar flex w-[260px] shrink-0 flex-col border-r">
      <BranchHeader
        branch={branch}
        branches={branches}
        canSelect={canSelectBranch}
        onSelect={onSelectBranch}
      />
      <div className="discussion-board-muted space-y-1 px-2 py-3 text-sm">
        <button
          type="button"
          className="discussion-board-hover flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-surface-600"
        >
          <EventOutlinedIcon className="!text-[16px]" />
          {copy.events}
        </button>
        <button
          type="button"
          className="discussion-board-hover flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-surface-600"
        >
          <PeopleAltOutlinedIcon className="!text-[16px]" />
          {copy.membersNav}
          <span className="discussion-board-subtle ml-auto text-[11px]">{memberCount}</span>
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-4 scrollbar-thin">
        {categories.map(([category, channels]) => (
          <div key={category} className="mb-3">
            <p className="discussion-board-subtle mb-1 px-2 text-[10px] font-bold uppercase tracking-wider">
              {category}
            </p>
            <div className="space-y-0.5">
              {channels.map((ch) => {
                const active = ch.id === channelId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSelectChannel(ch.id)}
                    className={cn(
                      'flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors',
                      active
                        ? 'discussion-board-active font-semibold text-brand-700'
                        : 'discussion-board-hover text-surface-600',
                    )}
                  >
                    <TagIcon className="!text-[15px] opacity-70" />
                    <span className="truncate">{ch.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
