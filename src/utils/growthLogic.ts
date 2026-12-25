import type {
  GameScoreRecord,
  PublicProfile,
  PromoCodeRecord,
  RoadmapIdea,
  RoadmapStatus,
  SoftwareProduct,
} from '../types';

export interface XpBreakdown {
  totalXp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
  tierKey: 'recruit' | 'builder' | 'architect' | 'phantom' | 'apex';
}

export interface XpRewardItem {
  id: string;
  level: number;
  kind: 'frame' | 'banner' | 'badge';
  value: string;
  labelEn: string;
  labelRu: string;
  labelKa: string;
}

export const XP_PASS_REWARDS: readonly XpRewardItem[] = [
  { id: 'r-lv1', level: 1, kind: 'frame', value: 'obsidian', labelEn: 'Obsidian Ring', labelRu: 'Кольцо обсидиана', labelKa: 'ობსიდიანის რგოლი' },
  { id: 'r-lv2', level: 2, kind: 'banner', value: 'crimson', labelEn: 'Crimson Dawn Banner', labelRu: 'Баннер «Багровый рассвет»', labelKa: 'ალისფერი ბანერი' },
  { id: 'r-lv3', level: 3, kind: 'frame', value: 'emerald', labelEn: 'Emerald Pulse Frame', labelRu: 'Рамка «Изумруд»', labelKa: 'ზურმუხტის ჩარჩო' },
  { id: 'r-lv5', level: 5, kind: 'banner', value: 'cyber', labelEn: 'Cyber Matrix Banner', labelRu: 'Баннер «Кибер-матрица»', labelKa: 'კიბერ ბანერი' },
  { id: 'r-lv7', level: 7, kind: 'frame', value: 'gold', labelEn: 'Gilded Core Frame', labelRu: 'Золотая рамка ядра', labelKa: 'ოქროს ჩარჩო' },
  { id: 'r-lv10', level: 10, kind: 'badge', value: 'apex-architect', labelEn: 'Apex Architect Crest', labelRu: 'Эмблема «Апекс-архитектор»', labelKa: 'აპექს არქიტექტორი' },
];

export const XP_PER_LEVEL = 250;

export function calculateUserXp(input: {
  reputation?: number;
  softwareCount?: number;
  publicationsCount?: number;
  giftsCount?: number;
  gamesCount?: number;
  ordersCount?: number;
  bestAnswersCount?: number;
  referralsCount?: number;
  bestGameScore?: number;
}): XpBreakdown {
  const raw =
    Math.max(0, input.reputation || 0) * 12 +
    Math.max(0, input.softwareCount || 0) * 120 +
    Math.max(0, input.publicationsCount || 0) * 80 +
    Math.max(0, input.giftsCount || 0) * 35 +
    Math.max(0, input.gamesCount || 0) * 100 +
    Math.max(0, input.ordersCount || 0) * 45 +
    Math.max(0, input.bestAnswersCount || 0) * 75 +
    Math.max(0, input.referralsCount || 0) * 150 +
    Math.min(300, Math.floor(Math.max(0, input.bestGameScore || 0) / 5));

  const totalXp = Math.max(0, Math.round(raw));
  const level = Math.min(50, Math.floor(totalXp / XP_PER_LEVEL) + 1);
  const currentLevelXp = totalXp % XP_PER_LEVEL;
  const nextLevelXp = XP_PER_LEVEL;
  const progressPct = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));

  const tierKey: XpBreakdown['tierKey'] =
    level >= 10 ? 'apex' : level >= 7 ? 'phantom' : level >= 5 ? 'architect' : level >= 3 ? 'builder' : 'recruit';

  return { totalXp, level, currentLevelXp, nextLevelXp, progressPct, tierKey };
}

export function getBestGameScoreForUser(scores: GameScoreRecord[], uid: string): number {
  let best = 0;
  for (const s of scores) {
    if (s.userId === uid && s.score > best) best = s.score;
  }
  return best;
}

export function normalizePromoCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
}

export function applyPromoCodeToCart(
  items: Array<{ price: number; sellerId: string }>,
  codeInput: string,
  promoCodes: PromoCodeRecord[],
  nowMs = Date.now()
): {
  valid: boolean;
  reason: '' | 'empty' | 'not_found' | 'inactive' | 'expired' | 'exhausted' | 'no_eligible_items';
  appliedPromo: PromoCodeRecord | null;
  discountAmount: number;
  discountedSubtotal: number;
  originalSubtotal: number;
} {
  const originalSubtotal = Number(items.reduce((acc, i) => acc + Math.max(0, i.price), 0).toFixed(2));
  const cleanCode = normalizePromoCode(codeInput);
  if (!cleanCode) {
    return { valid: false, reason: 'empty', appliedPromo: null, discountAmount: 0, discountedSubtotal: originalSubtotal, originalSubtotal };
  }
  const promo = promoCodes.find((p) => normalizePromoCode(p.code) === cleanCode) || null;
  if (!promo) {
    return { valid: false, reason: 'not_found', appliedPromo: null, discountAmount: 0, discountedSubtotal: originalSubtotal, originalSubtotal };
  }
  if (!promo.active) {
    return { valid: false, reason: 'inactive', appliedPromo: null, discountAmount: 0, discountedSubtotal: originalSubtotal, originalSubtotal };
  }
  if (promo.expiresAt) {
    const expMs = Date.parse(promo.expiresAt);
    if (!Number.isNaN(expMs) && expMs < nowMs) {
      return { valid: false, reason: 'expired', appliedPromo: null, discountAmount: 0, discountedSubtotal: originalSubtotal, originalSubtotal };
    }
  }
  if (promo.maxUses > 0 && promo.usedCount >= promo.maxUses) {
    return { valid: false, reason: 'exhausted', appliedPromo: null, discountAmount: 0, discountedSubtotal: originalSubtotal, originalSubtotal };
  }

  const eligibleSubtotal = items
    .filter((i) => promo.sellerId === 'PLATFORM' || i.sellerId === promo.sellerId)
    .reduce((acc, i) => acc + Math.max(0, i.price), 0);

  if (eligibleSubtotal <= 0) {
    return { valid: false, reason: 'no_eligible_items', appliedPromo: null, discountAmount: 0, discountedSubtotal: originalSubtotal, originalSubtotal };
  }

  const pct = Math.min(80, Math.max(1, promo.discountPercent));
  const discountAmount = Number(((eligibleSubtotal * pct) / 100).toFixed(2));
  const discountedSubtotal = Number(Math.max(0, originalSubtotal - discountAmount).toFixed(2));

  return {
    valid: true,
    reason: '',
    appliedPromo: promo,
    discountAmount,
    discountedSubtotal,
    originalSubtotal,
  };
}

export function calculateBundlePrice(
  softwareIds: string[],
  catalog: SoftwareProduct[],
  discountPercent: number
): { regularTotal: number; bundleTotal: number; savings: number; validCount: number } {
  const uniqueIds = Array.from(new Set(softwareIds));
  const matched = uniqueIds
    .map((id) => catalog.find((s) => s.id === id))
    .filter((s): s is SoftwareProduct => Boolean(s));
  const regularTotal = Number(matched.reduce((acc, s) => acc + Math.max(0, s.price), 0).toFixed(2));
  const pct = Math.min(60, Math.max(5, Math.round(discountPercent)));
  const bundleTotal = Number((regularTotal * (1 - pct / 100)).toFixed(2));
  const savings = Number((regularTotal - bundleTotal).toFixed(2));
  return { regularTotal, bundleTotal, savings, validCount: matched.length };
}

export function generateReferralCode(uid: string, username?: string): string {
  const prefix = (username || 'VC')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4) || 'VC';
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = ((hash << 5) - hash + uid.charCodeAt(i)) | 0;
  }
  const suffix = Math.abs(hash).toString(36).toUpperCase().padStart(4, '0').slice(0, 4);
  return `VC-${prefix}${suffix}`;
}

export function extractReferralFromUrl(search: string): string {
  try {
    const params = new URLSearchParams(search);
    const ref = params.get('ref') || '';
    return normalizePromoCode(ref);
  } catch {
    return '';
  }
}

export function computeTeamScore(
  memberIds: string[],
  developers: PublicProfile[],
  scores: GameScoreRecord[]
): number {
  const memberSet = new Set(memberIds);
  let total = 0;
  for (const dev of developers) {
    if (memberSet.has(dev.uid)) {
      total += (dev.reputation || 0) * 5 + (dev.softwareCount || 0) * 20 + (dev.publicationsCount || 0) * 15;
    }
  }
  for (const s of scores) {
    if (memberSet.has(s.userId)) {
      total += Math.min(200, Math.floor(s.score / 5));
    }
  }
  return Math.round(total);
}

export function filterAndSortRoadmap(
  ideas: RoadmapIdea[],
  statusFilter: 'all' | RoadmapStatus
): RoadmapIdea[] {
  const filtered = statusFilter === 'all' ? ideas : ideas.filter((i) => i.status === statusFilter);
  const rank: Record<RoadmapStatus, number> = { in_progress: 0, planned: 1, done: 2 };
  return [...filtered].sort((a, b) => {
    if (b.votesCount !== a.votesCount) return b.votesCount - a.votesCount;
    return rank[a.status] - rank[b.status];
  });
}

export type ShowroomLightingPreset = 'crimson' | 'studio' | 'cyber' | 'gold';
export type ShowroomPodiumFinish = 'obsidian' | 'titanium' | 'marble' | 'bronze';
export type ShowroomMoodPreset = 'vault' | 'mist' | 'aurora';

export const SHOWROOM_LIGHTING_OPTIONS: readonly {
  id: ShowroomLightingPreset;
  keyHex: number;
  rimHex: number;
  fillHex: number;
  hemiSky: number;
  swatch: string;
}[] = [
  { id: 'crimson', keyHex: 0xfff0e0, rimHex: 0xe50925, fillHex: 0x6ea0ff, hemiSky: 0xb6cdff, swatch: '#E50925' },
  { id: 'studio', keyHex: 0xffffff, rimHex: 0xdbeafe, fillHex: 0xe2e8f0, hemiSky: 0xffffff, swatch: '#E2E8F0' },
  { id: 'cyber', keyHex: 0xe0f2fe, rimHex: 0x06b6d4, fillHex: 0x8b5cf6, hemiSky: 0x7dd3fc, swatch: '#06B6D4' },
  { id: 'gold', keyHex: 0xfff7ed, rimHex: 0xf59e0b, fillHex: 0xfef3c7, hemiSky: 0xfde68a, swatch: '#F59E0B' },
];

export const SHOWROOM_PODIUM_OPTIONS: readonly {
  id: ShowroomPodiumFinish;
  color: number;
  metalness: number;
  roughness: number;
  swatch: string;
}[] = [
  { id: 'obsidian', color: 0x0e1118, metalness: 0.72, roughness: 0.24, swatch: '#151922' },
  { id: 'titanium', color: 0x7c8798, metalness: 0.92, roughness: 0.22, swatch: '#7C8798' },
  { id: 'marble', color: 0xd8dce3, metalness: 0.08, roughness: 0.36, swatch: '#D8DCE3' },
  { id: 'bronze', color: 0x8f6239, metalness: 0.88, roughness: 0.28, swatch: '#A06D3E' },
];

export const SHOWROOM_MOOD_OPTIONS: readonly {
  id: ShowroomMoodPreset;
  bgHex: number;
  fogHex: number;
  fogDensity: number;
  floorHex: number;
  swatch: string;
}[] = [
  { id: 'vault', bgHex: 0x07090e, fogHex: 0x07090e, fogDensity: 0.045, floorHex: 0x0b0d14, swatch: '#07090E' },
  { id: 'mist', bgHex: 0x101520, fogHex: 0x101520, fogDensity: 0.055, floorHex: 0x151b28, swatch: '#1C2436' },
  { id: 'aurora', bgHex: 0x09131a, fogHex: 0x09131a, fogDensity: 0.048, floorHex: 0x0d1b24, swatch: '#0F2A33' },
];

export function sanitizeShowroomIds(ids: readonly string[], maxSlots = 6): string[] {
  const out: string[] = [];
  for (const id of ids) {
    if (typeof id === 'string' && id.trim() && !out.includes(id)) {
      out.push(id.trim());
    }
    if (out.length >= maxSlots) break;
  }
  return out;
}
