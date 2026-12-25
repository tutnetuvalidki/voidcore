export const PLATFORM_FEE_RATE = 0.08;
export const MAX_UPLOAD_BYTES = 250 * 1024 * 1024; // 250 MB

export const ALLOWED_UPLOAD_EXTENSIONS = [
  '.zip',
  '.tar',
  '.gz',
  '.tgz',
  '.7z',
  '.dmg',
  '.pkg',
  '.deb',
  '.rpm',
  '.appimage',
  '.apk',
  '.vsix',
  '.whl',
  '.jar',
  '.py',
  '.ts',
  '.tsx',
  '.js',
  '.rs',
  '.go',
  '.md',
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
] as const;

export const BLOCKED_UPLOAD_EXTENSIONS = [
  '.exe',
  '.bat',
  '.cmd',
  '.scr',
  '.vbs',
  '.ps1',
  '.msi',
  '.com',
  '.pif',
  '.hta',
  '.dll',
  '.sys',
  '.reg',
] as const;

export function calculateOrderBreakdown(prices: number[]): {
  subtotal: number;
  platformFee: number;
  sellerNet: number;
  total: number;
  isFree: boolean;
} {
  const safePrices = prices.map((p) => (Number.isFinite(p) && p > 0 ? p : 0));
  const rawSubtotal = safePrices.reduce((sum, p) => sum + p, 0);
  const subtotal = Math.round(rawSubtotal * 100) / 100;
  const platformFee = subtotal === 0 ? 0 : Math.round(subtotal * PLATFORM_FEE_RATE * 100) / 100;
  const sellerNet = Math.round((subtotal - platformFee) * 100) / 100;
  return {
    subtotal,
    platformFee,
    sellerNet,
    total: subtotal,
    isFree: subtotal === 0,
  };
}

export function slugifyTitle(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  return cleaned || 'untitled-item';
}

export function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_-]{3,32}$/.test(username.trim());
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) && email.trim().length <= 200;
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface FileInspectionInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
}

export interface FileInspectionResult {
  allowed: boolean;
  extension: string;
  scanStatus: 'pending_manual_review' | 'blocked_extension';
  reason: string;
}

export function extractFileExtension(fileName: string): string {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.tar.gz')) return '.gz';
  const dot = lower.lastIndexOf('.');
  if (dot <= 0) return '';
  return lower.slice(dot);
}

export function inspectUploadMetadata(input: FileInspectionInput): FileInspectionResult {
  const ext = extractFileExtension(input.fileName);
  if (!ext) {
    return {
      allowed: false,
      extension: 'unknown',
      scanStatus: 'blocked_extension',
      reason: 'Files without a recognized extension are rejected.',
    };
  }
  if ((BLOCKED_UPLOAD_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      allowed: false,
      extension: ext,
      scanStatus: 'blocked_extension',
      reason: `Executable or script extension "${ext}" is blocked automatically pending signed distribution review.`,
    };
  }
  if (!(ALLOWED_UPLOAD_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      allowed: false,
      extension: ext,
      scanStatus: 'blocked_extension',
      reason: `Extension "${ext}" is not on the VOIDCORE allowlist.`,
    };
  }
  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0 || input.sizeBytes > MAX_UPLOAD_BYTES) {
    return {
      allowed: false,
      extension: ext,
      scanStatus: 'blocked_extension',
      reason: 'File size must be between 1 byte and 250 MB.',
    };
  }
  if (!/^[a-fA-F0-9]{64}$/.test(input.sha256)) {
    return {
      allowed: false,
      extension: ext,
      scanStatus: 'blocked_extension',
      reason: 'A valid 64-character SHA-256 digest is required.',
    };
  }
  return {
    allowed: true,
    extension: ext,
    scanStatus: 'pending_manual_review',
    reason: 'Format and SHA-256 digest accepted. Public downloads remain disabled until antivirus scanning or moderator review completes.',
  };
}

export interface RateCheckResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
}

export function evaluateSlidingWindowRateLimit(
  timestamps: number[],
  nowMs: number,
  maxAttempts: number,
  windowMs: number
): { result: RateCheckResult; updatedTimestamps: number[] } {
  const recent = timestamps.filter((t) => nowMs - t < windowMs);
  if (recent.length >= maxAttempts) {
    const oldest = Math.min(...recent);
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (nowMs - oldest)) / 1000));
    return {
      result: { allowed: false, retryAfterSeconds, remainingAttempts: 0 },
      updatedTimestamps: recent,
    };
  }
  const updated = [...recent, nowMs];
  return {
    result: {
      allowed: true,
      retryAfterSeconds: 0,
      remainingAttempts: Math.max(0, maxAttempts - updated.length),
    },
    updatedTimestamps: updated,
  };
}

export type DistributionMode = 'for-sale' | 'open-source' | 'free';

export function getDistributionMode(item: {
  price: number;
  license?: string;
  tags: string[];
  category?: string;
}): DistributionMode {
  if (item.price > 0) return 'for-sale';
  const lowerTags = item.tags.map((t) => t.toLowerCase());
  if (lowerTags.includes('freeware') || lowerTags.includes('closed-source')) {
    return 'free';
  }
  if (
    lowerTags.includes('open-source') ||
    lowerTags.includes('opensource') ||
    lowerTags.includes('oss') ||
    item.category === 'Open Source' ||
    /\b(mit|apache|gpl|lgpl|agpl|bsd|mpl|isc|unlicense|open[- ]?source)\b/i.test(item.license || '')
  ) {
    return 'open-source';
  }
  return 'free';
}

export function filterAndSortSoftware<T extends {
  title: string;
  shortDescription: string;
  category: string;
  price: number;
  license?: string;
  ratingAvg: number;
  downloadsCount: number;
  createdAt: string;
  tags: string[];
}>(
  items: T[],
  options: {
    query?: string;
    category?: string;
    pricing?: 'all' | 'free' | 'paid' | 'for-sale' | 'open-source' | 'freeware';
    sort?: 'popular' | 'newest' | 'rating' | 'price-asc' | 'price-desc';
  }
): T[] {
  const q = (options.query || '').trim().toLowerCase();
  const cat = options.category && options.category !== 'All' ? options.category : null;

  const filtered = items.filter((item) => {
    if (cat && item.category !== cat) return false;
    if (options.pricing === 'free' && item.price > 0) return false;
    if ((options.pricing === 'paid' || options.pricing === 'for-sale') && item.price === 0) return false;
    if (options.pricing === 'open-source' && getDistributionMode(item) !== 'open-source') return false;
    if (options.pricing === 'freeware' && getDistributionMode(item) !== 'free') return false;
    if (q) {
      const hay = `${item.title} ${item.shortDescription} ${item.category} ${item.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (options.sort) {
    case 'newest':
      sorted.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
      break;
    case 'rating':
      sorted.sort((a, b) => b.ratingAvg - a.ratingAvg);
      break;
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'popular':
    default:
      sorted.sort((a, b) => b.downloadsCount - a.downloadsCount);
      break;
  }
  return sorted;
}

export function buildThreadId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

export function formatCurrency(amount: number): string {
  if (amount <= 0) return 'Free';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizeSearchQuery(input: string): string {
  return input.replace(/[<>]/g, '').trim().slice(0, 120);
}

export const CRYPTO_NETWORK_LABELS = {
  USDT_TRC20: 'USDT (TRC-20)',
  ETH_ERC20: 'ETH / USDT (ERC-20)',
  USDT_BEP20: 'USDT (BEP-20)',
  BTC: 'Bitcoin (BTC)',
  SOL: 'Solana (SOL)',
  TON: 'Toncoin (TON)',
} as const;

export type ValidCryptoNetwork = keyof typeof CRYPTO_NETWORK_LABELS;

export function isValidCardLast4(last4: string): boolean {
  return /^[0-9]{4}$/.test(last4.trim());
}

export function looksLikeSensitiveSecret(input: string): boolean {
  const trimmed = input.trim();
  // Reject 12-24 word seed phrases or 64-hex raw private keys or full card numbers (13-19 digits)
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 12 && words.length <= 24 && words.every((w) => /^[a-z]+$/i.test(w))) {
    return true;
  }
  const digitsOnly = trimmed.replace(/[\s-]+/g, '');
  if (/^[0-9]{13,19}$/.test(digitsOnly)) {
    return true;
  }
  return false;
}

export function isValidCryptoAddress(network: ValidCryptoNetwork, address: string): boolean {
  const addr = address.trim();
  if (!addr || looksLikeSensitiveSecret(addr)) return false;
  switch (network) {
    case 'USDT_TRC20':
      return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(addr);
    case 'ETH_ERC20':
    case 'USDT_BEP20':
      return /^0x[a-fA-F0-9]{40}$/.test(addr);
    case 'BTC':
      return /^(bc1[a-zA-HJ-NP-Z0-9]{25,62}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(addr);
    case 'SOL':
      return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr);
    case 'TON':
      return /^(EQ|UQ)[a-zA-Z0-9_-]{46}$/.test(addr);
    default:
      return false;
  }
}

export function maskWalletAddress(address: string): string {
  const clean = address.trim();
  if (clean.length <= 12) return clean;
  return `${clean.slice(0, 6)}…${clean.slice(-4)}`;
}

export function formatPaymentMethodLabel(method: {
  type: 'card' | 'crypto';
  cardBrand?: string;
  cardLast4?: string;
  cryptoNetwork?: ValidCryptoNetwork;
  walletAddress?: string;
}): string {
  if (method.type === 'card') {
    const brand = method.cardBrand || 'Card';
    const last4 = method.cardLast4 || '0000';
    return `${brand} •••• ${last4}`;
  }
  const net = method.cryptoNetwork ? CRYPTO_NETWORK_LABELS[method.cryptoNetwork] : 'Crypto';
  const shortAddr = method.walletAddress ? maskWalletAddress(method.walletAddress) : '';
  return shortAddr ? `${net} · ${shortAddr}` : net;
}

export function calculateSellerPayout(price: number): {
  grossAmount: number;
  platformFee: number;
  sellerNet: number;
} {
  const safePrice = Number.isFinite(price) && price > 0 ? Math.round(price * 100) / 100 : 0;
  const platformFee = safePrice === 0 ? 0 : Math.round(safePrice * PLATFORM_FEE_RATE * 100) / 100;
  const sellerNet = Math.round((safePrice - platformFee) * 100) / 100;
  return { grossAmount: safePrice, platformFee, sellerNet };
}

export const NFT_PROMO_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
export const NFT_PROMO_DEFAULT_END_MS = 1798549751000; // 2026-12-29T13:09:11.000Z

export function isNftPromoActive(nowMs: number = Date.now(), endMs: number = NFT_PROMO_DEFAULT_END_MS): boolean {
  return Number.isFinite(nowMs) && nowMs < endMs;
}

export function getNftPromoRemaining(
  nowMs: number = Date.now(),
  endMs: number = NFT_PROMO_DEFAULT_END_MS
): { active: boolean; days: number; hours: number; minutes: number; seconds: number } {
  const diff = Math.max(0, endMs - nowMs);
  if (diff <= 0) {
    return { active: false, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { active: true, days, hours, minutes, seconds };
}

export function getEffectiveNftPrice(
  postPromoPrice: number,
  nowMs: number = Date.now(),
  endMs: number = NFT_PROMO_DEFAULT_END_MS
): number {
  if (isNftPromoActive(nowMs, endMs)) return 0;
  return Number.isFinite(postPromoPrice) && postPromoPrice > 0 ? postPromoPrice : 0;
}

export function formatNftEdition(serialPrefix: string, editionNumber: number): string {
  const safe = Math.max(1, Math.floor(editionNumber));
  return `${serialPrefix} #${String(safe).padStart(3, '0')}`;
}

export function getNftCheckoutPrice(
  gift: { isLaunchFree?: boolean; postPromoPrice: number },
  nowMs: number = Date.now(),
  endMs: number = NFT_PROMO_DEFAULT_END_MS
): number {
  const basePrice = Number.isFinite(gift.postPromoPrice) && gift.postPromoPrice > 0 ? gift.postPromoPrice : 0;
  if (gift.isLaunchFree && isNftPromoActive(nowMs, endMs)) return 0;
  return basePrice;
}

export function isSafeGameUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      host === '0.0.0.0' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host) ||
      host === '::1' ||
      host.startsWith('[::1]')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export const MAX_WARNINGS_BEFORE_BAN = 3;

export const VALID_ADMIN_SCOPES = ['sales', 'services', 'chat', 'full'] as const;
export type ValidAdminScope = (typeof VALID_ADMIN_SCOPES)[number];

export function normalizeAdminScopes(raw: unknown): ValidAdminScope[] {
  if (!Array.isArray(raw)) {
    // Legacy admin markers without explicit scopes default to full access
    return ['full'];
  }
  const unique = new Set<ValidAdminScope>();
  for (const item of raw) {
    if (typeof item === 'string' && (VALID_ADMIN_SCOPES as readonly string[]).includes(item)) {
      unique.add(item as ValidAdminScope);
    }
  }
  return Array.from(unique);
}

export function hasScopeAccess(
  isRootOwner: boolean,
  scopes: readonly ValidAdminScope[],
  required: 'sales' | 'services' | 'chat' | 'full'
): boolean {
  if (isRootOwner) return true;
  if (scopes.includes('full')) return true;
  if (required === 'full') return false;
  return scopes.includes(required);
}

export function computeWarningStrike(
  currentWarnings: number,
  currentlyBanned: boolean
): {
  nextWarningsCount: number;
  shouldAutoBan: boolean;
  nextIsBanned: boolean;
  remainingBeforeBan: number;
} {
  const safeCurrent = Number.isFinite(currentWarnings) && currentWarnings > 0 ? Math.floor(currentWarnings) : 0;
  const nextWarningsCount = Math.min(99, safeCurrent + 1);
  const shouldAutoBan = !currentlyBanned && nextWarningsCount >= MAX_WARNINGS_BEFORE_BAN;
  const nextIsBanned = currentlyBanned || nextWarningsCount >= MAX_WARNINGS_BEFORE_BAN;
  const remainingBeforeBan = Math.max(0, MAX_WARNINGS_BEFORE_BAN - nextWarningsCount);
  return {
    nextWarningsCount,
    shouldAutoBan,
    nextIsBanned,
    remainingBeforeBan,
  };
}

