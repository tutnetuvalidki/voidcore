import type {
  Discussion,
  DiscussionPoll,
  DiscussionPollOption,
  ForumReactionKind,
  ForumSortOption,
  ForumStatusFilter,
} from '../types';
import { isSafeExternalUrl } from './voidcoreLogic';

export const FORUM_REACTION_KINDS: ForumReactionKind[] = ['like', 'fire', 'idea', 'gem'];

export const MAX_FORUM_TAGS = 5;
export const MAX_TAG_LENGTH = 20;
export const MAX_POLL_OPTIONS = 5;
export const MIN_POLL_OPTIONS = 2;

export function normalizeForumTags(raw: string | readonly string[]): string[] {
  const list = Array.isArray(raw) ? raw : String(raw).split(',');
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    const cleaned = String(item)
      .trim()
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9а-яёა-ჰ_-]/gi, '')
      .slice(0, MAX_TAG_LENGTH);
    if (cleaned.length < 2 || seen.has(cleaned)) continue;
    seen.add(cleaned);
    out.push(cleaned);
    if (out.length >= MAX_FORUM_TAGS) break;
  }
  return out;
}

export function extractMentions(text: string): string[] {
  const matches = String(text || '').matchAll(/(^|[\s(])@([a-zA-Z0-9_-]{3,32})/g);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const match of matches) {
    const handle = match[2].toLowerCase();
    if (!seen.has(handle)) {
      seen.add(handle);
      out.push(handle);
    }
    if (out.length >= 10) break;
  }
  return out;
}

export type InlineForumToken =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'mention'; handle: string }
  | { type: 'link'; url: string };

export type ForumBodyBlock =
  | { type: 'paragraph'; tokens: InlineForumToken[] }
  | { type: 'codeblock'; lang: string; code: string };

export function tokenizeInlineForumText(line: string): InlineForumToken[] {
  const tokens: InlineForumToken[] = [];
  // Matches inline `code`, safe https:// URLs, or @mentions
  const pattern = /(`[^`\n]{1,300}`)|(https:\/\/[^\s<>()]+)|((?:^|(?<=[\s(]))@[a-zA-Z0-9_-]{3,32})/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: line.slice(lastIndex, match.index) });
    }
    if (match[1]) {
      tokens.push({ type: 'code', value: match[1].slice(1, -1) });
    } else if (match[2]) {
      const cleaned = match[2].replace(/[.,;:!?]+$/, '');
      const trailing = match[2].slice(cleaned.length);
      if (isSafeExternalUrl(cleaned)) {
        tokens.push({ type: 'link', url: cleaned });
        if (trailing) tokens.push({ type: 'text', value: trailing });
      } else {
        tokens.push({ type: 'text', value: match[2] });
      }
    } else if (match[3]) {
      tokens.push({ type: 'mention', handle: match[3].slice(1) });
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'text', value: line.slice(lastIndex) });
  }
  return tokens;
}

export function parseForumBody(raw: string): ForumBodyBlock[] {
  const input = String(raw || '').replace(/\r\n/g, '\n');
  const blocks: ForumBodyBlock[] = [];
  const fenceRegex = /```([a-zA-Z0-9_+-]{0,20})\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushTextChunk = (chunk: string) => {
    const trimmed = chunk.replace(/^\n+|\n+$/g, '');
    if (!trimmed) return;
    blocks.push({ type: 'paragraph', tokens: tokenizeInlineForumText(trimmed) });
  };

  while ((match = fenceRegex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      pushTextChunk(input.slice(lastIndex, match.index));
    }
    blocks.push({
      type: 'codeblock',
      lang: (match[1] || 'text').toLowerCase(),
      code: match[2].replace(/\n$/, ''),
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    pushTextChunk(input.slice(lastIndex));
  }

  return blocks;
}

export function sanitizePollInput(
  question: string,
  rawOptions: string[]
): { valid: true; poll: DiscussionPoll } | { valid: false; error: 'question' | 'options' | 'duplicate' } {
  const q = question.trim().slice(0, 160);
  if (q.length < 4) return { valid: false, error: 'question' };

  const cleaned: string[] = [];
  const seen = new Set<string>();
  for (const opt of rawOptions) {
    const t = opt.trim().slice(0, 80);
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) return { valid: false, error: 'duplicate' };
    seen.add(key);
    cleaned.push(t);
    if (cleaned.length >= MAX_POLL_OPTIONS) break;
  }

  if (cleaned.length < MIN_POLL_OPTIONS) return { valid: false, error: 'options' };

  const options: DiscussionPollOption[] = cleaned.map((text, idx) => ({
    id: `opt_${idx + 1}`,
    text,
    votes: 0,
  }));

  return {
    valid: true,
    poll: {
      question: q,
      options,
      totalVotes: 0,
      closed: false,
    },
  };
}

export function computePollResults(
  poll: DiscussionPoll,
  localDeltaOptionId?: string | null
): { totalVotes: number; options: Array<DiscussionPollOption & { displayVotes: number; pct: number }> } {
  const options = poll.options.map((opt) => ({
    ...opt,
    displayVotes: Math.max(0, Number(opt.votes || 0)) + (localDeltaOptionId === opt.id ? 1 : 0),
  }));
  const totalVotes = options.reduce((sum, o) => sum + o.displayVotes, 0);
  return {
    totalVotes,
    options: options.map((o) => ({
      ...o,
      pct: totalVotes > 0 ? Math.round((o.displayVotes / totalVotes) * 100) : 0,
    })),
  };
}

export interface DiscussionFilterOptions {
  section: string;
  searchTerm: string;
  tag?: string;
  status?: ForumStatusFilter;
  sort?: ForumSortOption;
  bookmarkedIds?: ReadonlySet<string>;
}

export function filterAndSortDiscussions(
  discussions: readonly Discussion[],
  opts: DiscussionFilterOptions
): Discussion[] {
  const query = opts.searchTerm.trim().toLowerCase();
  const tag = (opts.tag || '').trim().toLowerCase();
  const status: ForumStatusFilter = opts.status || 'all';
  const sort: ForumSortOption = opts.sort || 'newest';
  const saved = opts.bookmarkedIds || new Set<string>();

  const filtered = discussions.filter((d) => {
    if (opts.section !== 'All' && d.section !== opts.section) return false;
    if (tag && !(d.tags || []).some((t) => t.toLowerCase() === tag)) return false;
    if (status === 'solved' && !d.solvedReplyId) return false;
    if (status === 'poll' && !d.poll) return false;
    if (status === 'saved' && !saved.has(d.id)) return false;
    if (query) {
      const hay = `${d.title} ${d.body} ${d.section} ${d.authorName} ${(d.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    // Keep pinned topics at top for default newest sort
    if (sort === 'newest' && a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    if (sort === 'liked') {
      const diff = (b.likesCount || 0) - (a.likesCount || 0);
      if (diff !== 0) return diff;
    }
    if (sort === 'discussed') {
      const diff = (b.repliesCount || 0) - (a.repliesCount || 0);
      if (diff !== 0) return diff;
    }
    if (sort === 'unanswered') {
      const aZero = (a.repliesCount || 0) === 0 ? 0 : 1;
      const bZero = (b.repliesCount || 0) === 0 ? 0 : 1;
      if (aZero !== bZero) return aZero - bZero;
      const diff = (a.repliesCount || 0) - (b.repliesCount || 0);
      if (diff !== 0) return diff;
    }
    const ta = Date.parse(b.createdAt || '') || 0;
    const tb = Date.parse(a.createdAt || '') || 0;
    return ta - tb;
  });

  return sorted;
}

export type MemberRankKey = 'newcomer' | 'contributor' | 'engineer' | 'architect' | 'legend';

export interface MemberRankInfo {
  key: MemberRankKey;
  level: number;
  xp: number;
  nextThreshold: number;
  progressPct: number;
  accentHex: string;
}

export function getMemberRank(stats: {
  baseReputation?: number;
  topicsCount?: number;
  repliesCount?: number;
  solvedCount?: number;
  giftsCount?: number;
  bonusXp?: number;
}): MemberRankInfo {
  const xp = Math.max(
    0,
    Math.round(
      (stats.baseReputation || 0) +
        (stats.topicsCount || 0) * 25 +
        (stats.repliesCount || 0) * 15 +
        (stats.solvedCount || 0) * 40 +
        (stats.giftsCount || 0) * 20 +
        (stats.bonusXp || 0)
    )
  );

  if (xp >= 1200) {
    return { key: 'legend', level: 5, xp, nextThreshold: 1200, progressPct: 100, accentHex: '#F59E0B' };
  }
  if (xp >= 700) {
    return {
      key: 'architect',
      level: 4,
      xp,
      nextThreshold: 1200,
      progressPct: Math.round(((xp - 700) / 500) * 100),
      accentHex: '#D92332',
    };
  }
  if (xp >= 350) {
    return {
      key: 'engineer',
      level: 3,
      xp,
      nextThreshold: 700,
      progressPct: Math.round(((xp - 350) / 350) * 100),
      accentHex: '#38BDF8',
    };
  }
  if (xp >= 100) {
    return {
      key: 'contributor',
      level: 2,
      xp,
      nextThreshold: 350,
      progressPct: Math.round(((xp - 100) / 250) * 100),
      accentHex: '#34D399',
    };
  }
  return {
    key: 'newcomer',
    level: 1,
    xp,
    nextThreshold: 100,
    progressPct: Math.round((xp / 100) * 100),
    accentHex: '#9298A5',
  };
}

export type ForumQuestId = 'create_topic' | 'post_reply' | 'give_reaction' | 'vote_or_bookmark';

export interface DailyQuestProgress {
  topicsCreated: number;
  repliesPosted: number;
  reactionsGiven: number;
  pollsOrBookmarks: number;
}

export interface ForumQuestState {
  id: ForumQuestId;
  progress: number;
  target: number;
  xpReward: number;
  completed: boolean;
  claimed: boolean;
}

export function computeForumQuests(
  today: DailyQuestProgress,
  claimedIds: ReadonlySet<string>
): ForumQuestState[] {
  const defs: Array<{ id: ForumQuestId; value: number; target: number; xpReward: number }> = [
    { id: 'create_topic', value: today.topicsCreated, target: 1, xpReward: 35 },
    { id: 'post_reply', value: today.repliesPosted, target: 2, xpReward: 30 },
    { id: 'give_reaction', value: today.reactionsGiven, target: 2, xpReward: 15 },
    { id: 'vote_or_bookmark', value: today.pollsOrBookmarks, target: 1, xpReward: 20 },
  ];
  return defs.map((d) => {
    const progress = Math.min(d.target, Math.max(0, d.value));
    return {
      id: d.id,
      progress,
      target: d.target,
      xpReward: d.xpReward,
      completed: progress >= d.target,
      claimed: claimedIds.has(d.id),
    };
  });
}

export function collectPopularTags(discussions: readonly Discussion[], limit = 10): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const d of discussions) {
    for (const raw of d.tags || []) {
      const tag = raw.toLowerCase();
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

export function getTodayDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}
