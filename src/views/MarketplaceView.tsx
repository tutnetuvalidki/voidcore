import { useMemo, useState } from 'react';
import { Search, Heart, ShieldAlert } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { TiltCard } from '../components/TiltCard';
import { MarketplaceCollectionsPanel } from '../components/MarketplaceCollectionsPanel';
import { GROWTH_COPY } from '../data/growthI18n';
import { SOFTWARE_CATEGORIES } from '../data/seedData';
import { filterAndSortSoftware, formatCurrency, getDistributionMode } from '../utils/voidcoreLogic';
import type { Language, SoftwareBundle, SoftwareCollection, SoftwareProduct, PageRoute } from '../types';
import type { Translations } from '../i18n';

interface MarketplaceViewProps {
  t: Translations;
  language?: Language;
  software: SoftwareProduct[];
  initialCategory?: string;
  isSignedIn: boolean;
  user?: { uid: string; email: string | null } | null;
  displayName?: string;
  currentUid?: string;
  canModerateSales?: boolean;
  favoriteIds: Set<string>;
  cartSoftwareIds: Set<string>;
  collections?: SoftwareCollection[];
  bundles?: SoftwareBundle[];
  onCreateCollection?: (args: { title: string; description: string; softwareIds: string[]; isPublic: boolean }) => Promise<void>;
  onDeleteCollection?: (id: string) => Promise<void>;
  onToggleSoftwareInCollection?: (collectionId: string, softwareId: string) => Promise<void>;
  onAddBundleToCart?: (bundle: SoftwareBundle) => void;
  onToggleFavorite: (softwareId: string) => void;
  onAddToCart: (item: SoftwareProduct) => void;
  onModerateSoftware?: (item: SoftwareProduct) => void;
  onNavigate: (route: PageRoute, param?: string) => void;
}

export function MarketplaceView({
  t,
  language = 'en',
  software,
  initialCategory = 'All',
  isSignedIn,
  user = null,
  displayName = 'Member',
  currentUid,
  canModerateSales = false,
  favoriteIds,
  cartSoftwareIds,
  collections = [],
  bundles = [],
  onCreateCollection,
  onDeleteCollection,
  onToggleSoftwareInCollection,
  onAddBundleToCart,
  onToggleFavorite,
  onAddToCart,
  onModerateSoftware,
  onNavigate,
}: MarketplaceViewProps) {
  const gc = GROWTH_COPY[language];
  const [viewTab, setViewTab] = useState<'catalog' | 'collections'>('catalog');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [pricing, setPricing] = useState<'all' | 'for-sale' | 'open-source' | 'freeware' | 'free'>('all');
  const [sort, setSort] = useState<'popular' | 'newest' | 'rating' | 'price-asc' | 'price-desc'>('popular');

  const results = useMemo(
    () => filterAndSortSoftware(software, { query, category, pricing, sort }),
    [software, query, category, pricing, sort]
  );

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9] tracking-tight">
            {t.marketplace.title}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-2 max-w-2xl">{t.marketplace.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          {t.nav.upload}
        </button>
      </div>

      <div className="inline-flex p-1 rounded-lg bg-[#101218] border border-white/[0.08] mb-8">
        <button
          type="button"
          onClick={() => setViewTab('catalog')}
          className={`px-4 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
            viewTab === 'catalog' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
          }`}
        >
          {gc.tabCatalog} ({software.length})
        </button>
        <button
          type="button"
          onClick={() => setViewTab('collections')}
          className={`px-4 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
            viewTab === 'collections' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
          }`}
        >
          {gc.tabCollections} ({collections.length + bundles.length})
        </button>
      </div>

      {viewTab === 'collections' ? (
        <MarketplaceCollectionsPanel
          language={language}
          user={user}
          displayName={displayName}
          software={software}
          collections={collections}
          bundles={bundles}
          onCreateCollection={onCreateCollection || (async () => {})}
          onDeleteCollection={onDeleteCollection || (async () => {})}
          onToggleSoftwareInCollection={onToggleSoftwareInCollection || (async () => {})}
          onAddBundleToCart={onAddBundleToCart || (() => {})}
          onNavigate={onNavigate}
        />
      ) : (
      <>
      {/* Filter Bar */}
      <div className="vc-surface rounded-xl p-4 mb-8 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.marketplace.searchPlaceholder}
            aria-label={t.marketplace.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#0E1116] border border-white/[0.08] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8] focus:border-[#7DD3FC]/60 focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.08] rounded-lg text-[#F1F5F9] focus:border-[#7DD3FC]/60 focus:outline-none"
        >
          <option value="All">{t.marketplace.allCategories}</option>
          {SOFTWARE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={pricing}
          onChange={(e) => setPricing(e.target.value as 'all' | 'for-sale' | 'open-source' | 'freeware' | 'free')}
          aria-label="Filter by distribution mode"
          className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.08] rounded-lg text-[#F1F5F9] focus:border-[#7DD3FC]/60 focus:outline-none"
        >
          <option value="all">{t.marketplace.allPricing}</option>
          <option value="for-sale">{t.marketplace.paidOnly}</option>
          <option value="open-source">{t.marketplace.openSourceOnly}</option>
          <option value="freeware">{t.marketplace.freewareOnly}</option>
          <option value="free">{t.marketplace.freeOnly}</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          aria-label="Sort results"
          className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.08] rounded-lg text-[#F1F5F9] focus:border-[#7DD3FC]/60 focus:outline-none"
        >
          <option value="popular">{t.marketplace.sortPopular}</option>
          <option value="newest">{t.marketplace.sortNewest}</option>
          <option value="rating">{t.marketplace.sortRating}</option>
          <option value="price-asc">{t.marketplace.sortPriceAsc}</option>
          <option value="price-desc">{t.marketplace.sortPriceDesc}</option>
        </select>
      </div>

      {software.length > 0 && (
        <div className="text-xs text-[#94A3B8] mb-5 tabular-nums">
          {results.length} {results.length === 1 ? 'listing' : 'listings'}
        </div>
      )}

      {software.length === 0 ? (
        <div className="vc-surface rounded-xl py-16 px-6 text-center">
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">{t.marketplace.noCatalogTitle}</h2>
          <p className="text-sm text-[#94A3B8] mt-2.5 max-w-xl mx-auto leading-relaxed">{t.marketplace.noCatalogBody}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={() => onNavigate(isSignedIn ? 'upload' : 'register')}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer"
            >
              {t.nav.upload}
            </button>
            {!isSignedIn && (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-5 py-2.5 text-sm font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.12] hover:border-white/25 rounded-lg transition-colors cursor-pointer"
              >
                {t.nav.signIn}
              </button>
            )}
          </div>
        </div>
      ) : results.length === 0 ? (
        <div className="vc-surface rounded-xl py-16 px-6 text-center">
          <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{t.marketplace.emptyTitle}</h2>
          <p className="text-sm text-[#94A3B8] mt-2 max-w-md mx-auto">{t.marketplace.emptyBody}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
              setPricing('all');
            }}
            className="mt-5 px-4 py-2 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.1] rounded-lg hover:border-white/25 cursor-pointer"
          >
            {t.marketplace.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.map((item) => {
            const isFav = favoriteIds.has(item.id);
            const inCart = cartSoftwareIds.has(item.id);
            const mode = getDistributionMode(item);
            const modeLabel =
              mode === 'for-sale'
                ? formatCurrency(item.price)
                : mode === 'open-source'
                ? t.marketplace.modeOpenSource
                : t.marketplace.modeFree;
            return (
              <TiltCard key={item.id} className="h-full" maxTilt={2.8}>
              <article className="vc-card h-full rounded-2xl overflow-hidden flex flex-col">
                <button
                  type="button"
                  onClick={() => onNavigate('software-detail', item.id)}
                  className="aspect-[4/3] w-full bg-[#101218] overflow-hidden border-b border-white/[0.06] cursor-pointer text-left"
                >
                  <SafeImage
                    src={item.coverUrl}
                    alt={item.title}
                    fallbackTitle={item.title}
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                  />
                </button>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8] mb-1.5">
                    <span className="truncate">
                      {item.category} · v{item.version}
                      {item.status === 'pending' ? ` · ${t.marketplace.pendingReview}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(item.id)}
                      aria-label={isFav ? `Remove ${item.title} from favorites` : `Save ${item.title} to favorites`}
                      className={`p-1 rounded hover:bg-white/[0.06] cursor-pointer ${isFav ? 'text-[#7DD3FC]' : 'text-[#94A3B8]'}`}
                    >
                      <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('software-detail', item.id)}
                    className="text-left font-display text-lg font-semibold text-[#F1F5F9] hover:text-white cursor-pointer"
                  >
                    {item.title}
                  </button>

                  <p className="text-sm text-[#94A3B8] mt-2 line-clamp-2 leading-relaxed flex-1">
                    {item.shortDescription}
                  </p>

                  <div className="text-xs text-[#94A3B8] mt-3 tabular-nums">
                    {item.platforms.join(', ')} · {item.license}
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <span className="font-mono text-base font-medium text-[#F1F5F9] tabular-nums">
                      {modeLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {canModerateSales && currentUid !== item.sellerId && onModerateSoftware && (
                        <button
                          type="button"
                          onClick={() => onModerateSoftware(item)}
                          title={language === 'ru' ? 'Удалить и выдать пред' : language === 'ka' ? 'წაშლა და გაფრთხილება' : 'Warn & remove'}
                          className="p-2 rounded-lg bg-[#7DD3FC]/15 border border-[#7DD3FC]/40 text-[#7DD3FC] hover:bg-[#7DD3FC]/25 cursor-pointer"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onAddToCart(item)}
                        className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          inCart
                            ? 'bg-[#1f2432] text-[#F1F5F9] border border-white/15'
                            : 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                        }`}
                      >
                        {inCart ? t.marketplace.addedToCart : t.marketplace.addToCart}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
              </TiltCard>
            );
          })}
        </div>
      )}
      </>
      )}
    </div>
  );
}
