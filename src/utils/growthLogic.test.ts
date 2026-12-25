import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateUserXp,
  applyPromoCodeToCart,
  calculateBundlePrice,
  generateReferralCode,
  extractReferralFromUrl,
  computeTeamScore,
  filterAndSortRoadmap,
  sanitizeShowroomIds,
} from './growthLogic';
import type { PromoCodeRecord, RoadmapIdea, SoftwareProduct, PublicProfile } from '../types';

test('calculateUserXp computes levels, tier, and caps progress cleanly', () => {
  const newbie = calculateUserXp({});
  assert.equal(newbie.level, 1);
  assert.equal(newbie.tierKey, 'recruit');
  assert.equal(newbie.progressPct, 0);

  const pro = calculateUserXp({
    reputation: 10,
    softwareCount: 5,
    publicationsCount: 4,
    giftsCount: 6,
    referralsCount: 3,
    bestGameScore: 1000,
  });
  assert.ok(pro.totalXp > 1500);
  assert.ok(pro.level >= 7);
  assert.ok(pro.progressPct >= 0 && pro.progressPct <= 100);
});

test('applyPromoCodeToCart validates seller scope, expiration, and discount math', () => {
  const promos: PromoCodeRecord[] = [
    {
      id: 'p1',
      code: 'VOID20',
      sellerId: 'seller-a',
      sellerName: 'Alice',
      discountPercent: 20,
      maxUses: 5,
      usedCount: 1,
      active: true,
      expiresAt: '2030-01-01T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'p2',
      code: 'EXPIRED',
      sellerId: 'PLATFORM',
      sellerName: 'VOIDCORE',
      discountPercent: 30,
      maxUses: 10,
      usedCount: 0,
      active: true,
      expiresAt: '2020-01-01T00:00:00.000Z',
      createdAt: '2019-01-01T00:00:00.000Z',
    },
  ];

  const cart = [
    { price: 50, sellerId: 'seller-a' },
    { price: 25, sellerId: 'seller-b' },
  ];

  const ok = applyPromoCodeToCart(cart, ' void20 ', promos, Date.parse('2026-06-01T00:00:00Z'));
  assert.equal(ok.valid, true);
  assert.equal(ok.discountAmount, 10); // 20% of seller-a's $50 only
  assert.equal(ok.discountedSubtotal, 65);

  const expired = applyPromoCodeToCart(cart, 'EXPIRED', promos, Date.parse('2026-06-01T00:00:00Z'));
  assert.equal(expired.valid, false);
  assert.equal(expired.reason, 'expired');

  const wrongSeller = applyPromoCodeToCart([{ price: 30, sellerId: 'seller-c' }], 'VOID20', promos, Date.parse('2026-06-01T00:00:00Z'));
  assert.equal(wrongSeller.valid, false);
  assert.equal(wrongSeller.reason, 'no_eligible_items');
});

test('calculateBundlePrice deduplicates IDs and computes savings', () => {
  const catalog = [
    { id: 's1', price: 40 },
    { id: 's2', price: 60 },
  ] as SoftwareProduct[];
  const res = calculateBundlePrice(['s1', 's1', 's2'], catalog, 25);
  assert.equal(res.validCount, 2);
  assert.equal(res.regularTotal, 100);
  assert.equal(res.bundleTotal, 75);
  assert.equal(res.savings, 25);
});

test('generateReferralCode and extractReferralFromUrl are deterministic and sanitized', () => {
  const c1 = generateReferralCode('user_12345', 'raul_dev');
  const c2 = generateReferralCode('user_12345', 'raul_dev');
  assert.equal(c1, c2);
  assert.ok(c1.startsWith('VC-'));
  assert.equal(extractReferralFromUrl('?ref=vc-test99!@#&foo=1'), 'VC-TEST99');
});

test('computeTeamScore sums member contributions and game scores', () => {
  const devs = [
    { uid: 'u1', reputation: 10, softwareCount: 2, publicationsCount: 1 },
    { uid: 'u2', reputation: 4, softwareCount: 0, publicationsCount: 0 },
  ] as PublicProfile[];
  const score = computeTeamScore(['u1', 'u2'], devs, [
    { id: 'g1', gameId: 'snake', userId: 'u1', userName: 'A', score: 250, seasonKey: '2026-12', createdAt: '' },
    { id: 'g2', gameId: 'snake', userId: 'other', userName: 'B', score: 900, seasonKey: '2026-12', createdAt: '' },
  ]);
  // u1: 50 + 40 + 15 + 50 = 155; u2: 20 => 175
  assert.equal(score, 175);
});

test('filterAndSortRoadmap sorts by votes descending and filters status', () => {
  const ideas: RoadmapIdea[] = [
    { id: '1', title: 'A', description: 'desc', category: 'ui', status: 'planned', authorId: 'u', authorName: 'U', votesCount: 5, voterIds: [], createdAt: '', updatedAt: '' },
    { id: '2', title: 'B', description: 'desc', category: 'core', status: 'in_progress', authorId: 'u', authorName: 'U', votesCount: 12, voterIds: [], createdAt: '', updatedAt: '' },
    { id: '3', title: 'C', description: 'desc', category: 'nft', status: 'done', authorId: 'u', authorName: 'U', votesCount: 20, voterIds: [], createdAt: '', updatedAt: '' },
  ];
  assert.deepEqual(filterAndSortRoadmap(ideas, 'all').map((i) => i.id), ['3', '2', '1']);
  assert.deepEqual(filterAndSortRoadmap(ideas, 'in_progress').map((i) => i.id), ['2']);
});

test('sanitizeShowroomIds deduplicates and caps slots', () => {
  const res = sanitizeShowroomIds(['a', 'b', 'a', 'c', 'd', 'e', 'f', 'g'], 6);
  assert.deepEqual(res, ['a', 'b', 'c', 'd', 'e', 'f']);
});
