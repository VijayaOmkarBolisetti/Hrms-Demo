import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import EmojiEmotionsOutlinedIcon from '@mui/icons-material/EmojiEmotionsOutlined';
import GifBoxOutlinedIcon from '@mui/icons-material/GifBoxOutlined';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import {
  discussionCopy,
  discussionEmojiCategories,
  searchDiscussionGifs,
  type DiscussionAttachment,
  type getDiscussionMembers,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';
import { ChatAvatar } from './ChatAvatar';
import {
  buildMentionOptions,
  getActiveMentionRange,
  type MentionOption,
} from './mentionUtils';

const copy = discussionCopy;

export function Composer({
  channelName,
  canPost,
  members,
  pendingMention,
  onPendingMentionConsumed,
  onSend,
}: {
  channelName: string;
  canPost: boolean;
  members: ReturnType<typeof getDiscussionMembers>;
  pendingMention: string | null;
  onPendingMentionConsumed: () => void;
  onSend: (payload: { content: string; attachments?: DiscussionAttachment[] }) => void;
}) {
  const [text, setText] = useState('');
  const [caret, setCaret] = useState(0);
  const [attachments, setAttachments] = useState<DiscussionAttachment[]>([]);
  const [panel, setPanel] = useState<'emoji' | 'gif' | null>(null);
  const [gifQuery, setGifQuery] = useState('');
  const [mentionIndex, setMentionIndex] = useState(0);
  const [mentionDismissed, setMentionDismissed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mentionMenuRef = useRef<HTMLDivElement>(null);
  const gifs = useMemo(() => searchDiscussionGifs(gifQuery), [gifQuery]);

  const mentionRange = useMemo(() => getActiveMentionRange(text, caret), [text, caret]);
  const mentionOptions = useMemo(
    () => (mentionRange ? buildMentionOptions(members, mentionRange.query) : []),
    [mentionRange, members],
  );
  const showMentions = Boolean(mentionRange) && panel === null && !mentionDismissed;

  useEffect(() => {
    setMentionIndex(0);
  }, [mentionRange?.query, mentionRange?.start]);

  useEffect(() => {
    setMentionDismissed(false);
  }, [mentionRange?.start]);

  useEffect(() => {
    if (!showMentions) return;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (mentionMenuRef.current?.contains(target)) return;
      if (textareaRef.current?.contains(target)) return;
      setMentionDismissed(true);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [showMentions]);

  useEffect(() => {
    if (!pendingMention) return;
    const insert = `@${pendingMention} `;
    setText((prev) => {
      const needsSpace = prev.length > 0 && !/\s$/.test(prev);
      return `${prev}${needsSpace ? ' ' : ''}${insert}`;
    });
    setMentionDismissed(true);
    onPendingMentionConsumed();
    requestAnimationFrame(() => textareaRef.current?.focus());
  }, [pendingMention, onPendingMentionConsumed]);

  const applyMention = (option: MentionOption) => {
    if (!mentionRange) return;
    const value = option.kind === 'everyone' ? '@everyone' : `@${option.label}`;
    const next = `${text.slice(0, mentionRange.start)}${value} ${text.slice(mentionRange.end)}`;
    const nextCaret = mentionRange.start + value.length + 1;
    setText(next);
    setCaret(nextCaret);
    setMentionDismissed(true);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(nextCaret, nextCaret);
    });
  };

  const submit = () => {
    if (!canPost) return;
    if (!text.trim() && attachments.length === 0) return;
    onSend({ content: text, attachments: attachments.length ? attachments : undefined });
    setText('');
    setCaret(0);
    setAttachments([]);
    setPanel(null);
    setMentionDismissed(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (showMentions && mentionOptions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIndex((i) => (i + 1) % mentionOptions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIndex((i) => (i - 1 + mentionOptions.length) % mentionOptions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        applyMention(mentionOptions[mentionIndex] ?? mentionOptions[0]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setMentionDismissed(true);
        return;
      }
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    setAttachments((prev) => [...prev, { type: 'image', url, name: file.name }]);
    e.target.value = '';
  };

  const syncCaret = (el: HTMLTextAreaElement) => {
    setCaret(el.selectionStart ?? el.value.length);
  };

  if (!canPost) {
    return (
      <div className="discussion-board-border border-t px-4 py-3">
        <div className="discussion-board-muted flex items-center gap-2 rounded-xl bg-surface-50 px-4 py-3 text-sm">
          <LockOutlinedIcon className="!text-[16px]" />
          Only admins can post in #{channelName}
        </div>
      </div>
    );
  }

  return (
    <div className="discussion-board-border relative border-t px-4 py-3">
      {attachments.length > 0 ? (
        <div className="mb-2 flex flex-wrap gap-2">
          {attachments.map((att) => (
            <div
              key={att.url}
              className="discussion-board-border relative overflow-hidden rounded-lg border"
            >
              <img src={att.url} alt={att.name} className="h-16 w-16 object-cover" />
              <button
                type="button"
                className="absolute right-0.5 top-0.5 rounded-full bg-surface-900/70 p-0.5 text-white"
                onClick={() => setAttachments((prev) => prev.filter((a) => a.url !== att.url))}
              >
                <CloseRoundedIcon className="!text-[14px]" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {showMentions ? (
        <div
          ref={mentionMenuRef}
          className="discussion-board-elevated absolute bottom-[72px] left-4 z-40 w-[320px] overflow-hidden rounded-2xl border shadow-2xl"
        >
          <div className="discussion-board-border border-b px-3 py-2">
            <p className="discussion-board-muted text-[11px] font-semibold uppercase tracking-wide">
              {copy.mentionPeople}
            </p>
          </div>
          <div className="max-h-56 overflow-y-auto py-1 scrollbar-thin">
            {mentionOptions.length === 0 ? (
              <p className="discussion-board-muted px-3 py-4 text-sm">{copy.noMentions}</p>
            ) : (
              mentionOptions.map((opt, index) => (
                <button
                  key={opt.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyMention(opt)}
                  className={cn(
                    'flex w-full items-center gap-2.5 px-3 py-2 text-left transition',
                    index === mentionIndex ? 'discussion-board-active' : 'discussion-board-hover',
                  )}
                >
                  {opt.kind === 'everyone' ? (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 text-xs font-bold text-amber-700">
                      @
                    </span>
                  ) : (
                    <ChatAvatar
                      name={opt.label}
                      src={members.find((m) => m.id === opt.id)?.avatar}
                      size="sm"
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        'block truncate text-sm font-semibold',
                        opt.kind === 'everyone' ? 'text-amber-700' : 'text-surface-800',
                      )}
                    >
                      @{opt.label}
                    </span>
                    {opt.hint ? (
                      <span className="discussion-board-muted block truncate text-[11px]">
                        {opt.hint}
                      </span>
                    ) : null}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}

      {panel === 'emoji' ? (
        <div className="discussion-board-elevated absolute bottom-[72px] left-4 z-30 w-[320px] rounded-2xl border p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <p className="discussion-board-muted text-xs font-semibold uppercase tracking-wide">
              {copy.emojiPicker}
            </p>
            <button type="button" onClick={() => setPanel(null)} className="discussion-board-muted">
              <CloseRoundedIcon className="!text-[16px]" />
            </button>
          </div>
          <div className="max-h-56 space-y-3 overflow-y-auto scrollbar-thin">
            {discussionEmojiCategories.map((cat) => (
              <div key={cat.id}>
                <p className="discussion-board-subtle mb-1 text-[10px] font-bold uppercase">
                  {cat.label}
                </p>
                <div className="grid grid-cols-8 gap-1">
                  {cat.emojis.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="rounded-md p-1.5 text-lg transition hover:bg-surface-100 active:scale-95"
                      onClick={() => setText((prev) => `${prev}${emoji}`)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {panel === 'gif' ? (
        <div className="discussion-board-elevated absolute bottom-[72px] left-4 z-30 w-[360px] rounded-2xl border p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="discussion-board-muted text-xs font-semibold uppercase tracking-wide">
              {copy.gifPicker}
            </p>
            <button type="button" onClick={() => setPanel(null)} className="discussion-board-muted">
              <CloseRoundedIcon className="!text-[16px]" />
            </button>
          </div>
          <input
            value={gifQuery}
            onChange={(e) => setGifQuery(e.target.value)}
            placeholder={copy.searchGifs}
            className="discussion-board-input mb-2 w-full rounded-lg border-0 px-3 py-2 text-sm text-surface-900 outline-none ring-1 ring-surface-200 placeholder:text-surface-400 focus:ring-brand-400"
          />
          <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto scrollbar-thin">
            {gifs.length === 0 ? (
              <p className="discussion-board-muted col-span-2 py-6 text-center text-sm">
                {copy.noGifs}
              </p>
            ) : (
              gifs.map((gif) => (
                <button
                  key={gif.id}
                  type="button"
                  className="discussion-board-border overflow-hidden rounded-lg border transition hover:border-brand-400 active:scale-[0.98]"
                  onClick={() => {
                    setAttachments((prev) => [
                      ...prev,
                      { type: 'gif', url: gif.url, name: gif.title },
                    ]);
                    setPanel(null);
                  }}
                >
                  <img src={gif.url} alt={gif.title} className="h-24 w-full object-cover" />
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}

      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          submit();
        }}
        className="discussion-board-input flex items-end gap-2 rounded-2xl px-3 py-2 ring-1 ring-surface-200 focus-within:ring-brand-400/60"
      >
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        <button
          type="button"
          className="discussion-board-muted mb-0.5 rounded-lg p-1.5 transition hover:bg-surface-100 hover:text-surface-800 active:scale-95"
          title={copy.attachImage}
          onClick={() => fileRef.current?.click()}
        >
          <AddCircleOutlineIcon className="!text-[22px]" />
        </button>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setMentionDismissed(false);
            syncCaret(e.target);
          }}
          onClick={(e) => syncCaret(e.currentTarget)}
          onKeyUp={(e) => syncCaret(e.currentTarget)}
          onSelect={(e) => syncCaret(e.currentTarget)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder={`${copy.messagePlaceholder.replace('{channel}', channelName)} · try @`}
          className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[15px] text-surface-900 outline-none placeholder:text-surface-400"
        />
        <button
          type="button"
          className={cn(
            'mb-0.5 rounded-lg p-1.5 transition active:scale-95',
            panel === 'gif'
              ? 'bg-brand-50 text-brand-700'
              : 'discussion-board-muted hover:bg-surface-100 hover:text-surface-800',
          )}
          title={copy.gifPicker}
          onClick={() => setPanel((p) => (p === 'gif' ? null : 'gif'))}
        >
          <GifBoxOutlinedIcon className="!text-[22px]" />
        </button>
        <button
          type="button"
          className={cn(
            'mb-0.5 rounded-lg p-1.5 transition active:scale-95',
            panel === 'emoji'
              ? 'bg-brand-50 text-brand-700'
              : 'discussion-board-muted hover:bg-surface-100 hover:text-surface-800',
          )}
          title={copy.emojiPicker}
          onClick={() => setPanel((p) => (p === 'emoji' ? null : 'emoji'))}
        >
          <EmojiEmotionsOutlinedIcon className="!text-[22px]" />
        </button>
        <button
          type="button"
          className="discussion-board-muted mb-0.5 rounded-lg p-1.5 transition hover:bg-surface-100 hover:text-surface-800 active:scale-95"
          title={copy.attachImage}
          onClick={() => fileRef.current?.click()}
        >
          <ImageOutlinedIcon className="!text-[20px]" />
        </button>
        <button
          type="submit"
          disabled={!text.trim() && attachments.length === 0}
          className="mb-0.5 rounded-lg bg-brand-500 p-1.5 text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40 active:scale-95"
          title={copy.send}
        >
          <SendRoundedIcon className="!text-[18px]" />
        </button>
      </form>
    </div>
  );
}
