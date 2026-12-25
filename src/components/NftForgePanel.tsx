import { useEffect, useMemo, useState } from 'react';
import { Flame, Gift, Clock, Check, History, Sparkles } from 'lucide-react';
import {
  ALL_NFT_GIFTS,
  NFT_RARITY_META,
  getNftGiftById,
  type NftGiftDefinition,
} from '../data/nftGifts';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import {
  canCraftThreeNfts,
  formatCooldownHms,
  getCapsuleCooldownMs,
  pickCraftResult,
  rollDailyCapsuleGift,
} from '../utils/ecosystemLogic';
import type { Language, NftCraftLog, NftGiftRecord } from '../types';
import { Nft3DPreview } from './Nft3DPreview';

interface NftForgePanelProps {
  language: Language;
  user: { uid: string; email: string | null } | null;
  myCollection: NftGiftRecord[];
  communityDefs?: readonly NftGiftDefinition[];
  craftLogs: NftCraftLog[];
  onClaimCapsuleGift: (gift: NftGiftDefinition) => Promise<void>;
  onCraftNfts: (sourceRecords: NftGiftRecord[], resultGift: NftGiftDefinition) => Promise<void>;
  onRequireLogin: () => void;
  onNotify?: (msg: string) => void;
}

function getGiftLabel(def: NftGiftDefinition, language: Language): string {
  if (language === 'ru') return def.nameRu;
  if (language === 'ka') return def.nameKa;
  return def.name;
}

export function NftForgePanel({
  language,
  user,
  myCollection,
  communityDefs = [],
  craftLogs,
  onClaimCapsuleGift,
  onCraftNfts,
  onRequireLogin,
  onNotify,
}: NftForgePanelProps) {
  const ec = ECOSYSTEM_COPY[language];
  const combinedCatalog = useMemo(() => [...ALL_NFT_GIFTS, ...communityDefs], [communityDefs]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyCapsule, setBusyCapsule] = useState(false);
  const [busyCraft, setBusyCraft] = useState(false);
  const [lastCapsuleGift, setLastCapsuleGift] = useState<NftGiftDefinition | null>(null);
  const [lastCraftGift, setLastCraftGift] = useState<NftGiftDefinition | null>(null);

  const capsuleStorageKey = `voidcore_capsule_last_${user?.uid || 'guest'}`;
  const [lastClaimIso, setLastClaimIso] = useState<string | null>(() => {
    try {
      return localStorage.getItem(capsuleStorageKey);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      setLastClaimIso(localStorage.getItem(capsuleStorageKey));
    } catch {
      setLastClaimIso(null);
    }
  }, [capsuleStorageKey]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const cooldownMs = getCapsuleCooldownMs(lastClaimIso, nowMs, 24);
  const canOpenCapsule = cooldownMs <= 0;

  const craftCheck = useMemo(
    () => canCraftThreeNfts(selectedIds, myCollection, combinedCatalog),
    [selectedIds, myCollection, combinedCatalog]
  );

  const userLogs = useMemo(
    () => (user ? craftLogs.filter((l) => l.userId === user.uid) : craftLogs).slice(0, 12),
    [craftLogs, user]
  );

  const toggleSelect = (txId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(txId)) return prev.filter((id) => id !== txId);
      if (prev.length >= 3) return [...prev.slice(1), txId];
      return [...prev, txId];
    });
  };

  const handleOpenCapsule = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!canOpenCapsule || busyCapsule) return;
    setBusyCapsule(true);
    try {
      const seed = Date.now() + myCollection.length * 37 + user.uid.length * 19;
      const rolled = rollDailyCapsuleGift(seed, combinedCatalog);
      await onClaimCapsuleGift(rolled);
      const iso = new Date().toISOString();
      try {
        localStorage.setItem(capsuleStorageKey, iso);
      } catch {
        // ignore storage errors
      }
      setLastClaimIso(iso);
      setLastCapsuleGift(rolled);
      onNotify?.(`${ec.capsuleWon}: ${getGiftLabel(rolled, language)} (${rolled.rarity})`);
    } finally {
      setBusyCapsule(false);
    }
  };

  const handleCraft = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!craftCheck.valid || !craftCheck.targetRarity || busyCraft) return;
    const picked = selectedIds
      .map((id) => myCollection.find((r) => r.id === id))
      .filter((r): r is NftGiftRecord => Boolean(r));
    if (picked.length !== 3) return;
    setBusyCraft(true);
    try {
      const seed = Date.now() + picked.reduce((acc, r) => acc + r.editionNumber, 0);
      const result = pickCraftResult(craftCheck.targetRarity, seed, combinedCatalog);
      await onCraftNfts(picked, result);
      setSelectedIds([]);
      setLastCraftGift(result);
      onNotify?.(`${ec.forgeSuccess}: ${getGiftLabel(result, language)} (${result.rarity})`);
    } finally {
      setBusyCraft(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Daily Capsule Card */}
      <section className="rounded-2xl border border-[#7DD3FC]/30 bg-gradient-to-r from-[#151922] via-[#1c1017] to-[#101218] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
            <Gift className="w-3.5 h-3.5" />
            <span>24H DROP</span>
          </div>
          <h3 className="font-display text-xl md:text-2xl font-semibold text-[#F1F5F9]">
            {ec.capsuleTitle}
          </h3>
          <p className="text-sm text-[#94A3B8] leading-relaxed">{ec.capsuleSubtitle}</p>
          {lastCapsuleGift && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0E1116]/80 border border-emerald-400/30 text-xs text-emerald-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {ec.capsuleWon}: <strong>{getGiftLabel(lastCapsuleGift, language)}</strong> · {lastCapsuleGift.rarity}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
          {!canOpenCapsule && (
            <div className="px-4 py-2.5 rounded-xl bg-[#0E1116]/80 border border-white/[0.1]">
              <div className="text-[10px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[#7DD3FC]" />
                <span>{ec.capsuleNextIn}</span>
              </div>
              <div className="font-mono text-base font-semibold text-[#F1F5F9] tabular-nums">
                {formatCooldownHms(cooldownMs)}
              </div>
            </div>
          )}
          <button
            type="button"
            disabled={(!canOpenCapsule && Boolean(user)) || busyCapsule}
            onClick={handleOpenCapsule}
            className="px-5 py-3 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Gift className="w-4 h-4" />
            <span>{ec.capsuleOpen}</span>
          </button>
        </div>
      </section>

      {/* 3 -> 1 Upgrade Forge */}
      <section className="vc-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#F1F5F9] inline-flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#7DD3FC]" />
              <span>{ec.forgeTitle}</span>
            </h3>
            <p className="text-sm text-[#94A3B8] mt-1">{ec.forgeSubtitle}</p>
            <p className="text-xs text-[#94A3B8]/80 mt-1">{ec.forgeSelectHint}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="font-mono text-xs text-[#94A3B8] px-3 py-2 rounded-lg bg-[#0E1116] border border-white/[0.08] tabular-nums">
              {selectedIds.length}/3
              {craftCheck.targetRarity ? ` → ${craftCheck.targetRarity}` : ''}
            </div>
            <button
              type="button"
              disabled={!craftCheck.valid || busyCraft}
              onClick={handleCraft}
              className="px-4 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{ec.forgeBtn}</span>
            </button>
          </div>
        </div>

        {selectedIds.length === 3 && !craftCheck.valid && (
          <div className="px-4 py-2.5 rounded-lg border border-amber-400/30 bg-amber-500/10 text-xs text-amber-200">
            {craftCheck.reason === 'max_rarity' ? ec.forgeMaxRarity : ec.forgeMismatch}
          </div>
        )}

        {lastCraftGift && (
          <div className="px-4 py-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 flex items-center gap-3 text-xs text-emerald-100">
            <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>
              {ec.forgeSuccess}: <strong>{getGiftLabel(lastCraftGift, language)}</strong> ({lastCraftGift.rarity})
            </span>
          </div>
        )}

        {myCollection.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#94A3B8] rounded-xl bg-[#0E1116]/50 border border-dashed border-white/[0.1]">
            {ec.capsuleSubtitle}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {myCollection.map((rec) => {
              const def = getNftGiftById(rec.giftId, communityDefs);
              if (!def) return null;
              const isSelected = selectedIds.includes(rec.id);
              const meta = NFT_RARITY_META[def.rarity];
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => toggleSelect(rec.id)}
                  className={`rounded-xl p-3.5 text-left border transition-all cursor-pointer flex flex-col gap-2.5 ${
                    isSelected
                      ? 'bg-[#1a1016] border-[#7DD3FC] ring-1 ring-[#7DD3FC]/40'
                      : `bg-[#0a0c12] ${meta.borderClass} hover:border-white/25`
                  }`}
                >
                  <div className="relative h-28 rounded-lg overflow-hidden bg-[#0E1116]">
                    <Nft3DPreview gift={def} className="w-full h-full" />
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F1F5F9] truncate">
                      {getGiftLabel(def, language)}
                    </span>
                    <span className="font-mono text-[10px] text-[#94A3B8] shrink-0">
                      #{String(rec.editionNumber).padStart(3, '0')}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono" style={{ color: def.accentHex }}>
                    {def.rarity}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Craft History */}
      <section className="vc-surface rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#F1F5F9] inline-flex items-center gap-2">
          <History className="w-4 h-4 text-[#94A3B8]" />
          <span>{ec.forgeHistory}</span>
        </h3>
        {userLogs.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">{ec.forgeEmptyHistory}</p>
        ) : (
          <div className="space-y-2">
            {userLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#0E1116]/70 border border-white/[0.06] text-xs"
              >
                <div className="text-[#E6E9F0]">
                  <span className="font-mono text-[#94A3B8]">3× {log.sourceRarity}</span>
                  <span className="mx-2 text-[#7DD3FC]">→</span>
                  <strong className="text-[#F1F5F9]">{log.resultGiftName}</strong>
                  <span className="ml-2 font-mono text-amber-300">({log.resultRarity})</span>
                </div>
                <span className="font-mono text-[11px] text-[#94A3B8]">
                  {log.createdAt.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
