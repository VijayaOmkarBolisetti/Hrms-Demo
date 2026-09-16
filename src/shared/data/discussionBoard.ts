import discussionJson from '@/shared/mock/discussionBoard.json';
import type { Employee } from '@/shared/types';
import { fullName } from '@/shared/utils/cn';
import { getEmployeesByBranch, getEmployeeById } from './employees';
import { getVisibleBranches, type AppSession } from './session';

export type DiscussionChannel = (typeof discussionJson.channels)[number] & {
  readonlyForEmployees?: boolean;
};
export type DiscussionAttachment = {
  type: 'image' | 'gif';
  url: string;
  name?: string;
};
export type DiscussionReaction = {
  emoji: string;
  userIds: string[];
};
export type DiscussionMessage = {
  id: string;
  branchId: string;
  channelId: string;
  authorId: string;
  content: string;
  createdAt: string;
  attachments?: DiscussionAttachment[];
  reactions?: DiscussionReaction[];
};

export const discussionCopy = discussionJson.copy;
export const discussionChannels = discussionJson.channels as DiscussionChannel[];
export const discussionEmojiCategories = discussionJson.emojiCategories;
export const discussionGifLibrary = discussionJson.gifLibrary;

const STORAGE_KEY = 'hrms-discussion-messages-v1';

function readStoredMessages(): DiscussionMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DiscussionMessage[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredMessages(messages: DiscussionMessage[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
}

function seedMessages(): DiscussionMessage[] {
  return discussionJson.seedMessages.map((m) => {
    const row = m as typeof m & {
      attachments?: DiscussionAttachment[];
      reactions?: DiscussionReaction[];
    };
    return {
      ...row,
      attachments: row.attachments,
      reactions: row.reactions,
    };
  });
}

export function getAllDiscussionMessages(): DiscussionMessage[] {
  const stored = readStoredMessages();
  const seed = seedMessages();
  if (stored.length === 0) return seed;
  const seedIds = new Set(seed.map((m) => m.id));
  const extras = stored.filter((m) => !seedIds.has(m.id));
  const seedMerged = seed.map((s) => stored.find((m) => m.id === s.id) ?? s);
  return [...seedMerged, ...extras].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

export function getDiscussionMessages(branchId: string, channelId: string): DiscussionMessage[] {
  return getAllDiscussionMessages().filter(
    (m) => m.branchId === branchId && m.channelId === channelId,
  );
}

export function persistDiscussionMessages(messages: DiscussionMessage[]) {
  writeStoredMessages(messages);
}

export function createDiscussionMessage(input: {
  branchId: string;
  channelId: string;
  authorId: string;
  content: string;
  attachments?: DiscussionAttachment[];
}): DiscussionMessage {
  const message: DiscussionMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    branchId: input.branchId,
    channelId: input.channelId,
    authorId: input.authorId,
    content: input.content.trim(),
    createdAt: new Date().toISOString(),
    attachments: input.attachments,
    reactions: [],
  };
  const all = getAllDiscussionMessages();
  persistDiscussionMessages([...all, message]);
  return message;
}

export function toggleDiscussionReaction(
  messageId: string,
  emoji: string,
  userId: string,
): DiscussionMessage[] {
  const all = getAllDiscussionMessages().map((msg) => {
    if (msg.id !== messageId) return msg;
    const reactions = [...(msg.reactions ?? [])];
    const idx = reactions.findIndex((r) => r.emoji === emoji);
    if (idx === -1) {
      reactions.push({ emoji, userIds: [userId] });
    } else {
      const users = reactions[idx].userIds;
      if (users.includes(userId)) {
        const nextUsers = users.filter((id) => id !== userId);
        if (nextUsers.length === 0) reactions.splice(idx, 1);
        else reactions[idx] = { ...reactions[idx], userIds: nextUsers };
      } else {
        reactions[idx] = { ...reactions[idx], userIds: [...users, userId] };
      }
    }
    return { ...msg, reactions };
  });
  persistDiscussionMessages(all);
  return all;
}

export function getDiscussionBranches(session: AppSession) {
  return getVisibleBranches(session).filter((b) => b.status === 'Active');
}

export function canSelectDiscussionBranch(session: AppSession) {
  return session.isOrgAdmin || session.role === 'hr';
}

export function getDefaultDiscussionBranchId(session: AppSession): string | null {
  const branches = getDiscussionBranches(session);
  if (branches.length === 0) return null;
  if (session.branchId) {
    const mine = branches.find((b) => b.id === session.branchId);
    if (mine) return mine.id;
  }
  return branches[0]?.id ?? null;
}

export function canPostInChannel(session: AppSession, channel: DiscussionChannel) {
  if (!channel.readonlyForEmployees) return true;
  return session.isOrgAdmin || session.isBranchAdmin || session.role === 'hr';
}

export type DiscussionMember = {
  id: string;
  name: string;
  avatar?: string;
  designation: string;
  online: boolean;
};

export function getDiscussionMembers(branchId: string): DiscussionMember[] {
  const employees = getEmployeesByBranch(branchId);
  return employees.map((e, index) => ({
    id: e.id,
    name: fullName(e.firstName, e.lastName),
    avatar: e.avatar,
    designation: e.designation,
    online: index % 3 !== 2,
  }));
}

export function getDiscussionAuthor(authorId: string): {
  id: string;
  name: string;
  avatar?: string;
  designation: string;
} {
  const employee = getEmployeeById(authorId) as Employee | undefined;
  if (!employee) {
    return { id: authorId, name: 'Unknown', designation: 'Member' };
  }
  return {
    id: employee.id,
    name: fullName(employee.firstName, employee.lastName),
    avatar: employee.avatar,
    designation: employee.designation,
  };
}

export function searchDiscussionGifs(query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return discussionGifLibrary;
  return discussionGifLibrary.filter(
    (gif) =>
      gif.title.toLowerCase().includes(needle) ||
      gif.tags.some((tag) => tag.toLowerCase().includes(needle)),
  );
}

export function formatDiscussionTime(iso: string) {
  const date = new Date(iso);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDiscussionDayLabel(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  if (sameDay(date, today)) return discussionCopy.today;
  if (sameDay(date, yesterday)) return discussionCopy.yesterday;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
