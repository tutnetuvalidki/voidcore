import type {
  BountyTask,
  CodeSnippetRecord,
  DeveloperTeam,
  Discussion,
  GameScoreRecord,
  HackathonEvent,
  NftCraftLog,
  NftRarity,
  PublicProfile,
  SoftwareProduct,
} from '../types';

// --- 1. 3D Universe Graph ---
export type UniverseNodeKind = 'developer' | 'team' | 'software';

export interface UniverseNode {
  id: string;
  refId: string;
  kind: UniverseNodeKind;
  label: string;
  subtitle: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  colorHex: string;
}

export interface UniverseEdge {
  fromId: string;
  toId: string;
  colorHex: string;
}

export function buildUniverseGraph(input: {
  developers: PublicProfile[];
  teams: DeveloperTeam[];
  software: SoftwareProduct[];
}): { nodes: UniverseNode[]; edges: UniverseEdge[] } {
  const nodes: UniverseNode[] = [];
  const edges: UniverseEdge[] = [];
  const devNodeIds = new Set<string>();

  const devs = input.developers.slice(0, 24);
  devs.forEach((dev, i) => {
    const angle = (i / Math.max(1, devs.length)) * Math.PI * 2;
    const ring = 4.5 + (i % 3) * 1.15;
    const y = Math.sin(i * 1.7) * 1.6;
    const id = `dev:${dev.uid}`;
    devNodeIds.add(id);
    nodes.push({
      id,
      refId: dev.uid,
      kind: 'developer',
      label: dev.displayName,
      subtitle: `@${dev.username} · ${dev.reputation} rep`,
      x: Math.cos(angle) * ring,
      y,
      z: Math.sin(angle) * ring,
      radius: 0.28 + Math.min(0.22, (dev.reputation || 0) / 1000),
      colorHex: '#06B6D4',
    });
  });

  const teams = input.teams.slice(0, 12);
  teams.forEach((tm, i) => {
    const angle = (i / Math.max(1, teams.length)) * Math.PI * 2 + 0.4;
    const id = `team:${tm.id}`;
    nodes.push({
      id,
      refId: tm.id,
      kind: 'team',
      label: tm.name,
      subtitle: `[${tm.tag}] · ${tm.memberIds.length} members`,
      x: Math.cos(angle) * 2.4,
      y: Math.cos(i * 1.3) * 1.1,
      z: Math.sin(angle) * 2.4,
      radius: 0.42,
      colorHex: tm.accentHex || '#F59E0B',
    });
    tm.memberIds.forEach((uid) => {
      const target = `dev:${uid}`;
      if (devNodeIds.has(target)) {
        edges.push({ fromId: id, toId: target, colorHex: tm.accentHex || '#F59E0B' });
      }
    });
  });

  const prods = input.software.slice(0, 18);
  prods.forEach((sw, i) => {
    const angle = (i / Math.max(1, prods.length)) * Math.PI * 2 + 0.2;
    const ring = 8.4 + (i % 2) * 1.1;
    const id = `sw:${sw.id}`;
    nodes.push({
      id,
      refId: sw.id,
      kind: 'software',
      label: sw.title,
      subtitle: `${sw.category} · v${sw.version}`,
      x: Math.cos(angle) * ring,
      y: Math.sin(i * 2.1) * 2.0,
      z: Math.sin(angle) * ring,
      radius: 0.25,
      colorHex: '#38BDF8',
    });
    const sellerNode = `dev:${sw.sellerId}`;
    if (devNodeIds.has(sellerNode)) {
      edges.push({ fromId: sellerNode, toId: id, colorHex: '#38BDF8' });
    }
  });

  return { nodes, edges };
}

// --- 2. NFT Arena Duels ---
export type ArenaMove = 'strike' | 'pulse' | 'guard';

export interface ArenaStats {
  maxHp: number;
  attack: number;
  defense: number;
  critChance: number;
}

const RARITY_POWER: Record<NftRarity, { hp: number; atk: number; def: number; crit: number }> = {
  Common: { hp: 100, atk: 20, def: 8, crit: 0.12 },
  Rare: { hp: 120, atk: 25, def: 11, crit: 0.16 },
  Epic: { hp: 145, atk: 31, def: 14, crit: 0.2 },
  Legendary: { hp: 175, atk: 38, def: 18, crit: 0.25 },
  Mythic: { hp: 210, atk: 46, def: 22, crit: 0.3 },
};

export function computeNftCombatStats(rarity: NftRarity, seedOffset = 0): ArenaStats {
  const base = RARITY_POWER[rarity] || RARITY_POWER.Common;
  const variance = Math.abs(seedOffset) % 5;
  return {
    maxHp: base.hp + variance * 4,
    attack: base.atk + variance,
    defense: base.def,
    critChance: base.crit,
  };
}

export function resolveArenaTurn(input: {
  attackerStats: ArenaStats;
  defenderStats: ArenaStats;
  move: ArenaMove;
  defenderGuarding: boolean;
  roll: number; // 0..1 deterministic random
}): { damage: number; isCrit: boolean; blocked: boolean; healed: number } {
  if (input.move === 'guard') {
    const healed = Math.round(input.attackerStats.maxHp * 0.08);
    return { damage: 0, isCrit: false, blocked: false, healed };
  }
  const basePower = input.move === 'pulse' ? input.attackerStats.attack * 1.28 : input.attackerStats.attack;
  const isCrit = input.roll < input.attackerStats.critChance;
  const critMult = isCrit ? 1.55 : 1.0;
  let raw = basePower * critMult - input.defenderStats.defense * 0.55;
  let blocked = false;
  if (input.defenderGuarding) {
    raw *= 0.4;
    blocked = true;
  }
  return {
    damage: Math.max(6, Math.round(raw)),
    isCrit,
    blocked,
    healed: 0,
  };
}

export function simulateArenaAiMove(aiHpRatio: number, playerGuarding: boolean, roll: number): ArenaMove {
  if (aiHpRatio < 0.35 && roll < 0.42) return 'guard';
  if (playerGuarding && roll < 0.55) return 'pulse';
  return roll > 0.65 ? 'pulse' : 'strike';
}

// --- 3. Secret Artifacts / Easter Eggs ---
export interface SecretArtifact {
  id: string;
  code: string;
  titleEn: string;
  titleRu: string;
  titleKa: string;
  hintEn: string;
  hintRu: string;
  hintKa: string;
  rewardXp: number;
  colorHex: string;
}

export const SECRET_ARTIFACTS: readonly SecretArtifact[] = [
  {
    id: 'konami-key',
    code: 'KONAMI',
    titleEn: 'Arcade Konami Key',
    titleRu: 'Ключ Конами',
    titleKa: 'კონამის გასაღები',
    hintEn: 'Press ↑ ↑ ↓ ↓ ← → ← → B A anywhere.',
    hintRu: 'Нажмите ↑ ↑ ↓ ↓ ← → ← → B A в любом месте.',
    hintKa: 'დააჭირეთ ↑ ↑ ↓ ↓ ← → ← → B A.',
    rewardXp: 250,
    colorHex: '#F59E0B',
  },
  {
    id: 'obsidian-echo',
    code: 'VOID2026',
    titleEn: 'Obsidian Echo',
    titleRu: 'Обсидиановое эхо',
    titleKa: 'ობსიდიანის ექო',
    hintEn: 'Run "unlock void2026" inside the Dev Terminal (Ctrl+~).',
    hintRu: 'Введите "unlock void2026" в терминале (Ctrl+~).',
    hintKa: 'ჩაწერეთ "unlock void2026" ტერმინალში.',
    rewardXp: 200,
    colorHex: '#D92332',
  },
  {
    id: 'five-clicks',
    code: 'LOGO5',
    titleEn: 'Architect Sigil',
    titleRu: 'Печать архитектора',
    titleKa: 'არქიტექტორის ნიშანი',
    hintEn: 'Click the VOIDCORE logo 5 times fast.',
    hintRu: 'Нажмите на логотип VOIDCORE 5 раз подряд.',
    hintKa: 'დააკლიკეთ VOIDCORE-ს ლოგოზე 5-ჯერ.',
    rewardXp: 150,
    colorHex: '#06B6D4',
  },
  {
    id: 'matrix-runner',
    code: 'MATRIX',
    titleEn: 'Ghost in the Shell',
    titleRu: 'Призрак в терминале',
    titleKa: 'აჩრდილი ტერმინალში',
    hintEn: 'Run the "matrix" command in the Dev Terminal.',
    hintRu: 'Запустите команду "matrix" в терминале.',
    hintKa: 'გაუშვით "matrix" ბრძანება ტერმინალში.',
    rewardXp: 150,
    colorHex: '#10B981',
  },
];

export const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
] as const;

export function matchesKonamiSuffix(keys: readonly string[]): boolean {
  if (keys.length < KONAMI_SEQUENCE.length) return false;
  const tail = keys.slice(-KONAMI_SEQUENCE.length);
  return KONAMI_SEQUENCE.every((expected, idx) => tail[idx].toLowerCase() === expected.toLowerCase());
}

// --- 4. Activity Pulse Aggregator ---
export interface PulseItem {
  id: string;
  kind: 'craft' | 'hackathon' | 'bounty' | 'score' | 'snippet' | 'discussion';
  actor: string;
  headline: string;
  timestamp: string;
  colorHex: string;
  route?: 'community' | 'developers' | 'services' | 'games' | 'articles';
}

export function buildActivityPulse(input: {
  craftLogs: NftCraftLog[];
  hackathons: HackathonEvent[];
  bounties: BountyTask[];
  gameScores: GameScoreRecord[];
  snippets: CodeSnippetRecord[];
  discussions: Discussion[];
}): PulseItem[] {
  const items: PulseItem[] = [];

  input.craftLogs.slice(0, 6).forEach((c) => {
    items.push({
      id: `pulse-craft-${c.id}`,
      kind: 'craft',
      actor: c.userName,
      headline: `forged ${c.resultGiftName} (${c.resultRarity})`,
      timestamp: c.createdAt,
      colorHex: '#A78BFA',
      route: 'community',
    });
  });

  input.hackathons.slice(0, 4).forEach((h) => {
    h.submissions.slice(0, 3).forEach((s) => {
      items.push({
        id: `pulse-hack-${s.id}`,
        kind: 'hackathon',
        actor: s.authorName,
        headline: `entered "${s.title}" in ${h.title}`,
        timestamp: s.createdAt,
        colorHex: '#F59E0B',
        route: 'developers',
      });
    });
  });

  input.bounties.slice(0, 5).forEach((b) => {
    items.push({
      id: `pulse-bounty-${b.id}`,
      kind: 'bounty',
      actor: b.authorName,
      headline: `posted $${b.rewardUsd} bounty: ${b.title}`,
      timestamp: b.createdAt,
      colorHex: '#10B981',
      route: 'services',
    });
  });

  input.gameScores.slice(0, 4).forEach((g) => {
    items.push({
      id: `pulse-score-${g.id}`,
      kind: 'score',
      actor: g.userName,
      headline: `scored ${g.score} pts in ${g.gameId}`,
      timestamp: g.createdAt,
      colorHex: '#06B6D4',
      route: 'games',
    });
  });

  input.snippets.slice(0, 4).forEach((sn) => {
    items.push({
      id: `pulse-snip-${sn.id}`,
      kind: 'snippet',
      actor: sn.authorName,
      headline: `shared ${sn.language} snippet: ${sn.title}`,
      timestamp: sn.createdAt,
      colorHex: '#38BDF8',
      route: 'articles',
    });
  });

  input.discussions.slice(0, 4).forEach((d) => {
    items.push({
      id: `pulse-disc-${d.id}`,
      kind: 'discussion',
      actor: d.authorName,
      headline: `started: ${d.title}`,
      timestamp: d.createdAt,
      colorHex: '#D92332',
      route: 'community',
    });
  });

  return items
    .sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0))
    .slice(0, 12);
}

// --- 5. Developer Terminal Parser ---
export interface TerminalOutput {
  lines: string[];
  navigateTo?: string;
  searchQuery?: string;
  unlockSecretId?: string;
  toggleSynth?: boolean;
  clear?: boolean;
}

export function executeTerminalCommand(raw: string, context: {
  displayName: string;
  reputation: number;
  nftCount: number;
  secretCount: number;
  softwareCount: number;
}): TerminalOutput {
  const trimmed = raw.trim();
  if (!trimmed) return { lines: [] };
  const [cmdRaw, ...rest] = trimmed.split(/\s+/);
  const cmd = cmdRaw.toLowerCase();
  const arg = rest.join(' ');

  if (cmd === 'clear' || cmd === 'cls') {
    return { lines: [], clear: true };
  }
  if (cmd === 'help') {
    return {
      lines: [
        'VOIDCORE CLI v2.0 — Available commands:',
        '  help               Show this command list',
        '  ls                 List platform routes',
        '  cd <route>         Navigate (home, marketplace, services, games, articles, community, developers, roadmap, dashboard)',
        '  search <query>     Jump to marketplace search',
        '  whoami             Show active profile summary',
        '  stats              Display ecosystem metrics',
        '  synth              Toggle ambient synth audio',
        '  secrets            Check secret artifacts progress',
        '  unlock <code>      Redeem a hidden artifact code',
        '  matrix             Trigger hidden signal',
        '  clear              Clear terminal output',
      ],
    };
  }
  if (cmd === 'ls') {
    return {
      lines: ['home/  marketplace/  services/  games/  articles/  community/  developers/  roadmap/  dashboard/'],
    };
  }
  if (cmd === 'cd') {
    const target = arg.toLowerCase().replace(/\/$/, '');
    const allowed = ['home', 'marketplace', 'services', 'games', 'articles', 'community', 'developers', 'roadmap', 'dashboard', 'wallet'];
    if (!allowed.includes(target)) {
      return { lines: [`cd: unknown route "${target}". Try "ls".`] };
    }
    return { lines: [`→ Jumping to #${target}`], navigateTo: target };
  }
  if (cmd === 'search') {
    if (!arg) return { lines: ['Usage: search <keyword>'] };
    return { lines: [`→ Searching marketplace for "${arg}"...`], navigateTo: 'marketplace', searchQuery: arg };
  }
  if (cmd === 'whoami') {
    return {
      lines: [
        `user: ${context.displayName}`,
        `reputation: ${context.reputation}`,
        `nfts: ${context.nftCount}`,
        `secrets: ${context.secretCount}/${SECRET_ARTIFACTS.length}`,
      ],
    };
  }
  if (cmd === 'stats') {
    return {
      lines: [
        `VOIDCORE Status: ONLINE`,
        `Catalog items: ${context.softwareCount}`,
        `Your NFTs: ${context.nftCount}`,
        `Secrets unlocked: ${context.secretCount}/${SECRET_ARTIFACTS.length}`,
      ],
    };
  }
  if (cmd === 'synth') {
    return { lines: ['♪ Toggling procedural Web Audio Synth...'], toggleSynth: true };
  }
  if (cmd === 'secrets') {
    return {
      lines: [
        `Secret Artifacts: ${context.secretCount}/${SECRET_ARTIFACTS.length}`,
        ...SECRET_ARTIFACTS.map((s) => `  • ${s.titleEn}: ${s.hintEn}`),
      ],
    };
  }
  if (cmd === 'matrix') {
    return {
      lines: [
        '01010110 01001111 01001001 01000100 01000011 01001111 01010010 01000101',
        '★ Secret artifact unlocked: Ghost in the Shell (+150 XP)',
      ],
      unlockSecretId: 'matrix-runner',
    };
  }
  if (cmd === 'unlock') {
    const code = arg.trim().toUpperCase();
    const hit = SECRET_ARTIFACTS.find((s) => s.code === code);
    if (!hit) {
      return { lines: [`Invalid code "${arg}". Keep exploring.`] };
    }
    return {
      lines: [`★ Artifact unlocked: ${hit.titleEn} (+${hit.rewardXp} XP)`],
      unlockSecretId: hit.id,
    };
  }
  return { lines: [`Command not found: ${cmd}. Type "help".`] };
}

// --- 6. SVG Badge Card Builder (PNG/SVG Export) ---
export type BadgeCardTheme = 'obsidian' | 'crimson' | 'cyan' | 'gold';

const CARD_THEMES: Record<BadgeCardTheme, { bg1: string; bg2: string; accent: string; glow: string }> = {
  obsidian: { bg1: '#0E1116', bg2: '#1A2230', accent: '#7DD3FC', glow: 'rgba(125,211,252,0.28)' },
  crimson: { bg1: '#1a0a0e', bg2: '#0c0d12', accent: '#ff4d5e', glow: 'rgba(255,77,94,0.35)' },
  cyan: { bg1: '#071319', bg2: '#0d1420', accent: '#06B6D4', glow: 'rgba(6,182,212,0.32)' },
  gold: { bg1: '#181307', bg2: '#0e1017', accent: '#F59E0B', glow: 'rgba(245,158,11,0.32)' },
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildProfileCardSvg(input: {
  displayName: string;
  username: string;
  role: string;
  reputation: number;
  nftCount: number;
  xpLevel: number;
  secretsCount: number;
  theme: BadgeCardTheme;
  uid: string;
}): string {
  const th = CARD_THEMES[input.theme] || CARD_THEMES.obsidian;
  const safeName = escapeXml(input.displayName.slice(0, 28));
  const safeHandle = escapeXml(`@${input.username.slice(0, 22)}`);
  const safeRole = escapeXml(input.role.replace('_', ' ').toUpperCase());
  const initial = escapeXml((input.displayName.trim().charAt(0) || 'V').toUpperCase());

  // Deterministic mini QR-style matrix (7x7) derived from uid
  let qrRects = '';
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const corner = (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      const ch = input.uid.charCodeAt((r * 7 + c) % Math.max(1, input.uid.length)) || 42;
      if (corner || (ch + r * 3 + c * 5) % 2 === 0) {
        qrRects += `<rect x="${560 + c * 10}" y="${220 + r * 10}" width="8" height="8" rx="1.5" fill="#F5F5F7" opacity="${corner ? 0.95 : 0.72}"/>`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="340" viewBox="0 0 680 340">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${th.bg1}"/>
      <stop offset="100%" stop-color="${th.bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="85%" cy="18%" r="55%">
      <stop offset="0%" stop-color="${th.glow}"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
  </defs>
  <rect width="680" height="340" rx="22" fill="url(#bg)"/>
  <rect width="680" height="340" rx="22" fill="url(#glow)"/>
  <rect x="1.5" y="1.5" width="677" height="337" rx="21" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1.5"/>
  <rect x="40" y="38" width="76" height="76" rx="18" fill="${th.accent}" fill-opacity="0.2" stroke="${th.accent}" stroke-width="2"/>
  <text x="78" y="88" font-family="system-ui, sans-serif" font-size="34" font-weight="700" fill="#F5F5F7" text-anchor="middle">${initial}</text>
  <text x="136" y="68" font-family="system-ui, sans-serif" font-size="28" font-weight="700" fill="#F5F5F7">${safeName}</text>
  <text x="136" y="96" font-family="ui-monospace, monospace" font-size="14" fill="#9298A5">${safeHandle} · ${safeRole}</text>
  <text x="640" y="62" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="3" fill="${th.accent}" text-anchor="end">VOIDCORE</text>
  <line x1="40" y1="152" x2="640" y2="152" stroke="rgba(255,255,255,0.08)"/>
  <g font-family="ui-monospace, monospace">
    <text x="40" y="198" font-size="11" fill="#9298A5">REPUTATION</text>
    <text x="40" y="232" font-size="30" font-weight="700" fill="#F5F5F7">${input.reputation}</text>
    <text x="190" y="198" font-size="11" fill="#9298A5">NFT VAULT</text>
    <text x="190" y="232" font-size="30" font-weight="700" fill="${th.accent}">${input.nftCount}</text>
    <text x="330" y="198" font-size="11" fill="#9298A5">XP LEVEL</text>
    <text x="330" y="232" font-size="30" font-weight="700" fill="#F59E0B">LVL ${input.xpLevel}</text>
    <text x="455" y="198" font-size="11" fill="#9298A5">SECRETS</text>
    <text x="455" y="232" font-size="30" font-weight="700" fill="#10B981">${input.secretsCount}/${SECRET_ARTIFACTS.length}</text>
  </g>
  <rect x="552" y="212" width="84" height="84" rx="10" fill="rgba(7,8,11,0.75)" stroke="rgba(255,255,255,0.12)"/>
  ${qrRects}
  <text x="40" y="294" font-family="ui-monospace, monospace" font-size="11" fill="#9298A5">VERIFIED VOIDCORE CREATOR PASS</text>
</svg>`;
}
