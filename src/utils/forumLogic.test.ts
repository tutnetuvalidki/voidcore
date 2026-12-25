import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeForumTags,
  extractMentions,
  parseForumBody,
  sanitizePollInput,
  computePollResults,
  filterAndSortDiscussions,
  getMemberRank,
  computeForumQuests,
  collectPopularTags,
} from './forumLogic';
import type { Discussion } from '../types';

test('normalizeForumTags trims, lowercases, deduplicates, strips hashes, and caps at 5', () => {
  const tags = normalizeForumTags('#Rust, Security,  rust , Chess, Minecraft, ExtraTag, OneMore');
  assert.deepEqual(tags, ['rust', 'security', 'chess', 'minecraft', 'extratag']);

  const ruTags = normalizeForumTags('Шахматы, Безопасность, a');
  assert.deepEqual(ruTags, ['шахматы', 'безопасность']);
});

test('extractMentions parses unique @handles ignoring emails', () => {
  const handles = extractMentions('Hey @elenak and @giorgim, check dev@voidcore.io and ping @ElenaK!');
  assert.deepEqual(handles, ['elenak', 'giorgim']);
});

test('parseForumBody parses fenced code blocks, inline code, safe https links, mentions, and keeps raw HTML inert', () => {
  const raw = [
    'Review this `@elenak` and ask @marcust via https://voidcore.io/docs.',
    '```ts',
    'const safe = "<script>alert(1)</script>";',
    '```',
    'Ignore javascript:alert(1) links.',
  ].join('\n');

  const blocks = parseForumBody(raw);
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].type, 'paragraph');
  if (blocks[0].type === 'paragraph') {
    assert.ok(blocks[0].tokens.some((t) => t.type === 'code' && t.value === '@elenak'));
    assert.ok(blocks[0].tokens.some((t) => t.type === 'mention' && t.handle === 'marcust'));
    assert.ok(blocks[0].tokens.some((t) => t.type === 'link' && t.url === 'https://voidcore.io/docs'));
  }
  assert.equal(blocks[1].type, 'codeblock');
  if (blocks[1].type === 'codeblock') {
    assert.equal(blocks[1].lang, 'ts');
    assert.ok(blocks[1].code.includes('<script>alert(1)</script>'));
  }
  assert.equal(blocks[2].type, 'paragraph');
  if (blocks[2].type === 'paragraph') {
    assert.equal(blocks[2].tokens.some((t) => t.type === 'link'), false);
  }
});

test('sanitizePollInput and computePollResults enforce constraints and percentages', () => {
  assert.deepEqual(sanitizePollInput('No', ['A', 'B']), { valid: false, error: 'question' });
  assert.deepEqual(sanitizePollInput('Best language?', ['Rust']), { valid: false, error: 'options' });
  assert.deepEqual(sanitizePollInput('Best language?', ['Rust', 'rust']), { valid: false, error: 'duplicate' });

  const ok = sanitizePollInput('Preferred build tool?', ['Vite', 'Webpack', 'esbuild']);
  assert.equal(ok.valid, true);
  if (ok.valid) {
    assert.equal(ok.poll.options.length, 3);
    const res = computePollResults(
      {
        ...ok.poll,
        options: [
          { id: 'opt_1', text: 'Vite', votes: 3 },
          { id: 'opt_2', text: 'Webpack', votes: 1 },
          { id: 'opt_3', text: 'esbuild', votes: 0 },
        ],
        totalVotes: 4,
      },
      'opt_1'
    );
    assert.equal(res.totalVotes, 5);
    assert.equal(res.options[0].displayVotes, 4);
    assert.equal(res.options[0].pct, 80);
    assert.equal(res.options[1].pct, 20);
  }
});

test('filterAndSortDiscussions handles pinned order, tags, solved, polls, saved bookmarks, and sorting', () => {
  const sample: Discussion[] = [
    {
      id: 'd1',
      title: 'Pinned Poll',
      section: 'Announcements',
      body: 'Vote here',
      pinned: true,
      tags: ['policy'],
      poll: { question: 'Q?', options: [{ id: '1', text: 'A', votes: 1 }, { id: '2', text: 'B', votes: 2 }], totalVotes: 3 },
      authorId: 'u1',
      authorName: 'Elena',
      repliesCount: 4,
      likesCount: 10,
      createdAt: '2026-03-01T10:00:00Z',
      updatedAt: '2026-03-01T10:00:00Z',
    },
    {
      id: 'd2',
      title: 'Rust CLI Solved',
      section: 'Programming',
      body: 'Fixed with cargo',
      pinned: false,
      tags: ['rust', 'cli'],
      solvedReplyId: 'r1',
      authorId: 'u2',
      authorName: 'Marcus',
      repliesCount: 2,
      likesCount: 50,
      createdAt: '2026-03-05T10:00:00Z',
      updatedAt: '2026-03-05T10:00:00Z',
    },
    {
      id: 'd3',
      title: 'Fresh Question',
      section: 'Programming',
      body: 'Unanswered thread',
      pinned: false,
      tags: ['rust'],
      authorId: 'u3',
      authorName: 'Giorgi',
      repliesCount: 0,
      likesCount: 3,
      createdAt: '2026-03-10T10:00:00Z',
      updatedAt: '2026-03-10T10:00:00Z',
    },
  ];

  assert.equal(filterAndSortDiscussions(sample, { section: 'All', searchTerm: '', sort: 'newest' })[0].id, 'd1');
  assert.equal(filterAndSortDiscussions(sample, { section: 'All', searchTerm: '', sort: 'liked' })[0].id, 'd2');
  assert.equal(filterAndSortDiscussions(sample, { section: 'All', searchTerm: '', sort: 'discussed' })[0].id, 'd1');
  assert.equal(filterAndSortDiscussions(sample, { section: 'All', searchTerm: '', sort: 'unanswered' })[0].id, 'd3');
  assert.equal(filterAndSortDiscussions(sample, { section: 'All', searchTerm: '', status: 'solved' }).length, 1);
  assert.equal(filterAndSortDiscussions(sample, { section: 'All', searchTerm: '', status: 'poll' })[0].id, 'd1');
  assert.equal(
    filterAndSortDiscussions(sample, { section: 'All', searchTerm: '', status: 'saved', bookmarkedIds: new Set(['d2']) })[0].id,
    'd2'
  );
  assert.equal(filterAndSortDiscussions(sample, { section: 'All', searchTerm: '', tag: 'rust' }).length, 2);

  const popular = collectPopularTags(sample, 3);
  assert.equal(popular[0].tag, 'rust');
  assert.equal(popular[0].count, 2);
});

test('getMemberRank and computeForumQuests calculate levels, progress, and claimed states', () => {
  const rookie = getMemberRank({ topicsCount: 0, repliesCount: 0 });
  assert.equal(rookie.key, 'newcomer');
  assert.equal(rookie.level, 1);

  const arch = getMemberRank({ baseReputation: 800, solvedCount: 1 });
  assert.equal(arch.key, 'architect');
  assert.equal(arch.level, 4);

  const legend = getMemberRank({ baseReputation: 1500 });
  assert.equal(legend.key, 'legend');
  assert.equal(legend.progressPct, 100);

  const quests = computeForumQuests(
    { topicsCreated: 1, repliesPosted: 1, reactionsGiven: 3, pollsOrBookmarks: 0 },
    new Set(['create_topic'])
  );
  assert.equal(quests.find((q) => q.id === 'create_topic')?.claimed, true);
  assert.equal(quests.find((q) => q.id === 'post_reply')?.completed, false);
  assert.equal(quests.find((q) => q.id === 'give_reaction')?.completed, true);
  assert.equal(quests.find((q) => q.id === 'vote_or_bookmark')?.completed, false);
});
