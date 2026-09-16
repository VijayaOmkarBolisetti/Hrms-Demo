import { useEffect, useMemo, useRef, useState } from 'react';
import TagIcon from '@mui/icons-material/Tag';
import {
  canPostInChannel,
  canSelectDiscussionBranch,
  createDiscussionMessage,
  discussionChannels,
  discussionCopy,
  formatDiscussionDayLabel,
  getDefaultDiscussionBranchId,
  getDiscussionBranches,
  getDiscussionMembers,
  getDiscussionMessages,
  toggleDiscussionReaction,
  useSession,
  type DiscussionAttachment,
  type DiscussionMessage,
} from '@/shared/data';
import { ChannelSidebar } from './ChannelSidebar';
import { Composer } from './Composer';
import { MembersPanel } from './MembersPanel';
import { MessageBubble } from './MessageBubble';

const copy = discussionCopy;

export function DiscussionsPage() {
  const { session } = useSession();
  const branches = useMemo(() => getDiscussionBranches(session), [session]);
  const canSelect = canSelectDiscussionBranch(session);
  const [branchId, setBranchId] = useState<string | null>(() =>
    getDefaultDiscussionBranchId(session),
  );
  const [channelId, setChannelId] = useState(discussionChannels[0]?.id ?? 'general');
  const [messages, setMessages] = useState<DiscussionMessage[]>([]);
  const [pendingMention, setPendingMention] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const branch = branches.find((b) => b.id === branchId) ?? null;
  const channel = discussionChannels.find((c) => c.id === channelId) ?? discussionChannels[0];
  const members = useMemo(
    () => (branchId ? getDiscussionMembers(branchId) : []),
    [branchId],
  );
  const memberNames = useMemo(() => members.map((m) => m.name), [members]);

  useEffect(() => {
    const preferred = getDefaultDiscussionBranchId(session);
    setBranchId((prev) => {
      if (prev && branches.some((b) => b.id === prev)) return prev;
      return preferred;
    });
  }, [session, branches]);

  useEffect(() => {
    if (!branchId || !channelId) {
      setMessages([]);
      return;
    }
    setMessages(getDiscussionMessages(branchId, channelId));
  }, [branchId, channelId]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, channelId]);

  const grouped = useMemo(() => {
    const rows: Array<
      | { type: 'day'; label: string }
      | { type: 'message'; message: DiscussionMessage; showHeader: boolean }
    > = [];
    let lastDay = '';
    let lastAuthor = '';
    let lastTime = 0;
    for (const msg of messages) {
      const day = formatDiscussionDayLabel(msg.createdAt);
      if (day !== lastDay) {
        rows.push({ type: 'day', label: day });
        lastDay = day;
        lastAuthor = '';
      }
      const t = new Date(msg.createdAt).getTime();
      const showHeader = msg.authorId !== lastAuthor || t - lastTime > 5 * 60 * 1000;
      rows.push({ type: 'message', message: msg, showHeader });
      lastAuthor = msg.authorId;
      lastTime = t;
    }
    return rows;
  }, [messages]);

  const handleSend = (payload: { content: string; attachments?: DiscussionAttachment[] }) => {
    if (!branchId || !channel) return;
    createDiscussionMessage({
      branchId,
      channelId: channel.id,
      authorId: session.user.id,
      content: payload.content,
      attachments: payload.attachments,
    });
    setMessages(getDiscussionMessages(branchId, channel.id));
  };

  const handleReact = (messageId: string, emoji: string) => {
    if (!branchId || !channel) return;
    toggleDiscussionReaction(messageId, emoji, session.user.id);
    setMessages(getDiscussionMessages(branchId, channel.id));
  };

  return (
    <div className="discussion-board flex h-[calc(100vh-3.5rem)] min-h-0 overflow-hidden">
      <ChannelSidebar
        branch={branch}
        branches={branches}
        canSelectBranch={canSelect}
        onSelectBranch={setBranchId}
        channelId={channelId}
        onSelectChannel={setChannelId}
        memberCount={members.length}
      />
      <section className="discussion-board-chat flex min-w-0 flex-1 flex-col">
        <header className="discussion-board-border flex items-center gap-2 border-b px-4 py-3">
          <TagIcon className="discussion-board-muted !text-[18px]" />
          <h1 className="text-base font-semibold text-surface-900">{channel?.name ?? 'channel'}</h1>
          <span className="discussion-board-border mx-2 hidden h-4 w-px border-l sm:block" />
          <p className="discussion-board-muted hidden truncate text-sm sm:block">
            {channel?.description}
          </p>
          <span className="discussion-board-subtle ml-auto hidden text-[11px] lg:inline">
            {!canSelect ? copy.branchLockedHint : copy.orgAdminHint}
          </span>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto pb-4 scrollbar-thin">
          <div className="discussion-board-welcome mx-4 mb-2 mt-8 rounded-2xl border px-5 py-6">
            <div className="discussion-board-welcome-icon mb-3 flex h-12 w-12 items-center justify-center rounded-2xl">
              <TagIcon className="!text-[24px]" />
            </div>
            <h2 className="text-xl font-bold text-surface-900">
              {copy.emptyChannelTitle.replace('{channel}', channel?.name ?? 'channel')}
            </h2>
            <p className="discussion-board-muted mt-1 max-w-lg text-sm">{copy.emptyChannelBody}</p>
          </div>

          {grouped.map((row, index) =>
            row.type === 'day' ? (
              <div key={`day-${row.label}-${index}`} className="relative my-4 px-4">
                <div className="discussion-board-border absolute inset-x-4 top-1/2 h-px border-t" />
                <span className="discussion-board-chat discussion-board-muted relative mx-auto block w-fit px-3 text-[11px] font-semibold uppercase tracking-wide">
                  {row.label}
                </span>
              </div>
            ) : (
              <MessageBubble
                key={row.message.id}
                message={row.message}
                currentUserId={session.user.id}
                showHeader={row.showHeader}
                memberNames={memberNames}
                onReact={handleReact}
              />
            ),
          )}
        </div>

        <Composer
          channelName={channel?.name ?? 'general'}
          canPost={channel ? canPostInChannel(session, channel) : false}
          members={members}
          pendingMention={pendingMention}
          onPendingMentionConsumed={() => setPendingMention(null)}
          onSend={handleSend}
        />
      </section>
      <MembersPanel members={members} onMention={setPendingMention} />
    </div>
  );
}
