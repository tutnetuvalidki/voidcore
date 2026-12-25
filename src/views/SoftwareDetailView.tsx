import { useState, useEffect } from 'react';
import { ArrowLeft, Heart, ShieldAlert, ShoppingBag, Flag, ExternalLink } from 'lucide-react';
import { collection, query, orderBy, limit, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { SafeImage } from '../components/SafeImage';
import { SoftwareChangelogPanel } from '../components/SoftwareChangelogPanel';
import { formatCurrency, getDistributionMode, isSafeExternalUrl } from '../utils/voidcoreLogic';
import type { Language, SoftwareChangelogEntry, SoftwareProduct, SoftwareReview, PageRoute } from '../types';
import type { Translations } from '../i18n';

interface SoftwareDetailViewProps {
  t: Translations;
  language?: Language;
  item: SoftwareProduct;
  user: { uid: string; email: string | null } | null;
  isAdmin?: boolean;
  displayName: string;
  isFavorite: boolean;
  inCart: boolean;
  changelogEntries?: SoftwareChangelogEntry[];
  isReleaseSubscribed?: boolean;
  onToggleReleaseSub?: (softwareId: string) => void;
  onAddChangelog?: (args: {
    softwareId: string;
    version: string;
    title: string;
    notes: string;
    changeType: SoftwareChangelogEntry['changeType'];
  }) => Promise<void>;
  onToggleFavorite: (softwareId: string) => void;
  onAddToCart: (item: SoftwareProduct) => void;
  onNavigate: (route: PageRoute, param?: string) => void;
  onNotify: (msg: string) => void;
}

export function SoftwareDetailView({
  t,
  language = 'en',
  item,
  user,
  isAdmin = false,
  displayName,
  isFavorite,
  inCart,
  changelogEntries = [],
  isReleaseSubscribed = false,
  onToggleReleaseSub,
  onAddChangelog,
  onToggleFavorite,
  onAddToCart,
  onNavigate,
  onNotify,
}: SoftwareDetailViewProps) {
  const [reviews, setReviews] = useState<SoftwareReview[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadReviews = async () => {
      try {
        const q = query(
          collection(db, 'software', item.id, 'reviews'),
          orderBy('createdAt', 'desc'),
          limit(20)
        );
        const snap = await getDocs(q);
        setReviews(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              softwareId: item.id,
              authorId: String(data.authorId || ''),
              authorName: String(data.authorName || 'Member'),
              rating: Number(data.rating || 5),
              comment: String(data.comment || ''),
              verifiedPurchase: Boolean(data.verifiedPurchase),
              createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
            };
          })
        );
      } catch {
        // Unseeded seed items may have empty subcollection
        setReviews([]);
      }
    };
    void loadReviews();
  }, [item.id]);

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('login');
      return;
    }
    if (comment.trim().length < 4) {
      onNotify('Please write at least 4 characters for your review.');
      return;
    }
    setSubmitting(true);
    try {
      const ref = await addDoc(collection(db, 'software', item.id, 'reviews'), {
        softwareId: item.id,
        authorId: user.uid,
        authorName: displayName || 'Member',
        rating,
        comment: comment.trim().slice(0, 1500),
        verifiedPurchase: false,
        createdAt: serverTimestamp(),
      });
      setReviews((prev) => [
        {
          id: ref.id,
          softwareId: item.id,
          authorId: user.uid,
          authorName: displayName || 'Member',
          rating,
          comment: comment.trim(),
          verifiedPurchase: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setComment('');
      onNotify('Review published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `software/${item.id}/reviews`);
    } finally {
      setSubmitting(false);
    }
  };

  const mode = getDistributionMode(item);
  const modeLabel =
    mode === 'for-sale'
      ? t.marketplace.modeForSale
      : mode === 'open-source'
      ? t.marketplace.modeOpenSource
      : t.marketplace.modeFree;
  const hasSafeLink = Boolean(
    item.downloadUrl &&
      item.downloadUrl.trim().startsWith('https://') &&
      isSafeExternalUrl(item.downloadUrl)
  );
  const scanLabel =
    item.scanStatus === 'verified_clean'
      ? 'Antivirus scan completed'
      : item.scanStatus === 'quarantined'
      ? 'Quarantined — downloads locked'
      : 'Pending security verification — automated scanner not attached';

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-10">
      <button
        type="button"
        onClick={() => onNavigate('marketplace')}
        className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#F1F5F9] mb-8 cursor-pointer transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Marketplace
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left column: Visual & Docs */}
        <div className="lg:col-span-8 space-y-8">
          <div className="aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#101218] border border-white/[0.08]">
            <SafeImage src={item.coverUrl} alt={item.title} fallbackTitle={item.title} className="w-full h-full object-cover" />
          </div>

          <div>
            <div className="text-xs text-[#94A3B8] mb-2">
              {modeLabel} · {item.category} · Version {item.version} · {item.license}
              {item.status === 'pending' ? ` · ${t.marketplace.pendingReview}` : ''}
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9] tracking-tight">
              {item.title}
            </h1>
            <p className="text-base text-[#94A3B8] mt-4 leading-relaxed whitespace-pre-line">
              {item.description}
            </p>
          </div>

          <div className="border-t border-white/[0.08] pt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9] mb-3">System Requirements</h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed">{item.systemRequirements || 'Standard 64-bit environment.'}</p>
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9] mb-3">Installation Instructions</h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed whitespace-pre-line">{item.installInstructions || 'Verify checksum before unpacking.'}</p>
            </div>
          </div>

          {item.changelog && (
            <div className="border-t border-white/[0.08] pt-8">
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9] mb-3">Changelog</h2>
              <pre className="bg-[#101218] border border-white/[0.08] rounded-xl p-5 font-mono text-xs text-[#F1F5F9]/85 whitespace-pre-wrap leading-relaxed">
                {item.changelog}
              </pre>
            </div>
          )}

          <SoftwareChangelogPanel
            language={language}
            softwareId={item.id}
            entries={changelogEntries}
            isSubscribed={isReleaseSubscribed}
            canPublish={Boolean(user && (isAdmin || item.sellerId === user.uid))}
            user={user}
            onToggleSubscribe={(id) => onToggleReleaseSub?.(id)}
            onAddEntry={async (args) => { await onAddChangelog?.(args); }}
            onRequireLogin={() => onNavigate('login')}
          />

          {item.sha256 && (
            <div className="border-t border-white/[0.08] pt-8">
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9] mb-2">Package Integrity (SHA-256)</h2>
              <code className="block bg-[#101218] border border-white/[0.08] rounded-lg px-4 py-3 font-mono text-xs text-[#94A3B8] break-all">
                {item.sha256}
              </code>
            </div>
          )}

          {/* Reviews */}
          <div className="border-t border-white/[0.08] pt-8 space-y-6">
            <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">
              Reviews ({reviews.length + item.ratingCount})
            </h2>

            <form onSubmit={handleReview} className="vc-surface rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <label htmlFor="review-rating" className="text-sm font-medium text-[#F1F5F9]">
                  Leave a review
                </label>
                <select
                  id="review-rating"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="px-3 py-1.5 text-xs bg-[#0E1116] border border-white/[0.1] rounded-md text-[#F1F5F9]"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                placeholder={user ? 'Share verified technical feedback about this software...' : 'Sign in to publish a review.'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.08] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8] focus:border-[#7DD3FC]/60 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {user ? (submitting ? 'Submitting...' : 'Post Review') : 'Login to Review'}
              </button>
            </form>

            {reviews.length === 0 ? (
              <p className="text-sm text-[#94A3B8]">No community reviews posted directly here yet. Be the first to review after trying the package.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="vc-surface rounded-xl p-5">
                    <div className="flex items-center justify-between text-xs text-[#94A3B8] mb-2">
                      <span>{rev.authorName} · {rev.rating}/5</span>
                      <span>{rev.createdAt.slice(0, 10)}</span>
                    </div>
                    <p className="text-sm text-[#F1F5F9]/90 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Contiguous Purchase Module */}
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-24 vc-surface rounded-xl p-6 space-y-6">
            <div>
              <div className="text-xs text-[#94A3B8] mb-1">
                {modeLabel} · {item.license}
              </div>
              <div className="font-mono text-3xl font-semibold text-[#F1F5F9] tabular-nums">
                {formatCurrency(item.price)}
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between py-2 border-b border-white/[0.06]">
                <span className="text-[#94A3B8]">Author</span>
                <button
                  type="button"
                  onClick={() => onNavigate('developer-profile', item.sellerId)}
                  className="text-[#F1F5F9] hover:text-[#7DD3FC] cursor-pointer font-medium"
                >
                  {item.sellerName}
                </button>
              </div>
              <div className="flex justify-between py-2 border-b border-white/[0.06]">
                <span className="text-[#94A3B8]">Platforms</span>
                <span className="text-[#F1F5F9]">{item.platforms.join(', ')}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/[0.06]">
                <span className="text-[#94A3B8]">Downloads</span>
                <span className="font-mono text-[#F1F5F9] tabular-nums">{item.downloadsCount}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/[0.06]">
                <span className="text-[#94A3B8]">Rating</span>
                <span className="font-mono text-[#F1F5F9] tabular-nums">{item.ratingAvg.toFixed(1)} / 5.0</span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#0E1116] border border-white/[0.08] flex items-start gap-3">
              <ShieldAlert className="w-4 h-4 text-[#7DD3FC] shrink-0 mt-0.5" />
              <div className="text-xs text-[#94A3B8] leading-relaxed">
                <strong className="text-[#F1F5F9] block mb-0.5">Security Status</strong>
                {scanLabel}
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onAddToCart(item)}
                className="w-full py-3 px-4 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                {inCart ? t.marketplace.addedToCart : t.marketplace.addToCart}
              </button>

              {hasSafeLink && (
                <a
                  href={item.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.12] hover:border-[#7DD3FC]/50 rounded-lg inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t.marketplace.viewRepository}
                </a>
              )}

              <button
                type="button"
                onClick={() => onToggleFavorite(item.id)}
                className="w-full py-2.5 px-4 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.1] hover:border-white/25 rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Heart className="w-4 h-4" fill={isFavorite ? '#7DD3FC' : 'none'} />
                {isFavorite ? 'Saved in Favorites' : 'Save to Favorites'}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="w-full py-2 text-xs text-[#94A3B8] hover:text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Report malware or copyright issue
              </button>
            </div>

            {item.usageRules && (
              <div className="text-xs text-[#94A3B8] leading-relaxed pt-3 border-t border-white/[0.06]">
                {item.usageRules}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
