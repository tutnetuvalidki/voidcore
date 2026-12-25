import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderBreakdown,
  slugifyTitle,
  isValidUsername,
  isValidEmail,
  isSafeExternalUrl,
  inspectUploadMetadata,
  evaluateSlidingWindowRateLimit,
  filterAndSortSoftware,
  getDistributionMode,
  isValidCardLast4,
  isValidCryptoAddress,
  looksLikeSensitiveSecret,
  maskWalletAddress,
  formatPaymentMethodLabel,
  calculateSellerPayout,
  buildThreadId,
  formatCurrency,
  isNftPromoActive,
  getNftPromoRemaining,
  getEffectiveNftPrice,
  getNftCheckoutPrice,
  isSafeGameUrl,
  formatNftEdition,
  NFT_PROMO_DEFAULT_END_MS,
  MAX_WARNINGS_BEFORE_BAN,
  normalizeAdminScopes,
  hasScopeAccess,
  computeWarningStrike,
} from './voidcoreLogic';
import { FORUM_NFT_GIFTS, THEMED_NFT_GIFTS, ALL_NFT_GIFTS } from '../data/nftGifts';
import { resolveNft3DArchetype, getNftArchetypeCacheKey } from '../three/nftArchetypes';

test('order breakdown computes 8% platform fee accurately', () => {
  const paid = calculateOrderBreakdown([49, 25]);
  assert.equal(paid.subtotal, 74);
  assert.equal(paid.platformFee, 5.92);
  assert.equal(paid.sellerNet, 68.08);
  assert.equal(paid.isFree, false);

  const free = calculateOrderBreakdown([0, 0]);
  assert.equal(free.subtotal, 0);
  assert.equal(free.platformFee, 0);
  assert.equal(free.isFree, true);
});

test('slugifyTitle strips unsafe characters and normalizes spaces', () => {
  assert.equal(slugifyTitle('Sentinel Packet Guard v2!'), 'sentinel-packet-guard-v2');
  assert.equal(slugifyTitle('   '), 'untitled-item');
});

test('username, email, and safe URL validators enforce strict rules', () => {
  assert.equal(isValidUsername('void_dev01'), true);
  assert.equal(isValidUsername('a'), false);
  assert.equal(isValidUsername('bad space'), false);

  assert.equal(isValidEmail('dev@voidcore.io'), true);
  assert.equal(isValidEmail('not-an-email'), false);

  assert.equal(isSafeExternalUrl('https://voidcore.io/docs'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('http://insecure.example.com'), false);
  assert.equal(isSafeExternalUrl('/src/assets/images/test.jpg'), true);
});

test('file inspection blocks executables and accepts valid archives with SHA-256', () => {
  const validSha = 'a'.repeat(64);
  const blocked = inspectUploadMetadata({
    fileName: 'stealer.exe',
    mimeType: 'application/octet-stream',
    sizeBytes: 1024,
    sha256: validSha,
  });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.scanStatus, 'blocked_extension');

  const ok = inspectUploadMetadata({
    fileName: 'voidcore-cli-1.0.zip',
    mimeType: 'application/zip',
    sizeBytes: 4096,
    sha256: validSha,
  });
  assert.equal(ok.allowed, true);
  assert.equal(ok.scanStatus, 'pending_manual_review');

  const badHash = inspectUploadMetadata({
    fileName: 'tool.zip',
    mimeType: 'application/zip',
    sizeBytes: 4096,
    sha256: 'short',
  });
  assert.equal(badHash.allowed, false);
});

test('sliding window rate limiter blocks after max attempts', () => {
  let stamps: number[] = [];
  for (let i = 0; i < 3; i++) {
    const res = evaluateSlidingWindowRateLimit(stamps, 1000 + i * 100, 3, 60_000);
    assert.equal(res.result.allowed, true);
    stamps = res.updatedTimestamps;
  }
  const blocked = evaluateSlidingWindowRateLimit(stamps, 2000, 3, 60_000);
  assert.equal(blocked.result.allowed, false);
  assert.ok(blocked.result.retryAfterSeconds > 0);
});

test('filterAndSortSoftware filters by category, pricing, distribution mode, query, and sorts', () => {
  const catalog = [
    {
      title: 'Kronos Build',
      shortDescription: 'Fast compiler orchestration',
      category: 'Developer Tools',
      price: 49,
      license: 'Commercial Single-Seat',
      ratingAvg: 4.9,
      downloadsCount: 120,
      createdAt: '2026-02-01',
      tags: ['rust', 'for-sale'],
    },
    {
      title: 'OpenTrace',
      shortDescription: 'Open-source packet viewer',
      category: 'Network Utilities',
      price: 0,
      license: 'MIT License',
      ratingAvg: 4.5,
      downloadsCount: 300,
      createdAt: '2026-03-01',
      tags: ['network', 'open-source'],
    },
    {
      title: 'LocalNote Free',
      shortDescription: 'Freeware note tool',
      category: 'Other Software',
      price: 0,
      license: 'Freeware (Personal Use)',
      ratingAvg: 4.2,
      downloadsCount: 80,
      createdAt: '2026-03-05',
      tags: ['freeware'],
    },
  ];

  assert.equal(getDistributionMode(catalog[0]), 'for-sale');
  assert.equal(getDistributionMode(catalog[1]), 'open-source');
  assert.equal(getDistributionMode(catalog[2]), 'free');

  assert.equal(filterAndSortSoftware(catalog, { pricing: 'free' }).length, 2);
  assert.equal(filterAndSortSoftware(catalog, { pricing: 'for-sale' }).length, 1);
  assert.equal(filterAndSortSoftware(catalog, { pricing: 'open-source' })[0].title, 'OpenTrace');
  assert.equal(filterAndSortSoftware(catalog, { pricing: 'freeware' })[0].title, 'LocalNote Free');
  assert.equal(filterAndSortSoftware(catalog, { query: 'rust' })[0].title, 'Kronos Build');
  assert.equal(filterAndSortSoftware(catalog, { sort: 'newest' })[0].title, 'LocalNote Free');
  assert.equal(filterAndSortSoftware(catalog, { sort: 'popular' })[0].title, 'OpenTrace');
});

test('buildThreadId is deterministic regardless of argument order', () => {
  assert.equal(buildThreadId('userB', 'userA'), 'userA__userB');
  assert.equal(buildThreadId('userA', 'userB'), 'userA__userB');
  assert.equal(formatCurrency(0), 'Free');
  assert.equal(formatCurrency(29), '$29');
});

test('card last4, crypto wallet address validation, and secret-phrase protection work accurately', () => {
  assert.equal(isValidCardLast4('4242'), true);
  assert.equal(isValidCardLast4('42'), false);
  assert.equal(isValidCardLast4('4242424242424242'), false);

  assert.equal(looksLikeSensitiveSecret('4242 4242 4242 4242'), true);
  assert.equal(looksLikeSensitiveSecret('word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12'), false);
  assert.equal(looksLikeSensitiveSecret('abandon ability able about above absent absorb abstract absurd abuse access accident'), true);

  assert.equal(isValidCryptoAddress('USDT_TRC20', 'TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL'), true);
  assert.equal(isValidCryptoAddress('USDT_TRC20', '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'), false);
  assert.equal(isValidCryptoAddress('ETH_ERC20', '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'), true);
  assert.equal(isValidCryptoAddress('USDT_BEP20', '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'), true);
  assert.equal(isValidCryptoAddress('BTC', 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4'), true);
  assert.equal(isValidCryptoAddress('SOL', '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'), true);
  assert.equal(isValidCryptoAddress('TON', 'EQD4FPq-PRDieyQKkizFTRtSDyucUIqrj0v_zXJmqaDp6_0t'), true);

  assert.equal(maskWalletAddress('TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL'), 'TNPeea…YqeL');
  assert.equal(formatPaymentMethodLabel({ type: 'card', cardBrand: 'Visa', cardLast4: '4242' }), 'Visa •••• 4242');
  assert.equal(
    formatPaymentMethodLabel({ type: 'crypto', cryptoNetwork: 'USDT_TRC20', walletAddress: 'TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL' }),
    'USDT (TRC-20) · TNPeea…YqeL'
  );

  const payout = calculateSellerPayout(100);
  assert.equal(payout.grossAmount, 100);
  assert.equal(payout.platformFee, 8);
  assert.equal(payout.sellerNet, 92);
});

test('forum NFT gifts contain 15 unique items and enforce the 1-week free promo window', () => {
  assert.equal(FORUM_NFT_GIFTS.length, 15);
  assert.equal(new Set(FORUM_NFT_GIFTS.map((g) => g.id)).size, 15);

  const midPromo = NFT_PROMO_DEFAULT_END_MS - (2 * 86400 + 3 * 3600 + 15 * 60 + 4) * 1000;
  assert.equal(isNftPromoActive(midPromo), true);
  assert.equal(getEffectiveNftPrice(49, midPromo), 0);

  const rem = getNftPromoRemaining(midPromo);
  assert.equal(rem.active, true);
  assert.equal(rem.days, 2);
  assert.equal(rem.hours, 3);
  assert.equal(rem.minutes, 15);
  assert.equal(rem.seconds, 4);

  const afterPromo = NFT_PROMO_DEFAULT_END_MS + 1000;
  assert.equal(isNftPromoActive(afterPromo), false);
  assert.equal(getEffectiveNftPrice(49, afterPromo), 49);
  assert.equal(getNftPromoRemaining(afterPromo).active, false);

  assert.equal(formatNftEdition('VC-15', 7), 'VC-15 #007');
});

test('themed NFT catalog covers Chess, Software, Minecraft, and Other with 31 unique gifts', () => {
  const themes = new Set(THEMED_NFT_GIFTS.map((g) => g.theme));
  assert.ok(themes.has('Chess'));
  assert.ok(themes.has('Software'));
  assert.ok(themes.has('Minecraft'));
  assert.ok(themes.has('Other'));
  assert.equal(ALL_NFT_GIFTS.length, 31);
  assert.equal(new Set(ALL_NFT_GIFTS.map((g) => g.id)).size, 31);

  const midPromo = NFT_PROMO_DEFAULT_END_MS - 3600_000;
  assert.equal(FORUM_NFT_GIFTS.every((g) => g.isLaunchFree === true), true);
  assert.equal(THEMED_NFT_GIFTS.every((g) => g.isLaunchFree === false), true);
  assert.equal(getNftCheckoutPrice(FORUM_NFT_GIFTS[0], midPromo), 0);
  assert.equal(getNftCheckoutPrice(THEMED_NFT_GIFTS[0], midPromo), THEMED_NFT_GIFTS[0].postPromoPrice);
  assert.ok(getNftCheckoutPrice(THEMED_NFT_GIFTS[0], midPromo) > 0);
});

test('isSafeGameUrl allows public HTTPS games and blocks unsafe or local URLs', () => {
  assert.equal(isSafeGameUrl('https://voidcore.games/orbital-drift/'), true);
  assert.equal(isSafeGameUrl('http://insecure.example.com/game'), false);
  assert.equal(isSafeGameUrl('javascript:alert(1)'), false);
  assert.equal(isSafeGameUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeGameUrl('https://localhost:3000/game'), false);
  assert.equal(isSafeGameUrl('https://127.0.0.1/game'), false);
  assert.equal(isSafeGameUrl('https://192.168.1.5/game'), false);
  assert.equal(isSafeGameUrl('https://169.254.169.254/latest'), false);
});

test('scoped admin RBAC helpers isolate sales, services, chat, and full permissions', () => {
  assert.deepEqual(normalizeAdminScopes(undefined), ['full']);
  assert.deepEqual(normalizeAdminScopes(['sales', 'invalid', 'chat', 'sales']), ['sales', 'chat']);
  assert.deepEqual(normalizeAdminScopes([]), []);

  assert.equal(hasScopeAccess(true, [], 'full'), true);
  assert.equal(hasScopeAccess(false, ['sales'], 'sales'), true);
  assert.equal(hasScopeAccess(false, ['sales'], 'services'), false);
  assert.equal(hasScopeAccess(false, ['sales'], 'chat'), false);
  assert.equal(hasScopeAccess(false, ['services'], 'services'), true);
  assert.equal(hasScopeAccess(false, ['services'], 'chat'), false);
  assert.equal(hasScopeAccess(false, ['chat'], 'chat'), true);
  assert.equal(hasScopeAccess(false, ['chat'], 'full'), false);
  assert.equal(hasScopeAccess(false, ['full'], 'sales'), true);
  assert.equal(hasScopeAccess(false, ['full'], 'services'), true);
  assert.equal(hasScopeAccess(false, ['full'], 'chat'), true);
});

test('computeWarningStrike auto-bans on the 3rd warning', () => {
  assert.equal(MAX_WARNINGS_BEFORE_BAN, 3);

  const s1 = computeWarningStrike(0, false);
  assert.equal(s1.nextWarningsCount, 1);
  assert.equal(s1.shouldAutoBan, false);
  assert.equal(s1.nextIsBanned, false);
  assert.equal(s1.remainingBeforeBan, 2);

  const s2 = computeWarningStrike(1, false);
  assert.equal(s2.nextWarningsCount, 2);
  assert.equal(s2.shouldAutoBan, false);
  assert.equal(s2.nextIsBanned, false);
  assert.equal(s2.remainingBeforeBan, 1);

  const s3 = computeWarningStrike(2, false);
  assert.equal(s3.nextWarningsCount, 3);
  assert.equal(s3.shouldAutoBan, true);
  assert.equal(s3.nextIsBanned, true);
  assert.equal(s3.remainingBeforeBan, 0);

  const s4 = computeWarningStrike(3, true);
  assert.equal(s4.nextWarningsCount, 4);
  assert.equal(s4.shouldAutoBan, false);
  assert.equal(s4.nextIsBanned, true);
  assert.equal(s4.remainingBeforeBan, 0);
});

test('all 31 built-in NFTs map to unique bespoke 3D archetypes and community descriptions resolve by keyword', () => {
  const mapped = ALL_NFT_GIFTS.map((g) => resolveNft3DArchetype(g));
  assert.equal(mapped.length, 31);
  assert.equal(new Set(mapped).size, 31, 'Every built-in NFT should have its own unique 3D model archetype');

  assert.equal(
    resolveNft3DArchetype({ id: 'c1', name: 'Golden King', description: 'Chess king piece', theme: 'Chess', iconKey: 'Hexagon' }),
    'chess-king'
  );
  assert.equal(
    resolveNft3DArchetype({ id: 'c2', name: 'Алмазная кирка', description: 'Майнкрафт артефакт', theme: 'Minecraft', iconKey: 'Box' }),
    'voxel-pickaxe'
  );
  assert.equal(
    resolveNft3DArchetype({ id: 'c3', name: 'Space Booster', description: 'Deep space rocket', theme: 'Other', iconKey: 'Sparkles' }),
    'orbital-rocket'
  );
  assert.equal(
    resolveNft3DArchetype({ id: 'c4', name: 'SQL Cluster', description: 'Database vault', theme: 'Software', iconKey: 'Layers' }),
    'database-stack'
  );

  const keyA = getNftArchetypeCacheKey(ALL_NFT_GIFTS[0]);
  const keyB = getNftArchetypeCacheKey(ALL_NFT_GIFTS[1]);
  assert.notEqual(keyA, keyB);
});
