import { useState } from 'react';
import { Clock, Gavel, Plus, ShoppingCart, Tag, Trash2, X } from 'lucide-react';
import { getNftGiftById, NFT_RARITY_META, type NftGiftDefinition } from '../data/nftGifts';
import { PLATFORM_COPY } from '../data/platformI18n';
import { formatCurrency, formatNftEdition } from '../utils/voidcoreLogic';
import {
  canBuyFixedListing,
  isAuctionEnded,
  MIN_AUCTION_INCREMENT_USD,
  validateNftBid,
} from '../utils/platformLogic';
import { getLocalizedGiftName, getLocalizedRarity } from './NftGiftsPanel';
import { Nft3DPreview } from './Nft3DPreview';
import type { Language, NftGiftRecord, NftMarketListing, NftMarketSaleType } from '../types';

interface NftMarketPanelProps {
  language: Language;
  user: { uid: string; email: string | null } | null;
  listings: NftMarketListing[];
  myCollection: NftGiftRecord[];
  communityDefs?: readonly NftGiftDefinition[];
  onInspect3D: (gift: NftGiftDefinition) => void;
  onCreateListing: (args: {
    giftRecord: NftGiftRecord;
    saleType: NftMarketSaleType;
    price: number;
    durationHours: number;
  }) => Promise<void>;
  onPlaceBid: (listing: NftMarketListing, amount: number) => Promise<void>;
  onBuyFixed: (listing: NftMarketListing) => Promise<void>;
  onCancelListing: (listingId: string) => Promise<void>;
  onRequireLogin: () => void;
  onNotify: (msg: string) => void;
}

export function NftMarketPanel({
  language,
  user,
  listings,
  myCollection,
  communityDefs = [],
  onInspect3D,
  onCreateListing,
  onPlaceBid,
  onBuyFixed,
  onCancelListing,
  onRequireLogin,
  onNotify,
}: NftMarketPanelProps) {
  const c = PLATFORM_COPY[language];
  const [filterType, setFilterType] = useState<'all' | NftMarketSaleType>('all');
  const [showListForm, setShowListForm] = useState(false);

  const [selectedRecId, setSelectedRecId] = useState<string>(myCollection[0]?.id || '');
  const [saleType, setSaleType] = useState<NftMarketSaleType>('fixed');
  const [price, setPrice] = useState<number>(25);
  const [durationHours, setDurationHours] = useState<number>(48);
  const [submitting, setSubmitting] = useState(false);

  const [bidDrafts, setBidDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeListings = listings.filter((l) => {
    if (l.status !== 'active') return false;
    if (filterType !== 'all' && l.saleType !== filterType) return false;
    return true;
  });

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    const rec = myCollection.find((r) => r.id === selectedRecId) || myCollection[0];
    if (!rec) return;
    setSubmitting(true);
    try {
      await onCreateListing({
        giftRecord: rec,
        saleType,
        price: Math.max(1, Math.min(100000, Math.round(price))),
        durationHours: Math.max(1, Math.min(720, Math.round(durationHours))),
      });
      setShowListForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBidSubmit = async (listing: NftMarketListing) => {
    if (!user) {
      onRequireLogin();
      return;
    }
    const floor = Math.max(
      listing.price,
      listing.highestBid > 0 ? listing.highestBid + MIN_AUCTION_INCREMENT_USD : listing.price
    );
    const parsed = Number(bidDrafts[listing.id] || floor);
    const check = validateNftBid(listing, parsed, user.uid);
    if (!check.valid) {
      onNotify(c.bidTooLow);
      return;
    }
    setBusyId(listing.id);
    try {
      await onPlaceBid(listing, parsed);
      setBidDrafts((prev) => ({ ...prev, [listing.id]: '' }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="vc-surface rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#F1F5F9]">{c.marketTitle}</h3>
          <p className="text-xs md:text-sm text-[#94A3B8] mt-1 max-w-2xl">{c.marketSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex p-1 rounded-lg bg-[#0E1116] border border-white/[0.08]">
            {(
              [
                ['all', c.filterAllListings],
                ['fixed', c.saleTypeFixed],
                ['auction', c.saleTypeAuction],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilterType(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  filterType === val ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]' : 'text-[#94A3B8]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!user) {
                onRequireLogin();
                return;
              }
              if (myCollection.length === 0) {
                onNotify(c.selectOwnedNftLabel);
                return;
              }
              if (!selectedRecId && myCollection[0]) setSelectedRecId(myCollection[0].id);
              setShowListForm((v) => !v);
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{c.listNftBtn}</span>
          </button>
        </div>
      </div>

      {showListForm && (
        <form onSubmit={handleCreateSubmit} className="rounded-2xl border border-[#7DD3FC]/30 bg-[#101218] p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h4 className="font-display text-base font-semibold text-[#F1F5F9]">{c.listNftTitle}</h4>
            <button type="button" onClick={() => setShowListForm(false)} className="text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="mkt-nft" className="block text-xs text-[#94A3B8] mb-1">
                {c.selectOwnedNftLabel}
              </label>
              <select
                id="mkt-nft"
                value={selectedRecId || myCollection[0]?.id || ''}
                onChange={(e) => setSelectedRecId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              >
                {myCollection.map((rec) => {
                  const def = getNftGiftById(rec.giftId, communityDefs);
                  return (
                    <option key={rec.id} value={rec.id}>
                      {def ? `${getLocalizedGiftName(def, language)} #${rec.editionNumber}` : rec.giftId}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label htmlFor="mkt-type" className="block text-xs text-[#94A3B8] mb-1">
                {c.saleTypeFixed} / {c.saleTypeAuction}
              </label>
              <select
                id="mkt-type"
                value={saleType}
                onChange={(e) => setSaleType(e.target.value as NftMarketSaleType)}
                className="w-full px-3 py-2 text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              >
                <option value="fixed">{c.saleTypeFixed}</option>
                <option value="auction">{c.saleTypeAuction}</option>
              </select>
            </div>

            <div>
              <label htmlFor="mkt-price" className="block text-xs text-[#94A3B8] mb-1">
                {c.startPriceLabel}
              </label>
              <input
                id="mkt-price"
                type="number"
                min={1}
                max={100000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>

            {saleType === 'auction' && (
              <div>
                <label htmlFor="mkt-hours" className="block text-xs text-[#94A3B8] mb-1">
                  {c.durationHoursLabel}
                </label>
                <input
                  id="mkt-hours"
                  type="number"
                  min={1}
                  max={720}
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowListForm(false)}
              className="px-4 py-2 text-xs text-[#94A3B8] cursor-pointer"
            >
              {c.cancelListingBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-55"
            >
              {submitting ? '...' : c.publishListingBtn}
            </button>
          </div>
        </form>
      )}

      {activeListings.length === 0 ? (
        <div className="vc-surface rounded-2xl py-14 px-6 text-center text-sm text-[#94A3B8]">
          {c.noMarketListings}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeListings.map((listing) => {
            const def = getNftGiftById(listing.giftId, communityDefs);
            if (!def) return null;
            const meta = NFT_RARITY_META[def.rarity];
            const isSeller = Boolean(user && listing.sellerId === user.uid);
            const ended = isAuctionEnded(listing);
            const floor = Math.max(
              listing.price,
              listing.highestBid > 0 ? listing.highestBid + MIN_AUCTION_INCREMENT_USD : listing.price
            );
            const canBuy = user ? canBuyFixedListing(listing, user.uid) : true;

            return (
              <article
                key={listing.id}
                className={`rounded-2xl border bg-[#101218] p-5 flex flex-col justify-between gap-4 ${meta.borderClass}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0E1116] border border-white/[0.1] text-[#E6E9F0] font-mono">
                      {listing.saleType === 'auction' ? (
                        <Gavel className="w-3 h-3 text-amber-300" />
                      ) : (
                        <Tag className="w-3 h-3 text-emerald-300" />
                      )}
                      {listing.saleType === 'auction' ? c.saleTypeAuction : c.saleTypeFixed}
                    </span>
                    <span className="font-mono text-[#94A3B8]">
                      {formatNftEdition(def.serialPrefix, listing.editionNumber)}
                    </span>
                  </div>

                  <Nft3DPreview
                    gift={def}
                    className="h-36"
                    showBadge
                    onInspect3D={() => onInspect3D(def)}
                    ariaLabel={`${getLocalizedGiftName(def, language)} — 3D`}
                  />

                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
                      {getLocalizedRarity(def.rarity, language)} · {listing.sellerName}
                    </div>
                    <h4 className="font-display text-base font-semibold text-[#F1F5F9]">
                      {getLocalizedGiftName(def, language)}
                    </h4>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-[#94A3B8]">
                        {listing.saleType === 'auction' ? c.currentBidLabel : c.saleTypeFixed}
                      </div>
                      <div className="font-mono text-lg font-semibold text-[#F1F5F9]">
                        {formatCurrency(
                          listing.saleType === 'auction'
                            ? Math.max(listing.price, listing.highestBid)
                            : listing.price
                        )}
                      </div>
                    </div>

                    {listing.saleType === 'auction' && (
                      <div className="text-right text-[11px] font-mono text-[#94A3B8]">
                        <div>{c.bidsCountLabel(listing.bidCount)}</div>
                        <div className="inline-flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-[#7DD3FC]" />
                          <span>{ended ? c.auctionEndedLabel : listing.endsAt.slice(0, 10)}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {isSeller ? (
                    <button
                      type="button"
                      disabled={busyId === listing.id}
                      onClick={() => void onCancelListing(listing.id)}
                      className="w-full py-2 px-3 rounded-lg text-xs font-medium bg-[#151922] border border-white/[0.1] text-[#ff8f99] hover:border-[#7DD3FC]/40 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{c.cancelListingBtn}</span>
                    </button>
                  ) : listing.saleType === 'fixed' ? (
                    <button
                      type="button"
                      disabled={!canBuy || busyId === listing.id}
                      onClick={() => {
                        if (!user) {
                          onRequireLogin();
                          return;
                        }
                        void onBuyFixed(listing);
                      }}
                      className="w-full py-2 px-3 rounded-lg text-xs font-medium bg-[#0284C7] hover:bg-[#0369A1] text-white inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>{c.buyNowBtn}</span>
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={floor}
                        step={1}
                        disabled={ended}
                        value={bidDrafts[listing.id] ?? ''}
                        onChange={(e) =>
                          setBidDrafts((prev) => ({ ...prev, [listing.id]: e.target.value }))
                        }
                        placeholder={`$${floor}`}
                        className="w-24 px-2.5 py-2 text-xs font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                      />
                      <button
                        type="button"
                        disabled={ended || busyId === listing.id}
                        onClick={() => void handleBidSubmit(listing)}
                        className="flex-1 py-2 px-3 rounded-lg text-xs font-medium bg-[#0284C7] hover:bg-[#0369A1] text-white inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Gavel className="w-3.5 h-3.5" />
                        <span>{ended ? c.auctionEndedLabel : c.placeBidBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
