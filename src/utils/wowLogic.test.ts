import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildActivityPulse,
  buildProfileCardSvg,
  buildUniverseGraph,
  computeNftCombatStats,
  executeTerminalCommand,
  KONAMI_SEQUENCE,
  matchesKonamiSuffix,
  resolveArenaTurn,
  simulateArenaAiMove,
} from './wowLogic';

test('buildUniverseGraph places devs, teams, and software with valid edges', () => {
  const graph = buildUniverseGraph({
    developers: [
      {
        uid: 'u1', displayName: 'Elena', username: 'elena', bio: '', avatarUrl: '', country: '', website: '',
        role: 'verified_developer', reputation: 120, followersCount: 5, softwareCount: 1, publicationsCount: 0,
        isBanned: false, createdAt: '', updatedAt: '',
      },
    ],
    teams: [
      { id: 't1', name: 'Core Studio', tag: 'CORE', description: '', accentHex: '#F59E0B', ownerId: 'u1', ownerName: 'Elena', memberIds: ['u1'], createdAt: '', updatedAt: '' },
    ],
    software: [
      {
        id: 's1', slug: 's1', title: 'DiffPulse', shortDescription: '', description: '', category: 'Developer Tools',
        price: 0, currency: 'USD', version: '1.0', platforms: ['Linux'], changelog: '', license: 'MIT',
        systemRequirements: '', installInstructions: '', usageRules: '', coverUrl: '', downloadUrl: '',
        sha256: '', scanStatus: 'pending_review', status: 'published', sellerId: 'u1', sellerName: 'Elena',
        ratingAvg: 5, ratingCount: 1, viewsCount: 25, downloadsCount: 10, tags: [], createdAt: '', updatedAt: '',
      },
    ],
  });
  assert.equal(graph.nodes.length, 3);
  assert.equal(graph.edges.length, 2);
});

test('NFT Arena combat stats, crit, guard, and AI move behave cleanly', () => {
  const atk = computeNftCombatStats('Mythic', 2);
  const def = computeNftCombatStats('Common', 0);
  const critHit = resolveArenaTurn({ attackerStats: atk, defenderStats: def, move: 'pulse', defenderGuarding: false, roll: 0.05 });
  const guardedHit = resolveArenaTurn({ attackerStats: atk, defenderStats: def, move: 'strike', defenderGuarding: true, roll: 0.99 });
  const guardHeal = resolveArenaTurn({ attackerStats: def, defenderStats: atk, move: 'guard', defenderGuarding: false, roll: 0.5 });

  assert.equal(critHit.isCrit, true);
  assert.ok(critHit.damage > guardedHit.damage);
  assert.equal(guardedHit.blocked, true);
  assert.ok(guardHeal.healed > 0);
  assert.equal(simulateArenaAiMove(0.2, false, 0.1), 'guard');
});

test('executeTerminalCommand handles navigation, search, matrix secret, and unlock code', () => {
  const ctx = { displayName: 'Raul', reputation: 500, nftCount: 7, secretCount: 1, softwareCount: 12 };
  assert.equal(executeTerminalCommand('cd marketplace', ctx).navigateTo, 'marketplace');
  assert.equal(executeTerminalCommand('search eBPF', ctx).searchQuery, 'eBPF');
  assert.equal(executeTerminalCommand('unlock void2026', ctx).unlockSecretId, 'obsidian-echo');
  assert.equal(executeTerminalCommand('matrix', ctx).unlockSecretId, 'matrix-runner');
  assert.equal(executeTerminalCommand('clear', ctx).clear, true);
});

test('matchesKonamiSuffix detects Konami code case-insensitively', () => {
  assert.equal(matchesKonamiSuffix(['x', ...KONAMI_SEQUENCE]), true);
  assert.equal(matchesKonamiSuffix(['ArrowUp', 'ArrowDown']), false);
});

test('buildProfileCardSvg escapes XML and embeds metrics', () => {
  const svg = buildProfileCardSvg({
    displayName: 'Raul <Admin>',
    username: 'raul',
    role: 'super_admin',
    reputation: 999,
    nftCount: 12,
    xpLevel: 8,
    secretsCount: 3,
    theme: 'crimson',
    uid: 'uid_abc123',
  });
  assert.ok(svg.includes('Raul &lt;Admin&gt;'));
  assert.ok(!svg.includes('<Admin>'));
  assert.ok(svg.includes('LVL 8'));
});

test('buildActivityPulse aggregates and sorts chronological entries', () => {
  const pulse = buildActivityPulse({
    craftLogs: [{ id: 'c1', userId: 'u1', userName: 'A', sourceGiftIds: ['1', '2', '3'], sourceRarity: 'Common', resultGiftId: 'r1', resultGiftName: 'Blade', resultRarity: 'Rare', createdAt: '2026-12-25T00:00:00Z' }],
    hackathons: [],
    bounties: [],
    gameScores: [{ id: 'g1', gameId: 'snake', userId: 'u2', userName: 'B', score: 300, seasonKey: '2026-12', createdAt: '2026-12-26T00:00:00Z' }],
    snippets: [],
    discussions: [],
  });
  assert.equal(pulse.length, 2);
  assert.equal(pulse[0].kind, 'score');
});
