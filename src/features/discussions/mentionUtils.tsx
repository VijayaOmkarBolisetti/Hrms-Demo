import type { ReactNode } from 'react';
import { discussionCopy, type getDiscussionMembers } from '@/shared/data';

const copy = discussionCopy;

export type MentionOption = {
  id: string;
  label: string;
  hint?: string;
  kind: 'everyone' | 'member';
};

export function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function getActiveMentionRange(text: string, caret: number) {
  const before = text.slice(0, caret);
  const match = before.match(/(^|[\s([{])@([^@\n]*)$/);
  if (!match || match.index === undefined) return null;
  const start = match.index + match[1].length;
  return { start, end: caret, query: match[2] };
}

export function buildMentionOptions(
  members: ReturnType<typeof getDiscussionMembers>,
  query: string,
): MentionOption[] {
  const needle = query.trim().toLowerCase();
  const everyone: MentionOption = {
    id: 'everyone',
    label: copy.mentionEveryone,
    hint: copy.mentionEveryoneHint,
    kind: 'everyone',
  };
  const people: MentionOption[] = members.map((m) => ({
    id: m.id,
    label: m.name,
    hint: m.designation,
    kind: 'member',
  }));
  const all = [everyone, ...people];
  if (!needle) return all;
  return all.filter(
    (opt) =>
      opt.label.toLowerCase().includes(needle) ||
      (opt.hint ?? '').toLowerCase().includes(needle),
  );
}

export function renderMentionedContent(content: string, memberNames: string[]): ReactNode {
  const tokens = [
    '@everyone',
    ...[...memberNames].sort((a, b) => b.length - a.length).map((n) => `@${n}`),
  ];
  if (tokens.length === 0) return content;
  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'g');
  const parts = content.split(pattern);
  return parts.map((part, index) => {
    if (!part) return null;
    if (part.toLowerCase() === '@everyone') {
      return (
        <span key={`${part}-${index}`} className="discussion-mention discussion-mention-everyone">
          @everyone
        </span>
      );
    }
    if (part.startsWith('@') && memberNames.some((n) => `@${n}` === part)) {
      return (
        <span key={`${part}-${index}`} className="discussion-mention">
          {part}
        </span>
      );
    }
    return <span key={`${part}-${index}`}>{part}</span>;
  });
}
