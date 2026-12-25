import { useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import {
  NFT_COLOR_SWATCHES,
  NFT_ICON_OPTIONS,
  NFT_RARITY_META,
  getLocalizedThemeLabel,
  type NftGiftIconKey,
  type NftGiftRarity,
  type NftTheme,
} from '../data/nftGifts';
import { NftGiftIcon, getLocalizedRarity } from './NftGiftsPanel';
import { formatCurrency } from '../utils/voidcoreLogic';
import type { Language } from '../types';
import type { Translations } from '../i18n';
import { Nft3DPreview } from './Nft3DPreview';
import { Nft3DViewerModal } from './Nft3DViewerModal';

interface CustomNftModalProps {
  open: boolean;
  t: Translations;
  language: Language;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    description: string;
    theme: NftTheme;
    rarity: NftGiftRarity;
    iconKey: NftGiftIconKey;
    accentHex: string;
    maxSupply: number;
    price: number;
  }) => Promise<void>;
}

const CREATE_THEMES: readonly NftTheme[] = ['Chess', 'Software', 'Minecraft', 'Other', 'Community'];
const RARITIES: readonly NftGiftRarity[] = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];

export function CustomNftModal({ open, t, language, onClose, onSubmit }: CustomNftModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [theme, setTheme] = useState<NftTheme>('Chess');
  const [rarity, setRarity] = useState<NftGiftRarity>('Rare');
  const [iconKey, setIconKey] = useState<NftGiftIconKey>('Crown');
  const [accentHex, setAccentHex] = useState<string>('#38BDF8');
  const [maxSupply, setMaxSupply] = useState<number>(100);
  const [price, setPrice] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [inspectOpen, setInspectOpen] = useState(false);

  if (!open) return null;

  const meta = NFT_RARITY_META[rarity];
  const previewGift = {
    id: `custom-preview`,
    serialPrefix: 'NEW',
    name: name.trim() || 'My Custom NFT',
    nameRu: name.trim() || 'Мой NFT',
    nameKa: name.trim() || 'ჩემი NFT',
    description: description.trim() || 'Collectible item pending administrator review.',
    descriptionRu: description.trim() || 'Коллекционный предмет на проверке.',
    descriptionKa: description.trim() || 'კოლექციური ნივთი შემოწმების პროცესში.',
    theme,
    rarity,
    iconKey,
    accentHex,
    glowHex: `${accentHex}33`,
    postPromoPrice: price,
    maxSupply: Math.min(1000, Math.max(1, maxSupply || 1)),
    isCommunity: true,
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || description.trim().length < 6) return;
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim().slice(0, 64),
        description: description.trim().slice(0, 400),
        theme,
        rarity,
        iconKey,
        accentHex,
        maxSupply: Math.min(1000, Math.max(1, Math.floor(maxSupply || 1))),
        price: Math.min(500, Math.max(0, Number(price) || 0)),
      });
      setName('');
      setDescription('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t.nft.createNftTitle}
    >
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#101218] p-6 space-y-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">{t.nft.createNftTitle}</h2>
            <p className="text-xs text-[#94A3B8] mt-1">{t.nft.createNftHint}</p>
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

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Live card preview */}
          <div className="md:col-span-5">
            <div className={`rounded-2xl border bg-[#0B0D13] p-5 space-y-4 ${meta.borderClass}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${meta.badgeClass}`}>
                  {getLocalizedRarity(rarity, language)}
                </span>
                <span className="font-mono text-[11px] text-[#94A3B8]">
                  0/{Math.min(1000, Math.max(1, maxSupply || 1))}
                </span>
              </div>
              <Nft3DPreview
                gift={previewGift}
                className="h-44"
                showBadge
                onInspect3D={() => setInspectOpen(true)}
                ariaLabel={`${previewGift.name} — 3D`}
              />
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
                  {getLocalizedThemeLabel(theme, language)}
                </div>
                <div className="font-display text-lg font-semibold text-[#F1F5F9] mt-0.5 break-words">
                  {name.trim() || 'My Custom NFT'}
                </div>
                <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed break-words">
                  {description.trim() || 'Collectible item pending administrator review.'}
                </p>
              </div>
              <div className="pt-2 border-t border-white/[0.08] font-mono text-sm text-[#F1F5F9]">
                {price > 0 ? formatCurrency(price) : t.nft.freeBadge}
              </div>
            </div>
          </div>

          {/* Form fields */}
          <div className="md:col-span-7 space-y-4">
            <div>
              <label htmlFor="cnft-name" className="block text-xs text-[#94A3B8] mb-1">
                {t.nft.nftName}
              </label>
              <input
                id="cnft-name"
                required
                minLength={2}
                maxLength={64}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>

            <div>
              <label htmlFor="cnft-desc" className="block text-xs text-[#94A3B8] mb-1">
                {t.nft.nftDesc}
              </label>
              <textarea
                id="cnft-desc"
                required
                minLength={6}
                maxLength={400}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cnft-theme" className="block text-xs text-[#94A3B8] mb-1">
                  {t.nft.nftTheme}
                </label>
                <select
                  id="cnft-theme"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as NftTheme)}
                  className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                >
                  {CREATE_THEMES.map((th) => (
                    <option key={th} value={th}>
                      {getLocalizedThemeLabel(th, language)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cnft-rar" className="block text-xs text-[#94A3B8] mb-1">
                  {t.nft.nftRarity}
                </label>
                <select
                  id="cnft-rar"
                  value={rarity}
                  onChange={(e) => setRarity(e.target.value as NftGiftRarity)}
                  className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                >
                  {RARITIES.map((r) => (
                    <option key={r} value={r}>
                      {getLocalizedRarity(r, language)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cnft-supply" className="block text-xs text-[#94A3B8] mb-1">
                  {t.nft.nftSupply}
                </label>
                <input
                  id="cnft-supply"
                  type="number"
                  min={1}
                  max={1000}
                  value={maxSupply}
                  onChange={(e) => setMaxSupply(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                />
              </div>
              <div>
                <label htmlFor="cnft-price" className="block text-xs text-[#94A3B8] mb-1">
                  {t.nft.nftPrice}
                </label>
                <input
                  id="cnft-price"
                  type="number"
                  min={0}
                  max={500}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                />
              </div>
            </div>

            <div>
              <div className="text-xs text-[#94A3B8] mb-1.5">{t.nft.nftColor}</div>
              <div className="flex flex-wrap gap-2">
                {NFT_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    onClick={() => setAccentHex(sw.hex)}
                    title={sw.label}
                    className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                      accentHex === sw.hex ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-[#94A3B8] mb-1.5">{t.nft.nftIcon}</div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {NFT_ICON_OPTIONS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setIconKey(k)}
                    aria-label={k}
                    className={`p-2 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                      iconKey === k
                        ? 'bg-[#1a1419] border-[#7DD3FC]'
                        : 'bg-[#0E1116] border-white/[0.08] hover:border-white/25'
                    }`}
                  >
                    <NftGiftIcon iconKey={k} className="w-4 h-4" color={iconKey === k ? accentHex : '#94A3B8'} />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-55"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {submitting ? t.nft.sending : t.nft.submitForReview}
              </button>
            </div>
          </div>
        </form>
      </div>

      <Nft3DViewerModal
        gift={inspectOpen ? previewGift : null}
        language={language}
        onClose={() => setInspectOpen(false)}
      />
    </div>
  );
}
