import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RARITY_ORDER,
  buildSandboxSrcDoc,
  canCraftThreeNfts,
  computeHackathonTimeRemaining,
  computeUserAchievements,
  filterBounties,
  filterSnippets,
  formatCooldownHms,
  getCapsuleCooldownMs,
  getNextRarity,
  pickCraftResult,
  rollDailyCapsuleGift,
} from './ecosystemLogic';
import type { BountyTask, CodeSnippetRecord, NftGiftRecord } from '../types';

test('getNextRarity steps up rarity ladder and stops at Mythic', () => {
  assert.equal(getNextRarity('Common'), 'Rare');
  assert.equal(getNextRarity('Rare'), 'Epic');
  assert.equal(getNextRarity('Epic'), 'Legendary');
  assert.equal(getNextRarity('Legendary'), 'Mythic');
  assert.equal(getNextRarity('Mythic'), null);
  assert.equal(RARITY_ORDER.length, 5);
});

test('canCraftThreeNfts enforces 3 same-rarity non-Mythic NFTs', () => {
  const base: Omit<NftGiftRecord, 'id' | 'rarity'> = {
    giftId: 'vc-core',
    giftName: 'Core',
    editionNumber: 1,
    senderId: 'u1',
    senderName: 'A',
    recipientId: 'u1',
    recipientName: 'A',
    discussionId: '',
    replyId: '',
    message: '',
    isFreePromo: true,
    pricePaid: 0,
    currency: 'USD',
    createdAt: '2026-12-20T00:00:00.000Z',
  };
  const owned: NftGiftRecord[] = [
    { ...base, id: 't1', rarity: 'Common' },
    { ...base, id: 't2', rarity: 'Common' },
    { ...base, id: 't3', rarity: 'Common' },
    { ...base, id: 't4', rarity: 'Rare' },
    { ...base, id: 'm1', rarity: 'Mythic' },
    { ...base, id: 'm2', rarity: 'Mythic' },
    { ...base, id: 'm3', rarity: 'Mythic' },
  ];

  assert.equal(canCraftThreeNfts(['t1', 't2'], owned).reason, 'count');
  assert.equal(canCraftThreeNfts(['t1', 't2', 't4'], owned).reason, 'mismatch');
  assert.equal(canCraftThreeNfts(['m1', 'm2', 'm3'], owned).reason, 'max_rarity');
  const ok = canCraftThreeNfts(['t1', 't2', 't3'], owned);
  assert.equal(ok.valid, true);
  assert.equal(ok.targetRarity, 'Rare');
});

test('capsule cooldown, daily roll, and craft result are deterministic', () => {
  const now = Date.parse('2026-12-25T12:00:00.000Z');
  assert.equal(getCapsuleCooldownMs(null, now), 0);
  assert.equal(getCapsuleCooldownMs('2026-12-24T11:59:00.000Z', now), 0);
  const rem = getCapsuleCooldownMs('2026-12-25T10:00:00.000Z', now);
  assert.equal(formatCooldownHms(rem), '22:00:00');
  assert.ok(rollDailyCapsuleGift(42).id.length > 0);
  assert.equal(pickCraftResult('Epic', 3).rarity, 'Epic');
});

test('filterBounties and filterSnippets sort and filter accurately', () => {
  const bounties: BountyTask[] = [
    { id: '1', title: 'A', description: '', category: 'bugfix', rewardUsd: 50, rewardXp: 100, status: 'completed', authorId: 'u', authorName: 'U', assigneeId: '', assigneeName: '', applications: [], createdAt: '', updatedAt: '' },
    { id: '2', title: 'B', description: '', category: 'security', rewardUsd: 100, rewardXp: 200, status: 'open', authorId: 'u', authorName: 'U', assigneeId: '', assigneeName: '', applications: [], createdAt: '', updatedAt: '' },
    { id: '3', title: 'C', description: '', category: 'feature', rewardUsd: 300, rewardXp: 200, status: 'open', authorId: 'u', authorName: 'U', assigneeId: '', assigneeName: '', applications: [], createdAt: '', updatedAt: '' },
  ];
  assert.deepEqual(filterBounties(bounties, 'open', 'all').map((b) => b.id), ['3', '2']);
  assert.deepEqual(filterBounties(bounties, 'all', 'security').map((b) => b.id), ['2']);

  const snippets: CodeSnippetRecord[] = [
    { id: 's1', title: 'Grid Helper', description: 'layout', language: 'css', code: '.a{}', tags: ['grid'], authorId: 'u', authorName: 'U', likesCount: 5, likedBy: [], createdAt: '' },
    { id: 's2', title: 'Retry Hook', description: 'fetch', language: 'typescript', code: 'export {}', tags: ['net'], authorId: 'u', authorName: 'U', likesCount: 12, likedBy: [], createdAt: '' },
  ];
  assert.deepEqual(filterSnippets(snippets, 'all', '').map((s) => s.id), ['s2', 's1']);
  assert.deepEqual(filterSnippets(snippets, 'css', 'grid').map((s) => s.id), ['s1']);
});

test('buildSandboxSrcDoc escapes closing script tags for JS preview', () => {
  const html = buildSandboxSrcDoc({ language: 'javascript', code: 'console.log("</script>")' });
  assert.ok(html.includes('<\\/script>'));
  assert.equal(buildSandboxSrcDoc({ language: 'python', code: 'print(1)' }), '');
});

test('computeUserAchievements and computeHackathonTimeRemaining compute expected metrics', () => {
  const ach = computeUserAchievements({
    ownedGiftsCount: 6,
    ordersCount: 2,
    softwareCount: 0,
    gamesPlayedOrCreated: 1,
    bestScore: 250,
    craftCount: 1,
    snippetsCount: 0,
    bountiesCompleted: 0,
    referralsCount: 1,
  });
  const nft = ach.find((a) => a.id === 'nft-collector');
  assert.equal(nft?.unlocked, true);
  assert.equal(nft?.pct, 100);
  const soft = ach.find((a) => a.id === 'builder');
  assert.equal(soft?.unlocked, false);
  assert.equal(computeHackathonTimeRemaining('2026-12-27T12:00:00.000Z', Date.parse('2026-12-25T09:00:00.000Z')), '2d 3h');
});
