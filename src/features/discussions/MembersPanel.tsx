import { discussionCopy, type getDiscussionMembers } from '@/shared/data';
import { ChatAvatar } from './ChatAvatar';

const copy = discussionCopy;

export function MembersPanel({
  members,
  onMention,
}: {
  members: ReturnType<typeof getDiscussionMembers>;
  onMention: (name: string) => void;
}) {
  const online = members.filter((m) => m.online);
  const away = members.filter((m) => !m.online);

  const Group = ({ title, list }: { title: string; list: typeof members }) => (
    <div className="mb-4">
      <p className="discussion-board-subtle mb-2 px-2 text-[10px] font-bold uppercase tracking-wider">
        {title} — {list.length}
      </p>
      <div className="space-y-0.5">
        {list.map((m) => (
          <button
            key={m.id}
            type="button"
            title={`Mention @${m.name}`}
            onClick={() => onMention(m.name)}
            className="discussion-board-hover flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left"
          >
            <ChatAvatar name={m.name} src={m.avatar} size="sm" online={m.online} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-surface-800">{m.name}</p>
              <p className="discussion-board-muted truncate text-[11px]">{m.designation}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <aside className="discussion-board-sidebar hidden w-[280px] shrink-0 flex-col border-l xl:flex">
      <div className="discussion-board-border border-b px-4 py-4">
        <p className="text-sm font-semibold text-surface-900">{copy.membersTitle}</p>
        <p className="discussion-board-muted mt-0.5 text-[11px]">Click a member to @mention</p>
      </div>
      <div className="flex-1 overflow-y-auto px-2 py-3 scrollbar-thin">
        <Group title={copy.online} list={online} />
        <Group title={copy.offline} list={away} />
      </div>
    </aside>
  );
}
