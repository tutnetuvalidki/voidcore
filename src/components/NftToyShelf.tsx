import { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, X, Sparkles } from 'lucide-react';
import {
  NFT_RARITY_META,
  getNftGiftById,
  getLocalizedThemeLabel,
  type NftGiftDefinition,
} from '../data/nftGifts';
import { NftGiftIcon, getLocalizedGiftName, getLocalizedRarity } from './NftGiftsPanel';
import { formatNftEdition } from '../utils/voidcoreLogic';
import type { Language, NftGiftRecord } from '../types';
import type { Translations } from '../i18n';
import { Nft3DPreview } from './Nft3DPreview';
import { Nft3DViewerModal } from './Nft3DViewerModal';

interface NftToyShelfProps {
  t: Translations;
  language: Language;
  shelfNftIds: string[];
  ownedGifts: NftGiftRecord[];
  communityDefs?: readonly NftGiftDefinition[];
  editable?: boolean;
  onSaveShelf?: (nextIds: string[]) => Promise<void>;
  onOpenCatalog?: () => void;
}

const MAX_SHELF_SLOTS = 12;

export function NftToyShelf({
  t,
  language,
  shelfNftIds,
  ownedGifts,
  communityDefs = [],
  editable = false,
  onSaveShelf,
  onOpenCatalog,
}: NftToyShelfProps) {
  const [draftIds, setDraftIds] = useState<string[]>(shelfNftIds.slice(0, MAX_SHELF_SLOTS));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [inspectGift, setInspectGift] = useState<NftGiftDefinition | null>(null);

  const activeIds = editable && dirty ? draftIds : shelfNftIds.slice(0, MAX_SHELF_SLOTS);

  // Deduplicate owned NFT gift IDs so each unique toy can be placed on the shelf
  const uniqueOwnedMap = new Map<string, NftGiftRecord>();
  for (const g of ownedGifts) {
    if (!uniqueOwnedMap.has(g.giftId)) uniqueOwnedMap.set(g.giftId, g);
  }
  const uniqueOwned = Array.from(uniqueOwnedMap.values());

  const placeOnShelf = (giftId: string) => {
    const base = dirty ? draftIds : shelfNftIds.slice(0, MAX_SHELF_SLOTS);
    if (base.includes(giftId) || base.length >= MAX_SHELF_SLOTS) return;
    setDraftIds([...base, giftId]);
    setDirty(true);
  };

  const removeFromShelf = (giftId: string) => {
    const base = dirty ? draftIds : shelfNftIds.slice(0, MAX_SHELF_SLOTS);
    setDraftIds(base.filter((id) => id !== giftId));
    setDirty(true);
  };

  const moveSlot = (index: number, delta: -1 | 1) => {
    const base = [...(dirty ? draftIds : shelfNftIds.slice(0, MAX_SHELF_SLOTS))];
    const target = index + delta;
    if (target < 0 || target >= base.length) return;
    [base[index], base[target]] = [base[target], base[index]];
    setDraftIds(base);
    setDirty(true);
  };

  const handleSave = async () => {
    if (!onSaveShelf) return;
    setSaving(true);
    try {
      await onSaveShelf(draftIds.slice(0, MAX_SHELF_SLOTS));
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  if (!editable && activeIds.length === 0) {
    return null;
  }

  return (
    <section className="vc-surface rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {activeIds.length}/{MAX_SHELF_SLOTS}
            </span>
          </div>
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9] mt-1">
            {t.nft.toyShelfTitle}
          </h2>
          {editable && (
            <p className="text-xs text-[#94A3B8] mt-1 max-w-xl">{t.nft.toyShelfSubtitle}</p>
          )}
        </div>
        {editable && (
          <div className="flex items-center gap-2 shrink-0">
            {dirty && onSaveShelf && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-60"
              >
                {saving ? t.nft.sending : t.nft.saveShelf}
              </button>
            )}
            {onOpenCatalog && (
              <button
                type="button"
                onClick={onOpenCatalog}
                className="px-4 py-2 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.1] hover:border-white/25 rounded-lg cursor-pointer"
              >
                {t.nft.openVault}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Podium shelf */}
      {activeIds.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#0E1116]/70 py-10 px-6 text-center text-sm text-[#94A3B8]">
          {t.nft.toyShelfEmpty}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {activeIds.map((giftId, idx) => {
            const def = getNftGiftById(giftId, communityDefs);
            if (!def) return null;
            const meta = NFT_RARITY_META[def.rarity];
            const ownedRec = uniqueOwnedMap.get(giftId);
            return (
              <div
                key={giftId}
                className={`rounded-xl border bg-[#0E1116] p-3 flex flex-col items-center text-center gap-2 relative overflow-hidden ${meta.borderClass}`}
                style={{
                  backgroundImage: `radial-gradient(ellipse 75% 75% at 50% 35%, ${def.accentHex}26 0%, #0E1116 82%)`,
                }}
              >
                <Nft3DPreview
                  gift={def}
                  className="h-24"
                  compact
                  showBadge
                  onInspect3D={() => setInspectGift(def)}
                  ariaLabel={`${getLocalizedGiftName(def, language)} — 3D`}
                />
                <div className="min-w-0 w-full">
                  <div className="text-xs font-semibold text-[#F1F5F9] truncate">
                    {getLocalizedGiftName(def, language)}
                  </div>
                  <div className="text-[10px] text-[#94A3B8] truncate mt-0.5">
                    {getLocalizedThemeLabel(def.theme, language).split(' ')[0]} ·{' '}
                    {ownedRec
                      ? formatNftEdition(def.serialPrefix, ownedRec.editionNumber)
                      : getLocalizedRarity(def.rarity, language)}
                  </div>
                </div>
                {/* Podium base line */}
                <div
                  className="w-full h-1 rounded-full opacity-70"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${def.accentHex}, transparent)`,
                  }}
                />
                {editable && (
                  <div className="flex items-center justify-center gap-1 pt-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSlot(idx, -1)}
                      aria-label="Move left"
                      className="p-1 rounded bg-[#151922] text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeIds.length - 1}
                      onClick={() => moveSlot(idx, 1)}
                      aria-label="Move right"
                      className="p-1 rounded bg-[#151922] text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromShelf(giftId)}
                      aria-label="Remove from shelf"
                      className="p-1 rounded bg-[#151922] text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Owned inventory picker for placing toys */}
      {editable && uniqueOwned.length > 0 && (
        <div className="pt-4 border-t border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>
              {t.nft.availableToPlace} ({uniqueOwned.length})
            </span>
            {activeIds.length >= MAX_SHELF_SLOTS && (
              <span className="text-amber-300">{t.nft.shelfFull}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {uniqueOwned.map((rec) => {
              const def = getNftGiftById(rec.giftId, communityDefs);
              if (!def) return null;
              const placed = activeIds.includes(rec.giftId);
              return (
                <button
                  key={rec.giftId}
                  type="button"
                  disabled={placed || activeIds.length >= MAX_SHELF_SLOTS}
                  onClick={() => placeOnShelf(rec.giftId)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    placed
                      ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300'
                      : 'bg-[#101218] border-white/[0.1] text-[#F1F5F9] hover:border-[#7DD3FC]/50'
                  }`}
                >
                  <NftGiftIcon iconKey={def.iconKey} className="w-3.5 h-3.5" color={def.accentHex} />
                  <span>{getLocalizedGiftName(def, language)}</span>
                  {placed ? (
                    <span className="text-[10px]">· {t.nft.onShelf}</span>
                  ) : (
                    <Plus className="w-3 h-3 text-[#94A3B8]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <Nft3DViewerModal
        gift={inspectGift}
        language={language}
        onClose={() => setInspectGift(null)}
      />
    </section>
  );
}
