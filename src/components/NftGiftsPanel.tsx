import { useEffect, useState } from 'react';
import {
  Gift,
  Clock,
  Check,
  X,
  Hexagon,
  Flame,
  Terminal,
  KeyRound,
  Crown,
  Cpu,
  Flower2,
  MoonStar,
  Box,
  Gem,
  Eye,
  Sparkles,
  Zap,
  Orbit,
  Shield,
  Swords,
  Castle,
  Code2,
  Database,
  Pickaxe,
  Blocks,
  Rocket,
  Radio,
  Dices,
  Bot,
  Layers,
  Compass,
  Plus,
} from 'lucide-react';
import {
  ALL_NFT_GIFTS,
  NFT_RARITY_META,
  getNftGiftById,
  getLocalizedThemeLabel,
  type NftGiftDefinition,
  type NftGiftIconKey,
  type NftGiftRarity,
  type NftTheme,
} from '../data/nftGifts';
import {
  formatCurrency,
  formatNftEdition,
  getNftCheckoutPrice,
  getNftPromoRemaining,
  isNftPromoActive,
} from '../utils/voidcoreLogic';
import type { Language, NftCraftLog, NftGiftRecord, NftMarketListing, NftMarketSaleType, PublicProfile } from '../types';
import type { Translations } from '../i18n';
import { PLATFORM_COPY } from '../data/platformI18n';
import { GROWTH_COPY } from '../data/growthI18n';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import { WOW_COPY } from '../data/wowI18n';
import { Nft3DPreview } from './Nft3DPreview';
import { Nft3DViewerModal } from './Nft3DViewerModal';
import { NftMarketPanel } from './NftMarketPanel';
import { NftShowroom3D } from './NftShowroom3D';
import { NftForgePanel } from './NftForgePanel';
import { NftArenaPanel } from './NftArenaPanel';

export function NftGiftIcon({
  iconKey,
  className,
  color,
}: {
  iconKey: NftGiftIconKey;
  className?: string;
  color?: string;
}) {
  const props = { className: className || 'w-6 h-6', style: color ? { color } : undefined };
  switch (iconKey) {
    case 'Flame': return <Flame {...props} />;
    case 'Terminal': return <Terminal {...props} />;
    case 'KeyRound': return <KeyRound {...props} />;
    case 'Crown': return <Crown {...props} />;
    case 'Cpu': return <Cpu {...props} />;
    case 'Flower2': return <Flower2 {...props} />;
    case 'MoonStar': return <MoonStar {...props} />;
    case 'Box': return <Box {...props} />;
    case 'Gem': return <Gem {...props} />;
    case 'Eye': return <Eye {...props} />;
    case 'Sparkles': return <Sparkles {...props} />;
    case 'Zap': return <Zap {...props} />;
    case 'Orbit': return <Orbit {...props} />;
    case 'Shield': return <Shield {...props} />;
    case 'Swords': return <Swords {...props} />;
    case 'Castle': return <Castle {...props} />;
    case 'Code2': return <Code2 {...props} />;
    case 'Database': return <Database {...props} />;
    case 'Pickaxe': return <Pickaxe {...props} />;
    case 'Blocks': return <Blocks {...props} />;
    case 'Rocket': return <Rocket {...props} />;
    case 'Radio': return <Radio {...props} />;
    case 'Dices': return <Dices {...props} />;
    case 'Bot': return <Bot {...props} />;
    case 'Layers': return <Layers {...props} />;
    case 'Compass': return <Compass {...props} />;
    case 'Hexagon':
    default: return <Hexagon {...props} />;
  }
}

export function getLocalizedGiftName(gift: NftGiftDefinition, language: Language): string {
  if (language === 'ru') return gift.nameRu;
  if (language === 'ka') return gift.nameKa;
  return gift.name;
}

export function getLocalizedGiftDesc(gift: NftGiftDefinition, language: Language): string {
  if (language === 'ru') return gift.descriptionRu;
  if (language === 'ka') return gift.descriptionKa;
  return gift.description;
}

export function getLocalizedRarity(rarity: NftGiftRarity, language: Language): string {
  if (language === 'ru') return NFT_RARITY_META[rarity].labelRu;
  if (language === 'ka') return NFT_RARITY_META[rarity].labelKa;
  return rarity;
}

export function useNftPromoCountdown(): {
  active: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  nowMs: number;
} {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const rem = getNftPromoRemaining(nowMs);
  return { ...rem, nowMs };
}

function formatCountdown(
  rem: { days: number; hours: number; minutes: number; seconds: number },
  daySuffix = 'd'
): string {
  const hh = String(rem.hours).padStart(2, '0');
  const mm = String(rem.minutes).padStart(2, '0');
  const ss = String(rem.seconds).padStart(2, '0');
  return `${rem.days}${daySuffix} ${hh}:${mm}:${ss}`;
}

export function NftPromoBanner({
  t,
  claimedCount,
  onOpenVault,
}: {
  t: Translations;
  claimedCount: number;
  onOpenVault: () => void;
}) {
  const rem = useNftPromoCountdown();
  return (
    <div className="mb-8 rounded-2xl border border-[#7DD3FC]/30 bg-gradient-to-r from-[#151922] via-[#1a1116] to-[#101218] p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <div className="space-y-2 max-w-2xl">
        <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
          <Gift className="w-3.5 h-3.5" />
          <span>{rem.active ? t.nft.freeThisWeek : t.nft.promoEnded}</span>
        </div>
        <h2 className="font-display text-xl md:text-2xl font-semibold text-[#F1F5F9]">
          {t.nft.bannerTitle}
        </h2>
        <p className="text-xs md:text-sm text-[#94A3B8] leading-relaxed">
          {t.nft.bannerSubtitle}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-start sm:items-center gap-4 shrink-0">
        <div className="px-4 py-2.5 rounded-xl bg-[#0E1116]/80 border border-white/[0.1] text-left">
          <div className="text-[10px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-[#7DD3FC]" />
            <span>{rem.active ? t.nft.promoEndsIn : t.nft.promoEnded}</span>
          </div>
          <div className="font-mono text-base md:text-lg font-semibold text-[#F1F5F9] tabular-nums mt-0.5">
            {rem.active ? formatCountdown(rem, t.nft.daySuffix) : `0${t.nft.daySuffix} 00:00:00`}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenVault}
          className="px-5 py-3 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Gift className="w-4 h-4" />
          <span>
            {t.nft.openVault} ({claimedCount}/15)
          </span>
        </button>
      </div>
    </div>
  );
}

export function NftGiftBadges({
  gifts,
  language,
  t,
  compact = false,
  communityDefs = [],
}: {
  gifts: NftGiftRecord[];
  language: Language;
  t: Translations;
  compact?: boolean;
  communityDefs?: readonly NftGiftDefinition[];
}) {
  if (gifts.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {gifts.map((rec) => {
        const def = getNftGiftById(rec.giftId, communityDefs);
        if (!def) return null;
        const meta = NFT_RARITY_META[def.rarity];
        const title = `${getLocalizedGiftName(def, language)} · ${formatNftEdition(def.serialPrefix, rec.editionNumber)} · ${t.nft.fromSender} ${rec.senderName}${rec.message ? ` — "${rec.message}"` : ''}`;
        return (
          <div
            key={rec.id}
            title={title}
            className={`inline-flex items-center gap-1.5 rounded-lg border bg-[#0E1116]/90 ${meta.borderClass} ${
              compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
            }`}
          >
            <NftGiftIcon iconKey={def.iconKey} className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} color={def.accentHex} />
            <span className="font-medium text-[#F1F5F9]">{getLocalizedGiftName(def, language)}</span>
            <span className="font-mono text-[10px] text-[#94A3B8]">
              #{String(rec.editionNumber).padStart(3, '0')}
            </span>
          </div>
        );
      })}
    </div>
  );
}

interface NftGiftVaultProps {
  t: Translations;
  language: Language;
  user: { uid: string; email: string | null } | null;
  nftGifts: NftGiftRecord[];
  communityDefs?: readonly NftGiftDefinition[];
  marketListings?: NftMarketListing[];
  onClaimFree: (gift: NftGiftDefinition) => Promise<void>;
  onPurchasePaid?: (gift: NftGiftDefinition) => void;
  onCreateMarketListing?: (args: {
    giftRecord: NftGiftRecord;
    saleType: NftMarketSaleType;
    price: number;
    durationHours: number;
  }) => Promise<void>;
  onBidMarketListing?: (listing: NftMarketListing, amount: number) => Promise<void>;
  onBuyMarketListing?: (listing: NftMarketListing) => Promise<void>;
  onCancelMarketListing?: (listingId: string) => Promise<void>;
  profile?: PublicProfile | null;
  craftLogs?: NftCraftLog[];
  onClaimCapsuleGift?: (gift: NftGiftDefinition) => Promise<void>;
  onCraftNfts?: (sourceRecords: NftGiftRecord[], resultGift: NftGiftDefinition) => Promise<void>;
  onSaveShowroom?: (args: { shelfNftIds: string[]; lighting: string; podium: string; mood: string }) => Promise<void>;
  onNotify?: (msg: string) => void;
  onOpenGiftModal: (giftId?: string) => void;
  onOpenCreateNft?: () => void;
  onRequireLogin: () => void;
}

const RARITIES: Array<'All' | NftGiftRarity> = ['All', 'Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];
const THEMES: Array<'All' | NftTheme> = ['All', 'Voidcore', 'Chess', 'Software', 'Minecraft', 'Other', 'Community'];

export function NftGiftVault({
  t,
  language,
  user,
  nftGifts,
  communityDefs = [],
  marketListings = [],
  onClaimFree,
  onPurchasePaid,
  onCreateMarketListing,
  onBidMarketListing,
  onBuyMarketListing,
  onCancelMarketListing,
  profile = null,
  craftLogs = [],
  onClaimCapsuleGift,
  onCraftNfts,
  onSaveShowroom,
  onNotify,
  onOpenGiftModal,
  onOpenCreateNft,
  onRequireLogin,
}: NftGiftVaultProps) {
  const pc = PLATFORM_COPY[language];
  const gc = GROWTH_COPY[language];
  const ec = ECOSYSTEM_COPY[language];
  const wc = WOW_COPY[language];
  const [viewTab, setViewTab] = useState<'catalog' | 'collection' | 'market' | 'showroom' | 'forge' | 'arena'>('catalog');
  const [themeFilter, setThemeFilter] = useState<'All' | NftTheme>('All');
  const [rarityFilter, setRarityFilter] = useState<'All' | NftGiftRarity>('All');
  const [priceFilter, setPriceFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [busyGiftId, setBusyGiftId] = useState<string | null>(null);
  const [inspectGift, setInspectGift] = useState<NftGiftDefinition | null>(null);
  const rem = useNftPromoCountdown();
  const promoActive = isNftPromoActive(rem.nowMs);

  const combinedCatalog: NftGiftDefinition[] = [...ALL_NFT_GIFTS, ...communityDefs];

  const myClaimedIds = new Set(
    user
      ? nftGifts
          .filter((g) => g.senderId === user.uid && g.recipientId === user.uid)
          .map((g) => g.giftId)
      : []
  );
  const myCollection = user ? nftGifts.filter((g) => g.recipientId === user.uid) : [];

  const handleClaim = async (gift: NftGiftDefinition) => {
    if (!user) {
      onRequireLogin();
      return;
    }
    setBusyGiftId(gift.id);
    try {
      await onClaimFree(gift);
    } finally {
      setBusyGiftId(null);
    }
  };

  const filteredCatalog = combinedCatalog.filter((g) => {
    if (themeFilter !== 'All' && g.theme !== themeFilter) return false;
    if (rarityFilter !== 'All' && g.rarity !== rarityFilter) return false;
    const p = getNftCheckoutPrice(g, rem.nowMs);
    if (priceFilter === 'free' && p > 0) return false;
    if (priceFilter === 'paid' && p === 0) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="vc-surface rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold text-[#F1F5F9]">{t.nft.catalogTitle}</h2>
            <p className="text-sm text-[#94A3B8] mt-1.5 max-w-2xl">{t.nft.catalogSubtitle}</p>
            <p className="text-[11px] text-[#94A3B8]/80 mt-2">{t.nft.honestNote}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-[#0E1116] border border-white/[0.1]">
              <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                {promoActive ? t.nft.promoEndsIn : t.nft.promoEnded}
              </div>
              <div className="font-mono text-base font-semibold text-[#F1F5F9] tabular-nums">
                {promoActive ? formatCountdown(rem, t.nft.daySuffix) : `0${t.nft.daySuffix} 00:00:00`}
              </div>
            </div>
            {onOpenCreateNft && (
              <button
                type="button"
                onClick={() => (user ? onOpenCreateNft() : onRequireLogin())}
                className="px-4 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.nft.createNft}</span>
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap">
          <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#0E1116] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setViewTab('catalog')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                viewTab === 'catalog' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {`${t.nft.allThemes} (${combinedCatalog.length})`}
            </button>
            <button
              type="button"
              onClick={() => setViewTab('collection')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                viewTab === 'collection' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {t.nft.viewCollection} ({myCollection.length})
            </button>
            <button
              type="button"
              onClick={() => setViewTab('market')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                viewTab === 'market' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {pc.marketTab} ({marketListings.filter((m) => m.status === 'active').length})
            </button>
            <button
              type="button"
              onClick={() => setViewTab('showroom')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                viewTab === 'showroom' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {gc.showroomTab}
            </button>
            <button
              type="button"
              onClick={() => setViewTab('forge')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                viewTab === 'forge' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {ec.forgeTab}
            </button>
            <button
              type="button"
              onClick={() => setViewTab('arena')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                viewTab === 'arena' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {wc.arenaTab}
            </button>
          </div>
        </div>
      </div>

      {viewTab === 'arena' ? (
        <NftArenaPanel
          language={language}
          myCollection={myCollection}
          communityDefs={communityDefs}
          onNotify={onNotify}
        />
      ) : viewTab === 'forge' ? (
        <NftForgePanel
          language={language}
          user={user}
          myCollection={myCollection}
          communityDefs={communityDefs}
          craftLogs={craftLogs}
          onClaimCapsuleGift={onClaimCapsuleGift || onClaimFree}
          onCraftNfts={onCraftNfts || (async () => {})}
          onRequireLogin={onRequireLogin}
          onNotify={onNotify}
        />
      ) : viewTab === 'showroom' ? (
        <NftShowroom3D
          language={language}
          ownedGifts={myCollection}
          communityDefs={communityDefs}
          initialShelfIds={profile?.shelfNftIds || []}
          initialLighting={profile?.showroomLighting}
          initialPodium={profile?.showroomPodium}
          initialMood={profile?.showroomMood}
          editable={Boolean(user)}
          onSave={onSaveShowroom ? async (args) => { await onSaveShowroom(args); } : undefined}
          onNotify={onNotify}
        />
      ) : viewTab === 'market' ? (
        <NftMarketPanel
          language={language}
          user={user}
          listings={marketListings}
          myCollection={myCollection}
          communityDefs={communityDefs}
          onInspect3D={(gift) => setInspectGift(gift)}
          onCreateListing={async (args) => { await onCreateMarketListing?.(args); }}
          onPlaceBid={async (listing, amt) => { await onBidMarketListing?.(listing, amt); }}
          onBuyFixed={async (listing) => { await onBuyMarketListing?.(listing); }}
          onCancelListing={async (id) => { await onCancelMarketListing?.(id); }}
          onRequireLogin={onRequireLogin}
          onNotify={(m) => onNotify?.(m)}
        />
      ) : viewTab === 'catalog' ? (
        <>
          <div className="space-y-2.5 rounded-2xl bg-[#0B0D13]/92 border border-white/[0.08] p-3.5">
            <div className="flex flex-wrap gap-2">
              {THEMES.map((th) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => setThemeFilter(th)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                    themeFilter === th
                      ? 'bg-[#0284C7] text-white border-[#7DD3FC]'
                      : 'bg-[#101218] text-[#94A3B8] border-white/[0.08] hover:text-[#F1F5F9]'
                  }`}
                >
                  {th === 'All' ? t.nft.allThemes : getLocalizedThemeLabel(th, language)}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {RARITIES.map((rar) => (
                <button
                  key={rar}
                  type="button"
                  onClick={() => setRarityFilter(rar)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                    rarityFilter === rar
                      ? 'bg-[#151922] text-[#F1F5F9] border-[#7DD3FC]/50'
                      : 'bg-[#0B0D13] text-[#94A3B8] border-white/[0.08] hover:text-[#F1F5F9]'
                  }`}
                >
                  {rar === 'All' ? t.nft.allRarities : getLocalizedRarity(rar, language)}
                </button>
              ))}
              <span className="h-4 w-px bg-white/[0.1] mx-1 hidden sm:inline-block" />
              {(['all', 'free', 'paid'] as const).map((pf) => {
                const label =
                  pf === 'all'
                    ? language === 'ru' ? 'Все цены' : language === 'ka' ? 'ყველა ფასი' : 'All Prices'
                    : pf === 'free'
                      ? language === 'ru' ? 'Бесплатные (15)' : language === 'ka' ? 'უფასო (15)' : 'Free (15)'
                      : language === 'ru' ? 'Платные' : language === 'ka' ? 'ფასიანი' : 'Paid';
                return (
                  <button
                    key={pf}
                    type="button"
                    onClick={() => setPriceFilter(pf)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                      priceFilter === pf
                        ? pf === 'free'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                          : 'bg-[#7DD3FC]/15 text-[#ff8a94] border-[#7DD3FC]/40'
                        : 'bg-[#0B0D13] text-[#94A3B8] border-white/[0.08] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCatalog.map((gift) => {
              const meta = NFT_RARITY_META[gift.rarity];
              const mintedCount = nftGifts.filter((x) => x.giftId === gift.id).length;
              const isClaimed = myClaimedIds.has(gift.id);
              const effPrice = getNftCheckoutPrice(gift, rem.nowMs);
              const isFreeLaunch = Boolean(gift.isLaunchFree && promoActive);
              const isPaidItem = effPrice > 0;
              const isBusy = busyGiftId === gift.id;

              return (
                <article
                  key={gift.id}
                  className={`rounded-2xl border bg-[#101218] p-5 flex flex-col justify-between gap-4 transition-colors hover:bg-[#141720] ${meta.borderClass}`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <span className={`px-2.5 py-1 rounded-md border text-[11px] font-medium ${meta.badgeClass}`}>
                        {getLocalizedRarity(gift.rarity, language)}
                      </span>
                      <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                        {gift.serialPrefix} · {mintedCount}/{gift.maxSupply}
                      </span>
                    </div>

                    <Nft3DPreview
                      gift={gift}
                      className="h-40"
                      showBadge
                      onInspect3D={() => setInspectGift(gift)}
                      ariaLabel={`${getLocalizedGiftName(gift, language)} — 3D`}
                    />

                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1">
                        {getLocalizedThemeLabel(gift.theme, language).split(' ')[0]}
                        {gift.creatorName ? ` · ${t.nft.byCreator} ${gift.creatorName}` : ''}
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                        {getLocalizedGiftName(gift, language)}
                      </h3>
                      <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                        {getLocalizedGiftDesc(gift, language)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                    <div className="flex items-baseline justify-between gap-2">
                      {effPrice === 0 ? (
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-sm font-semibold text-emerald-400">{t.nft.freeBadge}</span>
                          {isFreeLaunch && (
                            <span className="font-mono text-xs text-[#94A3B8] line-through">
                              {formatCurrency(gift.postPromoPrice)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="font-mono text-base font-semibold text-[#F1F5F9]">
                          {formatCurrency(effPrice)}
                        </span>
                      )}
                      <span className="text-[11px] text-[#94A3B8]">
                        {isFreeLaunch
                          ? `${formatCurrency(gift.postPromoPrice)} ${t.nft.afterPromo}`
                          : isPaidItem
                            ? language === 'ru'
                              ? 'Платный NFT'
                              : language === 'ka'
                                ? 'ფასიანი NFT'
                                : 'Paid Collectible'
                            : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {isPaidItem ? (
                        <button
                          type="button"
                          onClick={() =>
                            user ? onPurchasePaid?.(gift) : onRequireLogin()
                          }
                          className="py-2 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors bg-[#0284C7] hover:bg-[#0369A1] text-white"
                        >
                          <span>
                            {language === 'ru'
                              ? `Купить ${formatCurrency(effPrice)}`
                              : language === 'ka'
                                ? `ყიდვა ${formatCurrency(effPrice)}`
                                : `Buy ${formatCurrency(effPrice)}`}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isClaimed || isBusy || (gift.isLaunchFree && !promoActive)}
                          onClick={() => void handleClaim(gift)}
                          className={`py-2 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-55 disabled:cursor-not-allowed ${
                            isClaimed
                              ? 'bg-emerald-500/10 border border-emerald-400/25 text-emerald-300'
                              : 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                          }`}
                        >
                          {isClaimed ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{t.nft.claimed}</span>
                            </>
                          ) : (
                            <span>{isBusy ? t.nft.sending : t.nft.claimFree}</span>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={!isPaidItem && Boolean(gift.isLaunchFree && !promoActive)}
                        onClick={() => {
                          if (!user) {
                            onRequireLogin();
                            return;
                          }
                          if (isPaidItem) {
                            onPurchasePaid?.(gift);
                          } else {
                            onOpenGiftModal(gift.id);
                          }
                        }}
                        className="py-2 px-3 rounded-lg text-xs font-medium bg-[#151922] border border-white/[0.1] text-[#F1F5F9] hover:border-white/25 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>{t.nft.sendGift}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : myCollection.length === 0 ? (
        <div className="vc-surface rounded-2xl py-14 px-6 text-center space-y-4">
          <p className="text-sm text-[#94A3B8]">
            {user ? t.nft.emptyCollection : t.nft.signInToClaim}
          </p>
          {!user && (
            <button
              type="button"
              onClick={onRequireLogin}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
            >
              {t.nav.signIn}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {myCollection.map((rec) => {
            const def = getNftGiftById(rec.giftId, communityDefs);
            if (!def) return null;
            const meta = NFT_RARITY_META[def.rarity];
            return (
              <div key={rec.id} className={`rounded-xl border bg-[#101218] p-5 space-y-3 ${meta.borderClass}`}>
                <div className="flex items-center gap-3">
                  <div className="w-20 h-20 shrink-0">
                    <Nft3DPreview
                      gift={def}
                      className="h-20"
                      compact
                      showBadge
                      onInspect3D={() => setInspectGift(def)}
                      ariaLabel={`${getLocalizedGiftName(def, language)} — 3D`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#F1F5F9] truncate">
                      {getLocalizedGiftName(def, language)}
                    </div>
                    <div className="font-mono text-[11px] text-[#94A3B8]">
                      {formatNftEdition(def.serialPrefix, rec.editionNumber)} · {getLocalizedRarity(def.rarity, language)}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-[#94A3B8]">
                  {t.nft.fromSender} <span className="text-[#F1F5F9]">{rec.senderName}</span>
                  {rec.createdAt ? ` · ${rec.createdAt.slice(0, 10)}` : ''}
                </div>
                {rec.message && (
                  <p className="text-xs text-[#F1F5F9]/85 italic border-l-2 border-[#7DD3FC]/50 pl-3">
                    {rec.message}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Nft3DViewerModal
        gift={inspectGift}
        language={language}
        onClose={() => setInspectGift(null)}
      />
    </div>
  );
}

interface NftGiftPickerModalProps {
  open: boolean;
  t: Translations;
  language: Language;
  developers: PublicProfile[];
  communityDefs?: readonly NftGiftDefinition[];
  initialGiftId?: string;
  targetRecipient?: { uid: string; name: string; discussionId?: string; replyId?: string } | null;
  onClose: () => void;
  onSendGift: (args: {
    gift: NftGiftDefinition;
    recipientId: string;
    recipientName: string;
    discussionId: string;
    replyId: string;
    message: string;
  }) => Promise<void>;
}

export function NftGiftPickerModal({
  open,
  t,
  language,
  developers,
  communityDefs = [],
  initialGiftId,
  targetRecipient,
  onClose,
  onSendGift,
}: NftGiftPickerModalProps) {
  const pickerList: NftGiftDefinition[] = [...ALL_NFT_GIFTS, ...communityDefs];
  const [selectedGiftId, setSelectedGiftId] = useState<string>(initialGiftId || pickerList[0].id);
  const [selectedDevUid, setSelectedDevUid] = useState<string>(developers[0]?.uid || '');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const rem = useNftPromoCountdown();
  const promoActive = isNftPromoActive(rem.nowMs);

  useEffect(() => {
    if (open) {
      setSelectedGiftId(initialGiftId || pickerList[0].id);
      if (!selectedDevUid && developers[0]?.uid) setSelectedDevUid(developers[0].uid);
      setMessage('');
    }
  }, [open, initialGiftId, developers, selectedDevUid]);

  if (!open) return null;

  const chosenGift = getNftGiftById(selectedGiftId, communityDefs) || pickerList[0];
  const chosenPrice = getNftCheckoutPrice(chosenGift, rem.nowMs);
  const resolvedRecipient = targetRecipient
    ? { uid: targetRecipient.uid, name: targetRecipient.name }
    : developers.find((d) => d.uid === selectedDevUid)
    ? {
        uid: developers.find((d) => d.uid === selectedDevUid)!.uid,
        name: developers.find((d) => d.uid === selectedDevUid)!.displayName,
      }
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedRecipient || chosenPrice > 0) return;
    setSending(true);
    try {
      await onSendGift({
        gift: chosenGift,
        recipientId: resolvedRecipient.uid,
        recipientName: resolvedRecipient.name,
        discussionId: targetRecipient?.discussionId || '',
        replyId: targetRecipient?.replyId || '',
        message: message.trim().slice(0, 160),
      });
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t.nft.modalTitle}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#101218] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">{t.nft.modalTitle}</h2>
            <p className="text-xs text-[#94A3B8] mt-1">{t.nft.modalHint}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!promoActive && (
          <div className="p-3.5 rounded-xl bg-[#7DD3FC]/10 border border-[#7DD3FC]/35 text-xs text-[#F1F5F9]">
            {t.nft.promoExpiredNotice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="text-xs text-[#94A3B8] mb-1.5">{t.nft.chooseRecipient}</div>
            {targetRecipient ? (
              <div className="px-3.5 py-2.5 rounded-lg bg-[#0E1116] border border-white/[0.08] text-sm font-medium text-[#F1F5F9]">
                {targetRecipient.name}
              </div>
            ) : (
              <select
                value={selectedDevUid}
                onChange={(e) => setSelectedDevUid(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              >
                {developers.map((dev) => (
                  <option key={dev.uid} value={dev.uid}>
                    {dev.displayName} (@{dev.username})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 max-h-64 overflow-y-auto pr-1">
            {pickerList.map((g) => {
              const selected = g.id === selectedGiftId;
              const p = getNftCheckoutPrice(g, rem.nowMs);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGiftId(g.id)}
                  className={`p-2.5 rounded-xl border text-center space-y-1.5 cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#1a1419] border-[#7DD3FC]'
                      : 'bg-[#0E1116] border-white/[0.08] hover:border-white/25'
                  }`}
                >
                  <div className="w-full">
                    <Nft3DPreview gift={g} className="h-14" compact />
                  </div>
                  <div className="text-[10px] font-medium text-[#F1F5F9] truncate">
                    {getLocalizedGiftName(g, language)}
                  </div>
                  <div className={`font-mono text-[10px] ${p === 0 ? 'text-emerald-400' : 'text-[#F1F5F9]'}`}>
                    {p === 0 ? t.nft.freeBadge : formatCurrency(p)}
                  </div>
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="nft-gift-note" className="block text-xs text-[#94A3B8] mb-1.5">
              {t.nft.noteLabel}
            </label>
            <input
              id="nft-gift-note"
              maxLength={160}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t.nft.notePlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
            <div className="text-xs text-[#94A3B8]">
              {chosenPrice === 0 ? (
                <>
                  <span className="text-emerald-400 font-mono font-semibold">{t.nft.freeBadge}</span>
                  {chosenGift.isLaunchFree && promoActive && (
                    <>
                      {' '}· {t.nft.promoEndsIn}{' '}
                      <span className="font-mono">{formatCountdown(rem, t.nft.daySuffix)}</span>
                    </>
                  )}
                </>
              ) : (
                <span className="text-[#ff8a94]">
                  {formatCurrency(chosenPrice)} —{' '}
                  {language === 'ru'
                    ? 'платный NFT (покупка в каталоге)'
                    : language === 'ka'
                      ? 'ფასიანი NFT (ყიდვა კატალოგში)'
                      : 'Paid collectible (purchase from vault)'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending || !resolvedRecipient || chosenPrice > 0}
                className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <Gift className="w-3.5 h-3.5" />
                {sending ? t.nft.sending : t.nft.sendGift}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
