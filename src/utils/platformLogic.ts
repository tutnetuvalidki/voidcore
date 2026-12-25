import type {
  Discussion,
  DiscussionReply,
  GameListing,
  GameScoreRecord,
  JokeRecord,
  MiniGameId,
  NftMarketListing,
  ServiceOrderRecord,
  ServiceOrderStatus,
  ServiceReviewRecord,
} from '../types';
import { isSafeExternalUrl } from './voidcoreLogic';

// ---------------- 1. Game Tournaments & Leaderboard ----------------
export function getCurrentSeasonKey(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export interface RankedLeaderboardEntry extends GameScoreRecord {
  rank: number;
  rewardXp: number;
  badgeKey: 'gold' | 'silver' | 'bronze' | null;
}

export function isLowerScoreBetter(gameId: MiniGameId): boolean {
  return gameId === 'memory';
}

export function rankLeaderboardEntries(
  entries: readonly GameScoreRecord[],
  gameId: MiniGameId,
  seasonKey?: string,
  maxItems = 10
): RankedLeaderboardEntry[] {
  const lowerBetter = isLowerScoreBetter(gameId);
  const bestByUser = new Map<string, GameScoreRecord>();

  for (const e of entries) {
    if (e.gameId !== gameId) continue;
    if (seasonKey && e.seasonKey !== seasonKey) continue;
    if (!Number.isFinite(e.score) || e.score <= 0) continue;
    const prev = bestByUser.get(e.userId);
    if (!prev) {
      bestByUser.set(e.userId, e);
      continue;
    }
    const isBetter = lowerBetter ? e.score < prev.score : e.score > prev.score;
    if (isBetter) bestByUser.set(e.userId, e);
  }

  const sorted = Array.from(bestByUser.values()).sort((a, b) =>
    lowerBetter ? a.score - b.score : b.score - a.score
  );

  return sorted.slice(0, maxItems).map((item, idx) => {
    const rank = idx + 1;
    const rewardXp = rank === 1 ? 250 : rank === 2 ? 150 : rank === 3 ? 100 : 0;
    const badgeKey = rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : null;
    return { ...item, rank, rewardXp, badgeKey };
  });
}

// ---------------- 2. Nested Forum Reply Tree & Safe Image URL ----------------
export interface ReplyTreeNode {
  reply: DiscussionReply;
  children: ReplyTreeNode[];
  depth: number;
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return true;
  if (!isSafeExternalUrl(trimmed)) return false;
  // Block obvious non-http(s) or oversized strings
  return trimmed.length <= 500 && /^https:\/\/[^\s]+$/i.test(trimmed);
}

export function buildReplyTree(replies: readonly DiscussionReply[], maxDepth = 3): ReplyTreeNode[] {
  const byId = new Map<string, ReplyTreeNode>();
  const roots: ReplyTreeNode[] = [];

  for (const r of replies) {
    byId.set(r.id, { reply: r, children: [], depth: 0 });
  }

  const createsCycle = (nodeId: string, candidateParentId: string): boolean => {
    let cur: string | undefined = candidateParentId;
    const visited = new Set<string>([nodeId]);
    while (cur) {
      if (visited.has(cur)) return true;
      visited.add(cur);
      const p: string | undefined = byId.get(cur)?.reply.parentId;
      cur = p && byId.has(p) ? p : undefined;
    }
    return false;
  };

  for (const r of replies) {
    const node = byId.get(r.id)!;
    const parentId = r.parentId && r.parentId !== r.id ? r.parentId : '';
    const parentNode = parentId ? byId.get(parentId) : undefined;
    if (parentNode && !createsCycle(r.id, parentId)) {
      parentNode.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const assignDepth = (nodes: ReplyTreeNode[], depth: number) => {
    for (const n of nodes) {
      n.depth = Math.min(depth, maxDepth);
      assignDepth(n.children, depth + 1);
    }
  };
  assignDepth(roots, 0);

  return roots;
}

// ---------------- 3. NFT Secondary Marketplace & Auctions ----------------
export const MIN_AUCTION_INCREMENT_USD = 1;

export function isAuctionEnded(listing: NftMarketListing, nowMs: number = Date.now()): boolean {
  if (listing.saleType !== 'auction') return false;
  const end = Date.parse(listing.endsAt);
  return Number.isFinite(end) && nowMs >= end;
}

export function validateNftBid(
  listing: NftMarketListing,
  bidAmount: number,
  bidderId: string,
  nowMs: number = Date.now()
): { valid: boolean; reason?: 'closed' | 'ended' | 'own' | 'type' | 'low' } {
  if (listing.status !== 'active') return { valid: false, reason: 'closed' };
  if (listing.saleType !== 'auction') return { valid: false, reason: 'type' };
  if (isAuctionEnded(listing, nowMs)) return { valid: false, reason: 'ended' };
  if (listing.sellerId === bidderId) return { valid: false, reason: 'own' };
  const floor = Math.max(listing.price, listing.highestBid > 0 ? listing.highestBid + MIN_AUCTION_INCREMENT_USD : listing.price);
  if (!Number.isFinite(bidAmount) || bidAmount < floor) return { valid: false, reason: 'low' };
  return { valid: true };
}

export function canBuyFixedListing(listing: NftMarketListing, buyerId: string): boolean {
  return (
    listing.status === 'active' &&
    listing.saleType === 'fixed' &&
    listing.sellerId !== buyerId &&
    listing.price > 0
  );
}

// ---------------- 4. Daily Challenges & Duels ----------------
export interface DailyChallengeItem {
  id: string;
  kind: 'chess' | 'code' | 'security';
  xpReward: number;
  titleEn: string;
  titleRu: string;
  titleKa: string;
  promptEn: string;
  promptRu: string;
  promptKa: string;
  snippet?: string;
  options: readonly string[];
  correctIndex: number;
  explanationEn: string;
  explanationRu: string;
  explanationKa: string;
}

export const CHALLENGE_POOL: readonly DailyChallengeItem[] = [
  {
    id: 'chess-mate-in-1-backrank',
    kind: 'chess',
    xpReward: 40,
    titleEn: 'Back-Rank Mate',
    titleRu: 'Мат на последней горизонтали',
    titleKa: 'მატი ბოლო ჰორიზონტალზე',
    promptEn: 'White: Kg1, Re1. Black: Kg8, pawns f7, g7, h7. Which move delivers mate in 1?',
    promptRu: 'Белые: Kg1, Re1. Чёрные: Kg8, пешки f7, g7, h7. Какой ход ставит мат в 1?',
    promptKa: 'თეთრები: Kg1, Re1. შავები: Kg8, პაიკები f7, g7, h7. რომელი სვლაა მატი 1-ში?',
    options: ['Re8#', 'Re7', 'Rf1', 'Kf1'],
    correctIndex: 0,
    explanationEn: 'Black pawns trap the king on the 8th rank, so Re8# is immediate checkmate.',
    explanationRu: 'Чёрные пешки запирают короля на 8-й горизонтали, поэтому Re8# — мгновенный мат.',
    explanationKa: 'შავი პაიკები კეტავენ მეფეს, Re8# არის დაუყოვნებლივი მატი.',
  },
  {
    id: 'code-ts-immutability',
    kind: 'code',
    xpReward: 35,
    titleEn: 'Safe State Update',
    titleRu: 'Безопасное обновление состояния',
    titleKa: 'უსაფრთხო განახლება',
    promptEn: 'Which snippet appends an item without mutating the original React state array?',
    promptRu: 'Какой вариант добавляет элемент без мутации исходного массива?',
    promptKa: 'რომელი ვარიანტი არ ცვლის საწყის მასივს?',
    snippet: 'const items = ["a", "b"];',
    options: ['items.push("c")', '[...items, "c"]', 'items.splice(0, 0, "c")', 'items.sort()'],
    correctIndex: 1,
    explanationEn: 'Spread syntax creates a new array reference so React reliably triggers a re-render.',
    explanationRu: 'Spread-синтаксис создаёт новый массив, чтобы React корректно обновил интерфейс.',
    explanationKa: 'Spread ქმნის ახალ მასივს და React სწორად განახლდება.',
  },
  {
    id: 'sec-url-scheme',
    kind: 'security',
    xpReward: 45,
    titleEn: 'URL Scheme Guard',
    titleRu: 'Защита от опасных ссылок',
    titleKa: 'ბმულების დაცვა',
    promptEn: 'Which URL must be rejected before rendering an external link href?',
    promptRu: 'Какую ссылку нужно отклонить перед вставкой в атрибут href?',
    promptKa: 'რომელი ბმული უნდა დაიბლოკოს href-მდე?',
    options: [
      'https://voidcore.dev/docs',
      'https://github.com/org/repo',
      'javascript:alert(1)',
      'https://example.org/guide',
    ],
    correctIndex: 2,
    explanationEn: 'The javascript: scheme executes script when clicked; always enforce https:// allowlisting.',
    explanationRu: 'Схема javascript: выполняет код при клике — всегда разрешайте только https://.',
    explanationKa: 'javascript: ასრულებს კოდს — დაუშვით მხოლოდ https://.',
  },
  {
    id: 'chess-fork-knight',
    kind: 'chess',
    xpReward: 40,
    titleEn: 'Royal Knight Fork',
    titleRu: 'Королевская вилка конём',
    titleKa: 'მხედრის ჩანგალი',
    promptEn: 'A knight jumps to a square attacking both the enemy king and queen simultaneously. What is this tactic?',
    promptRu: 'Конь атакует одновременно короля и ферзя соперника. Как называется этот приём?',
    promptKa: 'მხედარი ერთდროულად უტევს მეფეს და ლაზიერს. რა ჰქვია ამ ტაქტიკას?',
    options: ['Pin', 'Fork', 'Skewer', 'Zugzwang'],
    correctIndex: 1,
    explanationEn: 'A fork attacks two or more valuable pieces at once, forcing a material gain.',
    explanationRu: 'Вилка одновременно атакует две или более важные фигуры и приносит материальный перевес.',
    explanationKa: 'ჩანგალი ერთდროულად უტევს ორ ან მეტ ფიგურას.',
  },
  {
    id: 'code-hash-algo',
    kind: 'security',
    xpReward: 35,
    titleEn: 'Release Integrity Check',
    titleRu: 'Проверка целостности файла',
    titleKa: 'ფაილის მთლიანობა',
    promptEn: 'Which hash algorithm is recommended for verifying software release checksums?',
    promptRu: 'Какой алгоритм хеширования рекомендуется для проверки контрольных сумм сборок?',
    promptKa: 'რომელი ჰეშია რეკომენდებული ფაილის შესამოწმებლად?',
    options: ['MD5', 'SHA-1', 'SHA-256', 'CRC16'],
    correctIndex: 2,
    explanationEn: 'SHA-256 is collision-resistant and standard for release verification; MD5 and SHA-1 are deprecated.',
    explanationRu: 'SHA-256 устойчив к коллизиям и является стандартом проверки; MD5 и SHA-1 устарели.',
    explanationKa: 'SHA-256 არის თანამედროვე სტანდარტი.',
  },
];

export function getDailyChallenges(dateKey: string): DailyChallengeItem[] {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const picked: DailyChallengeItem[] = [];
  for (let i = 0; i < 3; i++) {
    picked.push(CHALLENGE_POOL[(hash + i) % CHALLENGE_POOL.length]);
  }
  return picked;
}

// ---------------- 5. Profile Customization & Achievements ----------------
export interface ProfileFrameDef {
  id: string;
  labelEn: string;
  labelRu: string;
  labelKa: string;
  ringClass: string;
  minReputation: number;
}

export interface ProfileBannerDef {
  id: string;
  labelEn: string;
  labelRu: string;
  labelKa: string;
  gradientClass: string;
}

export const PROFILE_FRAMES: readonly ProfileFrameDef[] = [
  { id: 'obsidian', labelEn: 'Obsidian', labelRu: 'Обсидиан', labelKa: 'ობსიდიანი', ringClass: 'border-white/[0.15]', minReputation: 0 },
  { id: 'crimson', labelEn: 'Crimson Pulse', labelRu: 'Алый импульс', labelKa: 'ალისფერი', ringClass: 'border-[#D92332] ring-2 ring-[#D92332]/35', minReputation: 0 },
  { id: 'emerald', labelEn: 'Verified Emerald', labelRu: 'Изумруд', labelKa: 'ზურმუხტი', ringClass: 'border-emerald-400 ring-2 ring-emerald-400/30', minReputation: 0 },
  { id: 'cyan', labelEn: 'Cyber Cyan', labelRu: 'Кибер-циан', labelKa: 'ციანი', ringClass: 'border-sky-400 ring-2 ring-sky-400/30', minReputation: 0 },
  { id: 'gold', labelEn: 'Legend Gold', labelRu: 'Золото легенды', labelKa: 'ოქრო', ringClass: 'border-amber-400 ring-2 ring-amber-400/40', minReputation: 0 },
];

export const PROFILE_BANNERS: readonly ProfileBannerDef[] = [
  { id: 'void', labelEn: 'Void Dark', labelRu: 'Тёмный обсидиан', labelKa: 'ბნელი', gradientClass: 'from-[#101218] via-[#131620] to-[#0B0D13]' },
  { id: 'crimson', labelEn: 'Crimson Horizon', labelRu: 'Алый горизонт', labelKa: 'ალისფერი ჰორიზონტი', gradientClass: 'from-[#2A0E14] via-[#15121A] to-[#0B0D13]' },
  { id: 'cyber', labelEn: 'Cyber Slate', labelRu: 'Кибер-графит', labelKa: 'კიბერ სლეიტი', gradientClass: 'from-[#0D1E2E] via-[#111722] to-[#0B0D13]' },
  { id: 'emerald', labelEn: 'Forest Node', labelRu: 'Изумрудный узел', labelKa: 'მწვანე კვანძი', gradientClass: 'from-[#0C241E] via-[#10161B] to-[#0B0D13]' },
  { id: 'royal', labelEn: 'Royal Dusk', labelRu: 'Королевский закат', labelKa: 'სამეფო', gradientClass: 'from-[#1E1430] via-[#14131E] to-[#0B0D13]' },
];

export function getFrameClass(frameId?: string): string {
  return (PROFILE_FRAMES.find((f) => f.id === frameId) || PROFILE_FRAMES[0]).ringClass;
}

export function getBannerClass(bannerId?: string): string {
  return (PROFILE_BANNERS.find((b) => b.id === bannerId) || PROFILE_BANNERS[0]).gradientClass;
}

// ---------------- 6. Trending Weekly Digest ----------------
export function computeWeeklyTrendingTopics(
  discussions: readonly Discussion[],
  maxItems = 5
): Discussion[] {
  return [...discussions]
    .sort((a, b) => {
      const scoreA = a.likesCount * 2 + a.repliesCount * 3 + (a.poll ? 8 : 0) + (a.solvedReplyId ? 4 : 0);
      const scoreB = b.likesCount * 2 + b.repliesCount * 3 + (b.poll ? 8 : 0) + (b.solvedReplyId ? 4 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, maxItems);
}

export function computeWeeklyTrendingJokes(
  jokes: readonly JokeRecord[],
  maxItems = 4
): JokeRecord[] {
  return [...jokes]
    .sort((a, b) => (b.likesCount !== a.likesCount ? b.likesCount - a.likesCount : b.createdAt.localeCompare(a.createdAt)))
    .slice(0, maxItems);
}

export function computeWeeklyTrendingGames(
  games: readonly GameListing[],
  maxItems = 4
): GameListing[] {
  return [...games]
    .sort((a, b) => {
      const sA = a.playsCount + a.likesCount * 3;
      const sB = b.playsCount + b.likesCount * 3;
      return sB !== sA ? sB - sA : b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, maxItems);
}

// ---------------- 7. Service Escrow Workflow & Trust Score ----------------
export const SERVICE_ESCROW_STEPS: readonly ServiceOrderStatus[] = [
  'accepted',
  'in_progress',
  'in_review',
  'completed',
];

export function getEscrowStepIndex(status: ServiceOrderStatus): number {
  if (status === 'requested') return -1;
  return SERVICE_ESCROW_STEPS.indexOf(status);
}

export function getAllowedNextStatuses(
  order: ServiceOrderRecord,
  role: 'buyer' | 'seller' | 'admin'
): ServiceOrderStatus[] {
  if (order.status === 'completed' || order.status === 'cancelled') return [];
  if (role === 'admin') {
    return order.status === 'disputed' ? ['completed', 'cancelled', 'in_progress'] : ['completed', 'cancelled'];
  }
  if (role === 'seller') {
    if (order.status === 'requested') return ['accepted', 'cancelled'];
    if (order.status === 'accepted') return ['in_progress', 'disputed'];
    if (order.status === 'in_progress') return ['in_review', 'disputed'];
    if (order.status === 'in_review') return ['disputed'];
    return [];
  }
  // buyer
  if (order.status === 'requested') return ['cancelled'];
  if (order.status === 'accepted' || order.status === 'in_progress') return ['disputed'];
  if (order.status === 'in_review') return ['completed', 'disputed'];
  return [];
}

export function computeSellerTrustScore(reviews: readonly ServiceReviewRecord[]): {
  avg: number;
  count: number;
} {
  if (reviews.length === 0) return { avg: 0, count: 0 };
  const sum = reviews.reduce((acc, r) => acc + Math.max(1, Math.min(5, r.rating)), 0);
  return { avg: Math.round((sum / reviews.length) * 10) / 10, count: reviews.length };
}
