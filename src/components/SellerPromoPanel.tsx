import { useState } from 'react';
import { Tag, Package, Trash2 } from 'lucide-react';
import { GROWTH_COPY } from '../data/growthI18n';
import { normalizePromoCode } from '../utils/growthLogic';
import type { Language, PromoCodeRecord, SoftwareBundle, SoftwareProduct } from '../types';

interface SellerPromoPanelProps {
  language: Language;
  sellerUid: string;
  mySoftware: SoftwareProduct[];
  promoCodes: PromoCodeRecord[];
  bundles: SoftwareBundle[];
  onCreatePromo: (args: { code: string; discountPercent: number; maxUses: number; expiresAt: string }) => Promise<void>;
  onDeletePromo: (id: string) => Promise<void>;
  onCreateBundle: (args: { title: string; description: string; softwareIds: string[]; discountPercent: number }) => Promise<void>;
  onDeleteBundle: (id: string) => Promise<void>;
}

export function SellerPromoPanel({
  language,
  sellerUid,
  mySoftware,
  promoCodes,
  bundles,
  onCreatePromo,
  onDeletePromo,
  onCreateBundle,
  onDeleteBundle,
}: SellerPromoPanelProps) {
  const gc = GROWTH_COPY[language];
  const [code, setCode] = useState('');
  const [pct, setPct] = useState(15);
  const [maxUses, setMaxUses] = useState(25);
  const [savingPromo, setSavingPromo] = useState(false);

  const [bTitle, setBTitle] = useState('');
  const [bDesc, setBDesc] = useState('');
  const [bPct, setBPct] = useState(20);
  const [bIds, setBIds] = useState<string[]>([]);
  const [savingBundle, setSavingBundle] = useState(false);

  const myPromos = promoCodes.filter((p) => p.sellerId === sellerUid);
  const myBundles = bundles.filter((b) => b.sellerId === sellerUid);

  const submitPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizePromoCode(code);
    if (normalized.length < 3) return;
    setSavingPromo(true);
    try {
      await onCreatePromo({
        code: normalized,
        discountPercent: Math.min(80, Math.max(1, pct)),
        maxUses: Math.max(0, maxUses),
        expiresAt: new Date(Date.now() + 90 * 86400 * 1000).toISOString(),
      });
      setCode('');
    } finally {
      setSavingPromo(false);
    }
  };

  const submitBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bTitle.trim().length < 2 || bIds.length < 2) return;
    setSavingBundle(true);
    try {
      await onCreateBundle({
        title: bTitle.trim().slice(0, 80),
        description: bDesc.trim().slice(0, 300),
        softwareIds: bIds,
        discountPercent: Math.min(60, Math.max(5, bPct)),
      });
      setBTitle('');
      setBDesc('');
      setBIds([]);
    } finally {
      setSavingBundle(false);
    }
  };

  return (
    <section className="space-y-6">
      <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{gc.promoCreateTitle}</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Promo Codes */}
        <div className="vc-surface rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
            <Tag className="w-4 h-4 text-[#7DD3FC]" />
            <span>{gc.promoTitle}</span>
          </div>
          <form onSubmit={submitPromo} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="VOID20"
              maxLength={24}
              className="px-3 py-2 text-xs font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <input
              type="number"
              min={1}
              max={80}
              value={pct}
              onChange={(e) => setPct(Number(e.target.value) || 1)}
              aria-label="Discount percent"
              className="px-3 py-2 text-xs font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <input
              type="number"
              min={0}
              max={10000}
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value) || 0)}
              aria-label="Max uses"
              className="px-3 py-2 text-xs font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <button
              type="submit"
              disabled={savingPromo || code.trim().length < 3}
              className="sm:col-span-3 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
            >
              + {gc.promoTitle} (-{pct}%)
            </button>
          </form>

          {myPromos.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/[0.06]">
              <div className="text-[11px] text-[#94A3B8]">{gc.promoActiveList}</div>
              {myPromos.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0E1116] border border-white/[0.06] text-xs">
                  <span className="font-mono text-[#F1F5F9]">{p.code}</span>
                  <span className="text-[#94A3B8] font-mono">
                    -{p.discountPercent}% · {p.usedCount}/{p.maxUses || '∞'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onDeletePromo(p.id)}
                    aria-label={`Delete ${p.code}`}
                    className="text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Software Bundles */}
        <div className="vc-surface rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
            <Package className="w-4 h-4 text-[#7DD3FC]" />
            <span>{gc.createBundle}</span>
          </div>
          <form onSubmit={submitBundle} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                placeholder={gc.bundlesTitle}
                maxLength={80}
                className="sm:col-span-2 px-3 py-2 text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
              <input
                type="number"
                min={5}
                max={60}
                value={bPct}
                onChange={(e) => setBPct(Number(e.target.value) || 5)}
                aria-label="Bundle discount percent"
                className="px-3 py-2 text-xs font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>
            <input
              value={bDesc}
              onChange={(e) => setBDesc(e.target.value)}
              placeholder={gc.collectionDescPlaceholder}
              maxLength={300}
              className="w-full px-3 py-2 text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <div className="flex flex-wrap gap-1.5">
              {mySoftware.map((s) => {
                const picked = bIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setBIds((prev) => (prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]))
                    }
                    className={`px-2.5 py-1 rounded-md text-[11px] border cursor-pointer ${
                      picked ? 'bg-[#7DD3FC]/20 border-[#7DD3FC] text-[#F1F5F9]' : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8]'
                    }`}
                  >
                    {picked ? '✓ ' : '+ '}{s.title}
                  </button>
                );
              })}
            </div>
            <button
              type="submit"
              disabled={savingBundle || bTitle.trim().length < 2 || bIds.length < 2}
              className="w-full py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
            >
              + {gc.createBundle} ({bIds.length}/2+)
            </button>
          </form>

          {myBundles.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/[0.06]">
              {myBundles.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0E1116] border border-white/[0.06] text-xs">
                  <span className="text-[#F1F5F9] truncate">{b.title}</span>
                  <span className="text-[#7DD3FC] font-mono shrink-0">-{b.discountPercent}%</span>
                  <button
                    type="button"
                    onClick={() => void onDeleteBundle(b.id)}
                    aria-label={`Delete ${b.title}`}
                    className="text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
