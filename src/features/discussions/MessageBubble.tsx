import { useState } from 'react';
import EmojiEmotionsOutlinedIcon from '@mui/icons-material/EmojiEmotionsOutlined';
import {
  discussionCopy,
  discussionEmojiCategories,
  formatDiscussionTime,
  getDiscussionAuthor,
  type DiscussionMessage,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';
import { ChatAvatar } from './ChatAvatar';
import { renderMentionedContent } from './mentionUtils';

const copy = discussionCopy;

export function MessageBubble({
  message,
  currentUserId,
  showHeader,
  memberNames,
  onReact,
}: {
  message: DiscussionMessage;
  currentUserId: string;
  showHeader: boolean;
  memberNames: string[];
  onReact: (messageId: string, emoji: string) => void;
}) {
  const author = getDiscussionAuthor(message.authorId);
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <div
      className={cn(
        'discussion-board-hover group relative px-4',
        showHeader ? 'mt-4 pt-1' : 'mt-0.5',
      )}
    >
      <div className="flex gap-3">
        {showHeader ? (
          <ChatAvatar name={author.name} src={author.avatar} size="md" />
        ) : (
          <div className="discussion-board-subtle w-10 shrink-0 text-center text-[10px] opacity-0 group-hover:opacity-100">
            {new Date(message.createdAt).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        )}
        <div className="min-w-0 flex-1">
          {showHeader ? (
            <div className="mb-0.5 flex flex-wrap items-baseline gap-2">
              <span className="text-sm font-semibold text-brand-700">{author.name}</span>
              <span className="discussion-board-subtle text-[11px]">
                {formatDiscussionTime(message.createdAt)}
              </span>
            </div>
          ) : null}
          {message.content ? (
            <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-surface-800">
              {renderMentionedContent(message.content, memberNames)}
            </p>
          ) : null}
          {message.attachments?.length ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {message.attachments.map((att) => (
                <a
                  key={att.url}
                  href={att.url}
                  target="_blank"
                  rel="noreferrer"
                  className="discussion-board-border block overflow-hidden rounded-xl border bg-surface-50"
                >
                  <img
                    src={att.url}
                    alt={att.name ?? 'attachment'}
                    className="max-h-56 max-w-full object-cover sm:max-w-xs"
                  />
                </a>
              ))}
            </div>
          ) : null}
          {message.reactions?.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {message.reactions.map((r) => (
                <button
                  key={r.emoji}
                  type="button"
                  onClick={() => onReact(message.id, r.emoji)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition',
                    r.userIds.includes(currentUserId)
                      ? 'border-brand-300 bg-brand-50 text-brand-800'
                      : 'discussion-board-border border bg-surface-50 text-surface-600 hover:border-brand-200',
                  )}
                >
                  <span>{r.emoji}</span>
                  <span>{r.userIds.length}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="discussion-board-elevated absolute -top-3 right-4 hidden items-center gap-0.5 rounded-lg border p-0.5 shadow-lg group-hover:flex">
        {['👍', '❤️', '🔥', '🎉'].map((emoji) => (
          <button
            key={emoji}
            type="button"
            className="rounded-md px-1.5 py-1 text-sm hover:bg-surface-100"
            onClick={() => onReact(message.id, emoji)}
          >
            {emoji}
          </button>
        ))}
        <button
          type="button"
          className="discussion-board-muted rounded-md px-1.5 py-1 hover:bg-surface-100 hover:text-surface-800"
          onClick={() => setPickerOpen((v) => !v)}
          title={copy.react}
        >
          <EmojiEmotionsOutlinedIcon className="!text-[16px]" />
        </button>
      </div>
      {pickerOpen ? (
        <div className="discussion-board-elevated absolute right-4 top-8 z-20 grid grid-cols-8 gap-1 rounded-xl border p-2 shadow-xl">
          {discussionEmojiCategories[0].emojis.slice(0, 16).map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="rounded-md p-1 text-base hover:bg-surface-100"
              onClick={() => {
                onReact(message.id, emoji);
                setPickerOpen(false);
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
