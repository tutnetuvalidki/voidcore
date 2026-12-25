import { ALL_NFT_GIFTS, type NftGiftDefinition } from '../data/nftGifts';
import type {
  BountyStatus,
  BountyTask,
  CodeSnippetRecord,
  GameListing,
  GameScoreRecord,
  HackathonEvent,
  NftGiftRecord,
  NftRarity,
  OrderRecord,
  PublicProfile,
  SnippetLanguage,
  SoftwareProduct,
} from '../types';

export const RARITY_ORDER: readonly NftRarity[] = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];

export function getNextRarity(rarity: NftRarity): NftRarity | null {
  const idx = RARITY_ORDER.indexOf(rarity);
  if (idx < 0 || idx >= RARITY_ORDER.length - 1) return null;
  return RARITY_ORDER[idx + 1];
}

export function canCraftThreeNfts(
  selectedGiftIds: string[],
  ownedRecords: NftGiftRecord[],
  catalog: readonly NftGiftDefinition[] = ALL_NFT_GIFTS
): { valid: boolean; reason: '' | 'count' | 'missing' | 'mismatch' | 'max_rarity'; sourceRarity?: NftRarity; targetRarity?: NftRarity } {
  if (selectedGiftIds.length !== 3) {
    return { valid: false, reason: 'count' };
  }
  const byTx = new Map(ownedRecords.map((r) => [r.id, r]));
  const picked = selectedGiftIds.map((id) => byTx.get(id)).filter((r): r is NftGiftRecord => Boolean(r));
  if (picked.length !== 3) {
    return { valid: false, reason: 'missing' };
  }
  const sourceRarity = picked[0].rarity;
  if (!picked.every((r) => r.rarity === sourceRarity)) {
    return { valid: false, reason: 'mismatch' };
  }
  const targetRarity = getNextRarity(sourceRarity);
  if (!targetRarity) {
    return { valid: false, reason: 'max_rarity' };
  }
  void catalog;
  return { valid: true, reason: '', sourceRarity, targetRarity };
}

export function pickCraftResult(
  targetRarity: NftRarity,
  seed: number,
  catalog: readonly NftGiftDefinition[] = ALL_NFT_GIFTS
): NftGiftDefinition {
  const pool = catalog.filter((g) => g.rarity === targetRarity);
  const safePool = pool.length > 0 ? pool : catalog;
  const idx = Math.abs(Math.floor(seed)) % safePool.length;
  return safePool[idx];
}

export function getCapsuleCooldownMs(lastClaimIso: string | null | undefined, nowMs = Date.now(), cooldownHours = 24): number {
  if (!lastClaimIso) return 0;
  const lastMs = Date.parse(lastClaimIso);
  if (Number.isNaN(lastMs)) return 0;
  const elapsed = nowMs - lastMs;
  const required = cooldownHours * 3600 * 1000;
  return Math.max(0, required - elapsed);
}

export function rollDailyCapsuleGift(
  seed: number,
  catalog: readonly NftGiftDefinition[] = ALL_NFT_GIFTS
): NftGiftDefinition {
  const roll = Math.abs(Math.floor(seed)) % 100;
  const rarity: NftRarity =
    roll >= 98 ? 'Mythic' : roll >= 90 ? 'Legendary' : roll >= 72 ? 'Epic' : roll >= 40 ? 'Rare' : 'Common';
  return pickCraftResult(rarity, seed * 7 + 13, catalog);
}

export function formatCooldownHms(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function filterBounties(
  bounties: BountyTask[],
  statusFilter: 'all' | BountyStatus,
  categoryFilter: 'all' | BountyTask['category']
): BountyTask[] {
  return [...bounties]
    .filter((b) => (statusFilter === 'all' ? true : b.status === statusFilter))
    .filter((b) => (categoryFilter === 'all' ? true : b.category === categoryFilter))
    .sort((a, b) => {
      const rank: Record<BountyStatus, number> = { open: 0, in_progress: 1, completed: 2 };
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return b.rewardUsd + b.rewardXp - (a.rewardUsd + a.rewardXp);
    });
}

export function filterSnippets(
  snippets: CodeSnippetRecord[],
  languageFilter: 'all' | SnippetLanguage,
  queryText: string
): CodeSnippetRecord[] {
  const q = queryText.trim().toLowerCase();
  return [...snippets]
    .filter((s) => (languageFilter === 'all' ? true : s.language === languageFilter))
    .filter(
      (s) =>
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q)) ||
        s.code.toLowerCase().includes(q)
    )
    .sort((a, b) => b.likesCount - a.likesCount);
}

export function buildSandboxSrcDoc(snippet: { language: SnippetLanguage; code: string }): string {
  if (snippet.language === 'html') {
    return snippet.code;
  }
  if (snippet.language === 'css') {
    return `<!doctype html><html><head><style>body{margin:0;padding:24px;background:#090b10;color:#f5f5f7;font-family:system-ui,sans-serif;}${snippet.code}</style></head><body><div class="demo-box preview-card">VOIDCORE CSS Preview</div><button class="btn">Action</button></body></html>`;
  }
  if (snippet.language === 'javascript') {
    const escaped = snippet.code.replace(/<\/script>/gi, '<\\/script>');
    return `<!doctype html><html><head><style>body{margin:0;padding:18px;background:#090b10;color:#e5e7eb;font-family:ui-monospace,monospace;font-size:13px;}pre{white-space:pre-wrap;margin:0;}</style></head><body><pre id="out"></pre><script>const _out=document.getElementById('out');const _orig=console.log;console.log=(...a)=>{_out.textContent+=a.map(x=>typeof x==='object'?JSON.stringify(x,null,2):String(x)).join(' ')+'\\n';_orig(...a);};try{${escaped}}catch(e){_out.style.color='#ff6b78';_out.textContent='Error: '+e.message;}</script></body></html>`;
  }
  return '';
}

export interface AchievementStatus {
  id: string;
  labelEn: string;
  labelRu: string;
  labelKa: string;
  current: number;
  target: number;
  unlocked: boolean;
  pct: number;
  color: string;
}

export function computeUserAchievements(input: {
  ownedGiftsCount: number;
  ordersCount: number;
  softwareCount: number;
  gamesPlayedOrCreated: number;
  bestScore: number;
  craftCount: number;
  snippetsCount: number;
  bountiesCompleted: number;
  referralsCount: number;
}): AchievementStatus[] {
  const defs = [
    { id: 'nft-collector', labelEn: 'NFT Collector', labelRu: 'Коллекционер NFT', labelKa: 'NFT კოლექციონერი', current: input.ownedGiftsCount, target: 5, color: '#D92332' },
    { id: 'forge-master', labelEn: 'Forge Alchemist', labelRu: 'Алхимик крафта', labelKa: 'კრაფტის ოსტატი', current: input.craftCount, target: 3, color: '#A78BFA' },
    { id: 'buyer', labelEn: 'Early Supporter', labelRu: 'Первый заказ', labelKa: 'პირველი შეკვეთა', current: input.ordersCount, target: 1, color: '#10B981' },
    { id: 'builder', labelEn: 'Software Creator', labelRu: 'Автор софта', labelKa: 'ავტორი', current: input.softwareCount, target: 1, color: '#06B6D4' },
    { id: 'arcade-pro', labelEn: 'Arcade Challenger', labelRu: 'Игрок аркады', labelKa: 'არკადის მოთამაშე', current: input.bestScore, target: 200, color: '#F59E0B' },
    { id: 'snippet-guru', labelEn: 'Snippet Author', labelRu: 'Автор сниппетов', labelKa: 'სნიპეტის ავტორი', current: input.snippetsCount, target: 2, color: '#38BDF8' },
    { id: 'bounty-hunter', labelEn: 'Bounty Hunter', labelRu: 'Охотник за баунти', labelKa: 'ბაუნთი ჰანტერი', current: input.bountiesCompleted, target: 1, color: '#FB7185' },
    { id: 'ambassador', labelEn: 'Community Ambassador', labelRu: 'Амбассадор', labelKa: 'ამბასადორი', current: input.referralsCount, target: 3, color: '#34D399' },
  ];
  return defs.map((d) => {
    const pct = Math.min(100, Math.round((Math.max(0, d.current) / d.target) * 100));
    return { ...d, unlocked: d.current >= d.target, pct };
  });
}

export function buildUserExportPayload(input: {
  profile: PublicProfile | null;
  orders: OrderRecord[];
  nftGifts: NftGiftRecord[];
  software: SoftwareProduct[];
  games: GameListing[];
  gameScores: GameScoreRecord[];
  hackathons: HackathonEvent[];
  bounties: BountyTask[];
  snippets: CodeSnippetRecord[];
  uid: string;
}) {
  return {
    exportedAt: new Date().toISOString(),
    platform: 'VOIDCORE',
    profile: input.profile,
    orders: input.orders,
    ownedNftGifts: input.nftGifts.filter((g) => g.recipientId === input.uid),
    publishedSoftware: input.software.filter((s) => s.sellerId === input.uid),
    createdGames: input.games.filter((g) => g.creatorId === input.uid),
    gameScores: input.gameScores.filter((s) => s.userId === input.uid),
    snippets: input.snippets.filter((s) => s.authorId === input.uid),
    bounties: input.bounties.filter((b) => b.authorId === input.uid || b.assigneeId === input.uid),
    hackathonSubmissions: input.hackathons.flatMap((h) =>
      h.submissions.filter((sub) => sub.authorId === input.uid).map((sub) => ({ hackathon: h.title, ...sub }))
    ),
  };
}

export function computeHackathonTimeRemaining(endsAtIso: string, nowMs = Date.now()): string {
  const endMs = Date.parse(endsAtIso);
  if (Number.isNaN(endMs) || endMs <= nowMs) return '00d 00h';
  const diffSec = Math.floor((endMs - nowMs) / 1000);
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  return days > 0 ? `${days}d ${hours}h` : `${hours}h ${mins}m`;
}

export const SEED_HACKATHONS: HackathonEvent[] = [
  {
    id: 'hack-voidcore-tools-2026',
    title: 'VOIDCORE DevTools Sprint',
    description: 'Build a lightweight CLI utility, browser extension, or developer dashboard that improves daily workflow.',
    theme: 'Developer Productivity',
    prizeBadge: 'Sprint Architect Crest',
    rewardXp: 500,
    endsAt: '2027-01-20T23:59:59.000Z',
    status: 'active',
    creatorId: 'seed_admin',
    creatorName: 'VOIDCORE',
    submissions: [
      {
        id: 'sub-seed-1',
        title: 'DiffPulse CLI',
        description: 'Zero-dependency terminal git diff visualizer with colorblind-safe obsidian themes.',
        projectUrl: 'https://github.com/',
        authorId: 'dev_elena',
        authorName: 'Elena K.',
        teamTag: 'CORE',
        votesCount: 14,
        voterIds: [],
        createdAt: '2026-12-20T12:00:00.000Z',
      },
    ],
    createdAt: '2026-12-18T10:00:00.000Z',
    updatedAt: '2026-12-20T12:00:00.000Z',
  },
];

export const SEED_BOUNTIES: BountyTask[] = [
  {
    id: 'bounty-seed-1',
    title: 'Add keyboard shortcut guide overlay to marketplace',
    description: 'Create a compact accessible modal triggered by "?" listing Ctrl+K search and quick route shortcuts.',
    category: 'feature',
    rewardUsd: 120,
    rewardXp: 250,
    status: 'open',
    authorId: 'dev_elena',
    authorName: 'Elena K.',
    assigneeId: '',
    assigneeName: '',
    applications: [],
    createdAt: '2026-12-21T09:00:00.000Z',
    updatedAt: '2026-12-21T09:00:00.000Z',
  },
  {
    id: 'bounty-seed-2',
    title: 'Audit SHA-256 verification edge cases for large ZIPs',
    description: 'Test chunked hashing behavior on archives over 100 MB and submit a clear markdown report.',
    category: 'security',
    rewardUsd: 200,
    rewardXp: 400,
    status: 'open',
    authorId: 'dev_marcus',
    authorName: 'Marcus Thorn',
    assigneeId: '',
    assigneeName: '',
    applications: [],
    createdAt: '2026-12-22T14:30:00.000Z',
    updatedAt: '2026-12-22T14:30:00.000Z',
  },
];

export const SEED_SNIPPETS: CodeSnippetRecord[] = [
  {
    id: 'snip-seed-1',
    title: 'Obsidian Glass Card (CSS)',
    description: 'Crisp dark translucent card surface with subtle hairline rim light.',
    language: 'css',
    code: `.demo-box {\n  padding: 24px 28px;\n  border-radius: 16px;\n  background: linear-gradient(145deg, #12151e, #0b0d14);\n  border: 1px solid rgba(255,255,255,0.1);\n  margin-bottom: 16px;\n  font-weight: 600;\n}\n.btn {\n  padding: 10px 18px;\n  border: 0;\n  border-radius: 10px;\n  background: #D92332;\n  color: #fff;\n  font-weight: 600;\n  cursor: pointer;\n}`,
    tags: ['css', 'dark', 'ui'],
    authorId: 'dev_elena',
    authorName: 'Elena K.',
    likesCount: 22,
    likedBy: [],
    createdAt: '2026-12-19T11:00:00.000Z',
  },
  {
    id: 'snip-seed-2',
    title: 'Retry Async Helper (JavaScript)',
    description: 'Minimal exponential backoff retry wrapper for resilient fetch calls.',
    language: 'javascript',
    code: `async function retry(fn, attempts = 3) {\n  for (let i = 0; i < attempts; i++) {\n    try {\n      return await fn();\n    } catch (err) {\n      if (i === attempts - 1) throw err;\n    }\n  }\n}\n\nlet count = 0;\nretry(async () => {\n  count++;\n  console.log('Attempt #' + count);\n  if (count < 2) throw new Error('Temp');\n  return 'OK!';\n}).then(res => console.log('Result:', res));`,
    tags: ['async', 'fetch', 'retry'],
    authorId: 'dev_marcus',
    authorName: 'Marcus Thorn',
    likesCount: 17,
    likedBy: [],
    createdAt: '2026-12-20T16:15:00.000Z',
  },
];
