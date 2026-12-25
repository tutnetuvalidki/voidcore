import { useState } from 'react';
import { FolderPlus, Package, ShoppingBag, Trash2, BookmarkCheck } from 'lucide-react';
import { GROWTH_COPY } from '../data/growthI18n';
import { calculateBundlePrice } from '../utils/growthLogic';
import { formatCurrency } from '../utils/voidcoreLogic';
import type { Language, SoftwareBundle, SoftwareCollection, SoftwareProduct, PageRoute } from '../types';

interface MarketplaceCollectionsPanelProps {
  language: Language;
  user: { uid: string; email: string | null } | null;
  displayName: string;
  software: SoftwareProduct[];
  collections: SoftwareCollection[];
  bundles: SoftwareBundle[];
  onCreateCollection: (args: { title: string; description: string; softwareIds: string[]; isPublic: boolean }) => Promise<void>;
  onDeleteCollection: (id: string) => Promise<void>;
  onToggleSoftwareInCollection: (collectionId: string, softwareId: string) => Promise<void>;
  onAddBundleToCart: (bundle: SoftwareBundle) => void;
  onNavigate: (route: PageRoute, param?: string) => void;
}

export function MarketplaceCollectionsPanel({
  language,
  user,
  software,
  collections,
  bundles,
  onCreateCollection,
  onDeleteCollection,
  onToggleSoftwareInCollection,
  onAddBundleToCart,
  onNavigate,
}: MarketplaceCollectionsPanelProps) {
  const gc = GROWTH_COPY[language];
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('login');
      return;
    }
    if (title.trim().length < 2) return;
    setCreating(true);
    try {
      await onCreateCollection({
        title: title.trim().slice(0, 80),
        description: description.trim().slice(0, 300),
        softwareIds: selectedIds.slice(0, 30),
        isPublic: true,
      });
      setTitle('');
      setDescription('');
      setSelectedIds([]);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Discounted Bundles */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Package className="w-5 h-5 text-[#7DD3FC]" />
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">{gc.bundlesTitle}</h2>
        </div>

        {bundles.length === 0 ? (
          <div className="vc-surface rounded-xl py-10 px-6 text-center text-sm text-[#94A3B8]">
            {gc.bundleEmpty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {bundles.map((bundle) => {
              const pricing = calculateBundlePrice(bundle.softwareIds, software, bundle.discountPercent);
              const items = bundle.softwareIds
                .map((id) => software.find((s) => s.id === id))
                .filter((s): s is SoftwareProduct => Boolean(s));
              return (
                <article key={bundle.id} className="vc-card rounded-2xl p-5 flex flex-col gap-4 border border-white/[0.08]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono text-[#7DD3FC] uppercase">
                        -{bundle.discountPercent}% · {gc.bundleSave} {formatCurrency(pricing.savings)}
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#F1F5F9] mt-1">{bundle.title}</h3>
                    </div>
                  </div>
                  {bundle.description && (
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{bundle.description}</p>
                  )}
                  <div className="space-y-1.5 flex-1">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onNavigate('software-detail', item.id)}
                        className="w-full flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#0E1116] border border-white/[0.06] hover:border-white/20 text-left cursor-pointer"
                      >
                        <span className="text-[#F1F5F9] truncate">{item.title}</span>
                        <span className="font-mono text-[#94A3B8] shrink-0 ml-2">{formatCurrency(item.price)}</span>
                      </button>
                    ))}
                  </div>
                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-mono text-[#94A3B8] line-through">
                        {formatCurrency(pricing.regularTotal)}
                      </div>
                      <div className="font-mono text-base font-semibold text-[#F1F5F9]">
                        {formatCurrency(pricing.bundleTotal)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddBundleToCart(bundle)}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{gc.bundleAddCart}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Collections & Wishlists */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">{gc.collectionsTitle}</h2>
          <p className="text-xs text-[#94A3B8] mt-1">{gc.collectionsSubtitle}</p>
        </div>

        <form onSubmit={handleCreate} className="vc-surface rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={gc.collectionNamePlaceholder}
              maxLength={80}
              required
              className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={gc.collectionDescPlaceholder}
              maxLength={300}
              className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]"
            />
          </div>

          {software.length > 0 && (
            <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto pr-1">
              {software.slice(0, 18).map((s) => {
                const picked = selectedIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSelect(s.id)}
                    className={`px-3 py-1 rounded-lg text-xs border cursor-pointer transition-colors ${
                      picked
                        ? 'bg-[#7DD3FC]/20 border-[#7DD3FC] text-[#F1F5F9]'
                        : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {picked ? '✓ ' : '+ '}
                    {s.title}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating || title.trim().length < 2}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>{gc.createCollection}</span>
            </button>
          </div>
        </form>

        {collections.length === 0 ? (
          <div className="vc-surface rounded-xl py-12 px-6 text-center text-sm text-[#94A3B8]">
            {gc.collectionEmpty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {collections.map((col) => {
              const isOwner = user?.uid === col.userId;
              const items = col.softwareIds
                .map((id) => software.find((s) => s.id === id))
                .filter((s): s is SoftwareProduct => Boolean(s));
              return (
                <article key={col.id} className="vc-surface rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#94A3B8]">
                        <BookmarkCheck className="w-3.5 h-3.5 text-[#7DD3FC]" />
                        <span>{col.authorName} · {items.length}</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#F1F5F9] mt-1 truncate">
                        {col.title}
                      </h3>
                    </div>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => void onDeleteCollection(col.id)}
                        aria-label={`Delete ${col.title}`}
                        className="p-1.5 text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {col.description && (
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{col.description}</p>
                  )}
                  <div className="space-y-1.5">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 text-xs px-3 py-1.5 rounded-lg bg-[#0E1116] border border-white/[0.06]">
                        <button
                          type="button"
                          onClick={() => onNavigate('software-detail', item.id)}
                          className="text-[#F1F5F9] hover:text-[#7DD3FC] truncate cursor-pointer text-left"
                        >
                          {item.title}
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => void onToggleSoftwareInCollection(col.id, item.id)}
                            className="text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer shrink-0"
                            aria-label={`Remove ${item.title}`}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
