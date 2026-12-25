import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rankLeaderboardEntries,
  buildReplyTree,
  isSafeImageUrl,
  validateNftBid,
  canBuyFixedListing,
  getDailyChallenges,
  computeWeeklyTrendingTopics,
  getAllowedNextStatuses,
  computeSellerTrustScore,
} from './platformLogic';
import type { Discussion, DiscussionReply, GameScoreRecord, NftMarketListing, ServiceOrderRecord } from '../types';

test('rankLeaderboardEntries deduplicates best score per player and handles lower-is-better memory game', () => {
  const scores: GameScoreRecord[] = [
    { id: '1', gameId: 'snake', userId: 'u1', userName: 'Alice', score: 80, seasonKey: '2026-12', createdAt: '' },
    { id: '2', gameId: 'snake', userId: 'u1', userName: 'Alice', score: 150, seasonKey: '2026-12', createdAt: '' },
    { id: '3', gameId: 'snake', userId: 'u2', userName: 'Bob', score: 120, seasonKey: '2026-12', createdAt: '' },
    { id: '4', gameId: 'snake', userId: 'u3', userName: 'Cara', score: 90, seasonKey: '2026-12', createdAt: '' },
  ];
  const ranked = rankLeaderboardEntries(scores, 'snake', '2026-12');
  assert.equal(ranked.length, 3);
  assert.equal(ranked[0].userName, 'Alice');
  assert.equal(ranked[0].score, 150);
  assert.equal(ranked[0].badgeKey, 'gold');
  assert.equal(ranked[1].userName, 'Bob');
  assert.equal(ranked[1].badgeKey, 'silver');
  assert.equal(ranked[2].userName, 'Cara');
  assert.equal(ranked[2].badgeKey, 'bronze');

  const memScores: GameScoreRecord[] = [
    { id: 'm1', gameId: 'memory', userId: 'u1', userName: 'Alice', score: 20, seasonKey: '2026-12', createdAt: '' },
    { id: 'm2', gameId: 'memory', userId: 'u2', userName: 'Bob', score: 12, seasonKey: '2026-12', createdAt: '' },
  ];
  const memRanked = rankLeaderboardEntries(memScores, 'memory', '2026-12');
  assert.equal(memRanked[0].userName, 'Bob');
});

test('buildReplyTree nests replies cleanly and prevents cycles', () => {
  const replies: DiscussionReply[] = [
    { id: 'r1', discussionId: 'd1', authorId: 'u1', authorName: 'A', body: 'Root', quotedAuthor: '', quotedText: '', createdAt: '' },
    { id: 'r2', discussionId: 'd1', authorId: 'u2', authorName: 'B', body: 'Child', quotedAuthor: '', quotedText: '', parentId: 'r1', createdAt: '' },
    { id: 'r3', discussionId: 'd1', authorId: 'u3', authorName: 'C', body: 'Grand', quotedAuthor: '', quotedText: '', parentId: 'r2', createdAt: '' },
    { id: 'r4', discussionId: 'd1', authorId: 'u4', authorName: 'D', body: 'Orphan', quotedAuthor: '', quotedText: '', parentId: 'missing', createdAt: '' },
  ];
  const tree = buildReplyTree(replies);
  assert.equal(tree.length, 2);
  assert.equal(tree[0].reply.id, 'r1');
  assert.equal(tree[0].children[0].reply.id, 'r2');
  assert.equal(tree[0].children[0].children[0].reply.id, 'r3');
  assert.equal(tree[0].children[0].children[0].depth, 2);
  assert.equal(tree[1].reply.id, 'r4');
});

test('isSafeImageUrl allows only https URLs', () => {
  assert.equal(isSafeImageUrl(''), true);
  assert.equal(isSafeImageUrl('https://example.com/pic.png'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('http://insecure.example/pic.png'), false);
});

test('validateNftBid and canBuyFixedListing enforce auction rules', () => {
  const base: NftMarketListing = {
    id: 'l1',
    giftTxId: 'tx1',
    giftId: 'g1',
    giftName: 'Core',
    rarity: 'Epic',
    editionNumber: 1,
    sellerId: 'seller',
    sellerName: 'Seller',
    saleType: 'auction',
    price: 10,
    highestBid: 15,
    highestBidderId: 'u2',
    highestBidderName: 'Bob',
    bidCount: 2,
    endsAt: new Date(Date.now() + 3600_000).toISOString(),
    status: 'active',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(validateNftBid(base, 15, 'u3').valid, false);
  assert.equal(validateNftBid(base, 16, 'u3').valid, true);
  assert.equal(validateNftBid(base, 25, 'seller').valid, false);
  assert.equal(canBuyFixedListing(base, 'u3'), false);
  assert.equal(canBuyFixedListing({ ...base, saleType: 'fixed' }, 'u3'), true);
  assert.equal(canBuyFixedListing({ ...base, saleType: 'fixed' }, 'seller'), false);
});

test('getDailyChallenges returns 3 valid deterministic items', () => {
  const list = getDailyChallenges('2026-12-23');
  assert.equal(list.length, 3);
  for (const ch of list) {
    assert.ok(ch.correctIndex >= 0 && ch.correctIndex < ch.options.length);
  }
});

test('computeWeeklyTrendingTopics ranks by weighted engagement', () => {
  const topics: Discussion[] = [
    { id: 't1', title: 'Low', section: 'Programming', body: 'x', pinned: false, authorId: 'u1', authorName: 'A', repliesCount: 0, likesCount: 1, createdAt: '2026-12-01', updatedAt: '2026-12-01' },
    { id: 't2', title: 'Hot', section: 'Programming', body: 'x', pinned: false, authorId: 'u1', authorName: 'A', repliesCount: 5, likesCount: 10, createdAt: '2026-12-02', updatedAt: '2026-12-02' },
  ];
  const res = computeWeeklyTrendingTopics(topics);
  assert.equal(res[0].id, 't2');
});

test('service escrow transitions and seller trust score', () => {
  const order: ServiceOrderRecord = {
    id: 'o1',
    serviceId: 's1',
    serviceTitle: 'Audit',
    buyerId: 'b1',
    buyerName: 'Buyer',
    sellerId: 's1u',
    sellerName: 'Seller',
    price: 100,
    currency: 'USD',
    requirements: 'Check CSP',
    status: 'in_review',
    createdAt: '',
    updatedAt: '',
  };
  assert.deepEqual(getAllowedNextStatuses(order, 'buyer'), ['completed', 'disputed']);
  assert.deepEqual(getAllowedNextStatuses(order, 'seller'), ['disputed']);
  assert.deepEqual(getAllowedNextStatuses({ ...order, status: 'disputed' }, 'admin'), ['completed', 'cancelled', 'in_progress']);

  const trust = computeSellerTrustScore([
    { id: '1', serviceId: 's1', orderId: 'o1', sellerId: 's1u', authorId: 'b1', authorName: 'B', rating: 5, comment: 'Great', createdAt: '' },
    { id: '2', serviceId: 's1', orderId: 'o2', sellerId: 's1u', authorId: 'b2', authorName: 'C', rating: 4, comment: 'Good', createdAt: '' },
  ]);
  assert.equal(trust.avg, 4.5);
  assert.equal(trust.count, 2);
});
