import { useState } from 'react';
import { Trash2, AlertTriangle, CreditCard, Wallet, Copy, Check } from 'lucide-react';
import {
  calculateOrderBreakdown,
  formatCurrency,
  formatPaymentMethodLabel,
  CRYPTO_NETWORK_LABELS,
} from '../utils/voidcoreLogic';
import { applyPromoCodeToCart } from '../utils/growthLogic';
import { GROWTH_COPY } from '../data/growthI18n';
import { SellerPromoPanel } from '../components/SellerPromoPanel';
import type {
  CartItem,
  Language,
  OrderRecord,
  PromoCodeRecord,
  SoftwareBundle,
  SoftwareProduct,
  PaymentMethodRecord,
  SellerPublicPayout,
  SellerSaleRecord,
  PageRoute,
} from '../types';
import type { Translations } from '../i18n';

interface CommerceViewsProps {
  t: Translations;
  language?: Language;
  mode: 'cart' | 'checkout' | 'purchases' | 'seller';
  cart: CartItem[];
  orders: OrderRecord[];
  mySoftware: SoftwareProduct[];
  paymentMethods: PaymentMethodRecord[];
  sellerPayouts: Record<string, SellerPublicPayout>;
  sellerSales: SellerSaleRecord[];
  promoCodes?: PromoCodeRecord[];
  bundles?: SoftwareBundle[];
  user: { uid: string; email: string | null } | null;
  paymentsConfigured: boolean;
  onRemoveCart: (itemId: string) => void;
  onPlaceOrder: (selectedMethod?: PaymentMethodRecord | null, promo?: { code: string; discountAmount: number; promoId?: string }) => Promise<void>;
  onRequestRefund: (orderId: string) => Promise<void>;
  onCreatePromo?: (args: { code: string; discountPercent: number; maxUses: number; expiresAt: string }) => Promise<void>;
  onDeletePromo?: (id: string) => Promise<void>;
  onCreateBundle?: (args: { title: string; description: string; softwareIds: string[]; discountPercent: number }) => Promise<void>;
  onDeleteBundle?: (id: string) => Promise<void>;
  onNavigate: (route: PageRoute, param?: string) => void;
}

export function CommerceViews({
  t,
  language = 'en',
  mode,
  cart,
  orders,
  mySoftware,
  paymentMethods,
  sellerPayouts,
  sellerSales,
  promoCodes = [],
  bundles = [],
  user,
  paymentsConfigured,
  onRemoveCart,
  onPlaceOrder,
  onRequestRefund,
  onCreatePromo,
  onDeletePromo,
  onCreateBundle,
  onDeleteBundle,
  onNavigate,
}: CommerceViewsProps) {
  const gc = GROWTH_COPY[language];
  const buyMethods = paymentMethods.filter((m) => m.usage !== 'payout');
  const defaultBuyMethod = buyMethods.find((m) => m.isDefaultBuy) || buyMethods[0] || null;
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [copiedAddr, setCopiedAddr] = useState<string | null>(null);
  const [promoInput, setPromoInput] = useState('');
  const [appliedCode, setAppliedCode] = useState('');
  const [promoError, setPromoError] = useState('');

  const activeBuyMethod =
    buyMethods.find((m) => m.id === selectedMethodId) || defaultBuyMethod || null;
  const defaultPayoutMethod =
    paymentMethods.find((m) => m.isDefaultPayout && m.usage !== 'buy') ||
    paymentMethods.find((m) => m.usage !== 'buy') ||
    null;

  const promoResult = appliedCode
    ? applyPromoCodeToCart(cart, appliedCode, promoCodes)
    : null;
  const discountAmount = promoResult?.valid ? promoResult.discountAmount : 0;
  const baseBreakdown = calculateOrderBreakdown(cart.map((c) => c.price));
  const discountedSubtotal = Math.max(0, Number((baseBreakdown.subtotal - discountAmount).toFixed(2)));
  const platformFee = discountedSubtotal <= 0 ? 0 : Number((discountedSubtotal * 0.08).toFixed(2));
  const breakdown = {
    subtotal: baseBreakdown.subtotal,
    discountAmount,
    platformFee,
    total: Number((discountedSubtotal + platformFee).toFixed(2)),
    isFree: discountedSubtotal <= 0,
  };

  const handleApplyPromo = () => {
    const check = applyPromoCodeToCart(cart, promoInput, promoCodes);
    if (!check.valid) {
      setPromoError(gc.promoInvalid);
      setAppliedCode('');
      return;
    }
    setPromoError('');
    setAppliedCode(check.appliedPromo?.code || promoInput.trim().toUpperCase());
  };

  const copyAddress = async (addr: string) => {
    try {
      await navigator.clipboard.writeText(addr);
      setCopiedAddr(addr);
      window.setTimeout(() => setCopiedAddr((prev) => (prev === addr ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (mode === 'cart' || mode === 'checkout') {
    // Sellers in cart who opted into public crypto receiving addresses
    const uniqueSellerIds = Array.from(new Set(cart.map((c) => c.sellerId)));
    const checkoutSellerCryptos = uniqueSellerIds
      .map((sid) => sellerPayouts[sid])
      .filter((p): p is SellerPublicPayout => Boolean(p));

    return (
      <div className="max-w-4xl mx-auto px-5 md:px-8 py-12 space-y-8">
        <h1 className="font-display text-3xl font-semibold text-[#F1F5F9]">
          {mode === 'cart' ? 'Shopping Cart' : t.checkout.title}
        </h1>

        {!paymentsConfigured && !breakdown.isFree && (
          <div className="p-4 rounded-xl bg-[#7DD3FC]/10 border border-[#7DD3FC]/35 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#7DD3FC] shrink-0 mt-0.5" />
            <div className="text-xs text-[#F1F5F9]/90 leading-relaxed">
              <strong className="block mb-1">{t.checkout.testModeBannerTitle}</strong>
              {t.checkout.testModeBannerBody}
            </div>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="vc-surface rounded-xl py-16 px-6 text-center">
            <p className="text-base font-medium text-[#F1F5F9]">Your cart is empty.</p>
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="vc-surface rounded-xl p-5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onNavigate('software-detail', item.softwareId)}
                      className="text-base font-semibold text-[#F1F5F9] hover:text-[#7DD3FC] cursor-pointer text-left truncate block"
                    >
                      {item.title}
                    </button>
                    <div className="text-xs text-[#94A3B8] mt-1">{item.license} · {item.sellerName}</div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-sm text-[#F1F5F9] tabular-nums">{formatCurrency(item.price)}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveCart(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="p-1.5 text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Payment method selector for buyers */}
              {user && !breakdown.isFree && (
                <div className="vc-surface rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-[#F1F5F9]">{t.wallet.selectPaymentMethod}</h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('wallet')}
                      className="text-xs font-medium text-[#7DD3FC] hover:underline cursor-pointer"
                    >
                      + {t.wallet.linkNewMethod}
                    </button>
                  </div>

                  {buyMethods.length === 0 ? (
                    <p className="text-xs text-[#94A3B8]">
                      Link a bank card (last 4 digits) or public crypto wallet to attach it to this order.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {buyMethods.map((m) => {
                        const selected = activeBuyMethod?.id === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedMethodId(m.id)}
                            className={`w-full p-3.5 rounded-lg border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                              selected
                                ? 'bg-[#7DD3FC]/15 border-[#7DD3FC] text-[#F1F5F9]'
                                : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:border-white/25'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {m.type === 'card' ? (
                                <CreditCard className="w-4 h-4 text-[#7DD3FC] shrink-0" />
                              ) : (
                                <Wallet className="w-4 h-4 text-[#7DD3FC] shrink-0" />
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#F1F5F9] truncate">{m.label}</div>
                                <div className="font-mono text-[11px] text-[#94A3B8] truncate">
                                  {formatPaymentMethodLabel(m)}
                                </div>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Seller opted-in public crypto receiving addresses */}
              {checkoutSellerCryptos.length > 0 && !breakdown.isFree && (
                <div className="vc-surface rounded-xl p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[#F1F5F9]">{t.wallet.sellerCryptoTitle}</h2>
                  <div className="space-y-2">
                    {checkoutSellerCryptos.map((payout) => (
                      <div
                        key={payout.sellerId}
                        className="p-3 rounded-lg bg-[#0E1116] border border-white/[0.08] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#F1F5F9]">
                            {CRYPTO_NETWORK_LABELS[payout.cryptoNetwork]} · {payout.label}
                          </div>
                          <div className="font-mono text-[11px] text-[#94A3B8] break-all mt-0.5">
                            {payout.walletAddress}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void copyAddress(payout.walletAddress)}
                          className="p-1.5 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer shrink-0"
                          aria-label="Copy seller crypto address"
                        >
                          {copiedAddr === payout.walletAddress ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className="lg:col-span-5">
              <div className="vc-surface rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">Order Summary</h2>
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between text-[#94A3B8]">
                    <span>{t.checkout.subtotal}</span>
                    <span className="font-mono text-[#F1F5F9] tabular-nums">{formatCurrency(breakdown.subtotal)}</span>
                  </div>
                  {breakdown.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>{gc.promoDiscount} ({appliedCode})</span>
                      <span className="font-mono tabular-nums">-{formatCurrency(breakdown.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#94A3B8]">
                    <span>{t.checkout.platformFee}</span>
                    <span className="font-mono text-[#F1F5F9] tabular-nums">${breakdown.platformFee.toFixed(2)}</span>
                  </div>
                  <div className="pt-3 border-t border-white/[0.08] flex justify-between font-semibold text-[#F1F5F9]">
                    <span>{t.checkout.total}</span>
                    <span className="font-mono tabular-nums">{formatCurrency(breakdown.total)}</span>
                  </div>
                </div>

                {/* Promo code input */}
                {baseBreakdown.subtotal > 0 && (
                  <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                    <div className="flex gap-2">
                      <input
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        placeholder={gc.promoPlaceholder}
                        aria-label={gc.promoTitle}
                        className="flex-1 px-3 py-2 text-xs font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                      />
                      {appliedCode ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCode('');
                            setPromoInput('');
                            setPromoError('');
                          }}
                          className="px-3 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] border border-white/[0.1] rounded-lg cursor-pointer"
                        >
                          {gc.promoRemove}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          className="px-3 py-2 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.12] hover:border-white/30 rounded-lg cursor-pointer"
                        >
                          {gc.promoApply}
                        </button>
                      )}
                    </div>
                    {promoError && <p className="text-[11px] text-[#7DD3FC]">{promoError}</p>}
                  </div>
                )}

                {user ? (
                  <button
                    type="button"
                    onClick={() =>
                      void onPlaceOrder(
                        activeBuyMethod,
                        promoResult?.valid && promoResult.appliedPromo
                          ? {
                              code: promoResult.appliedPromo.code,
                              discountAmount: promoResult.discountAmount,
                              promoId: promoResult.appliedPromo.id,
                            }
                          : undefined
                      )
                    }
                    className="w-full py-3 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
                  >
                    {breakdown.isFree ? t.checkout.freeClaim : t.checkout.placeOrder}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="w-full py-3 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
                  >
                    Sign in to Continue
                  </button>
                )}

                <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                  VOIDCORE never stores full card numbers, CVVs, or private keys. Production payouts and card charges require linking an official payment provider via server secrets.
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'purchases') {
    if (!user) {
      return (
        <div className="max-w-xl mx-auto px-5 py-20 text-center">
          <h1 className="font-display text-2xl font-semibold text-[#F1F5F9] mb-3">Purchase History</h1>
          <p className="text-sm text-[#94A3B8] mb-6">Sign in to inspect your orders and license records.</p>
          <button type="button" onClick={() => onNavigate('login')} className="px-6 py-2.5 text-sm text-white bg-[#0284C7] rounded-lg cursor-pointer">Login</button>
        </div>
      );
    }

    return (
      <div className="max-w-5xl mx-auto px-5 md:px-8 py-12 space-y-8">
        <h1 className="font-display text-3xl font-semibold text-[#F1F5F9]">Purchase History</h1>
        {orders.length === 0 ? (
          <div className="vc-surface rounded-xl py-14 text-center text-sm text-[#94A3B8]">
            You have no orders recorded yet.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((ord) => (
              <div key={ord.id} className="vc-surface rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#94A3B8] font-mono">
                    Order {ord.id.slice(0, 10)} · {ord.createdAt.slice(0, 10)} · {ord.paymentMode.replace(/_/g, ' ')}
                  </div>
                  <div className="text-base font-semibold text-[#F1F5F9] mt-1">{ord.itemTitles.join(', ')}</div>
                  <div className="text-xs text-[#94A3B8] mt-1">
                    Status: {ord.status.replace(/_/g, ' ')}
                    {ord.paymentMethodLabel ? ` · ${ord.paymentMethodLabel}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-base text-[#F1F5F9] tabular-nums">{formatCurrency(ord.total)}</span>
                  {ord.status !== 'refund_requested' && ord.status !== 'refunded' && (
                    <button
                      type="button"
                      onClick={() => void onRequestRefund(ord.id)}
                      className="px-3.5 py-1.5 text-xs text-[#94A3B8] hover:text-[#F1F5F9] border border-white/[0.1] rounded-md cursor-pointer"
                    >
                      Request Refund
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Seller Studio
  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#F1F5F9] mb-3">Seller Studio</h1>
        <p className="text-sm text-[#94A3B8] mb-6">Sign in to manage submissions, payouts, and review status.</p>
        <button type="button" onClick={() => onNavigate('login')} className="px-6 py-2.5 text-sm text-white bg-[#0284C7] rounded-lg cursor-pointer">Login</button>
      </div>
    );
  }

  const totalGross = sellerSales.reduce((acc, s) => acc + (s.grossAmount || 0), 0);
  const totalFee = sellerSales.reduce((acc, s) => acc + (s.platformFee || 0), 0);
  const totalNet = sellerSales.reduce((acc, s) => acc + (s.sellerNet || 0), 0);

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F1F5F9]">Seller Studio</h1>
          <p className="text-sm text-[#94A3B8] mt-1">Manage published builds, review statuses, and 92% net seller payouts (8% platform fee on commercial sales).</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('wallet')}
            className="px-4 py-2.5 text-sm font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.12] hover:border-white/25 rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Wallet className="w-4 h-4 text-[#7DD3FC]" />
            {t.nav.wallet}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
          >
            New Submission
          </button>
        </div>
      </div>

      {/* Payout destination + Revenue metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="vc-surface rounded-xl p-5">
          <div className="text-xs text-[#94A3B8]">{t.wallet.payoutDestination}</div>
          <div className="text-sm font-semibold text-[#F1F5F9] mt-2 truncate">
            {defaultPayoutMethod ? formatPaymentMethodLabel(defaultPayoutMethod) : t.wallet.noMethodLinked}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('wallet')}
            className="text-xs text-[#7DD3FC] hover:underline mt-2 cursor-pointer"
          >
            {defaultPayoutMethod ? 'Manage' : t.wallet.linkNewMethod}
          </button>
        </div>
        <div className="vc-surface rounded-xl p-5">
          <div className="text-xs text-[#94A3B8]">{t.wallet.grossSales}</div>
          <div className="font-mono text-2xl font-semibold text-[#F1F5F9] mt-2 tabular-nums">
            ${totalGross.toFixed(2)}
          </div>
        </div>
        <div className="vc-surface rounded-xl p-5">
          <div className="text-xs text-[#94A3B8]">{t.checkout.platformFee}</div>
          <div className="font-mono text-2xl font-semibold text-[#94A3B8] mt-2 tabular-nums">
            ${totalFee.toFixed(2)}
          </div>
        </div>
        <div className="vc-surface rounded-xl p-5">
          <div className="text-xs text-[#94A3B8]">{t.wallet.netPayout}</div>
          <div className="font-mono text-2xl font-semibold text-[#F1F5F9] mt-2 tabular-nums">
            ${totalNet.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Listings Table */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">Your Software</h2>
        {mySoftware.length === 0 ? (
          <div className="vc-surface rounded-xl py-14 text-center space-y-4">
            <p className="text-sm text-[#94A3B8]">You haven’t submitted any software packages yet.</p>
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] rounded-lg cursor-pointer"
            >
              Submit First Package
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto border border-white/[0.08] rounded-xl bg-[#101218]">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#94A3B8] border-b border-white/[0.08]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Software</th>
                  <th className="px-5 py-3.5 font-medium">Version</th>
                  <th className="px-5 py-3.5 font-medium">Listing Status</th>
                  <th className="px-5 py-3.5 font-medium">Security Scan</th>
                  <th className="px-5 py-3.5 font-medium text-right">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {mySoftware.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-[#F1F5F9]">{s.title}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#94A3B8]">{s.version}</td>
                    <td className="px-5 py-3.5 text-xs text-[#F1F5F9]">{s.status}</td>
                    <td className="px-5 py-3.5 text-xs text-[#94A3B8]">{s.scanStatus.replace(/_/g, ' ')}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-[#F1F5F9] tabular-nums">{formatCurrency(s.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Incoming Sales & Payouts Ledger */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{t.wallet.incomingSales}</h2>
        {sellerSales.length === 0 ? (
          <div className="vc-surface rounded-xl py-12 text-center text-sm text-[#94A3B8]">
            {t.wallet.noSalesYet}
          </div>
        ) : (
          <div className="overflow-x-auto border border-white/[0.08] rounded-xl bg-[#101218]">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#94A3B8] border-b border-white/[0.08]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Software</th>
                  <th className="px-5 py-3.5 font-medium">{t.wallet.payoutDestination}</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 font-medium text-right">Gross</th>
                  <th className="px-5 py-3.5 font-medium text-right">Your Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {sellerSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-[#F1F5F9]">{sale.softwareTitle}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#94A3B8]">{sale.payoutTargetLabel || 'Unassigned'}</td>
                    <td className="px-5 py-3.5 text-xs text-[#94A3B8]">{sale.status.replace(/_/g, ' ')}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-[#94A3B8] tabular-nums">${sale.grossAmount.toFixed(2)}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-[#F1F5F9] tabular-nums">${sale.sellerNet.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {onCreatePromo && onDeletePromo && onCreateBundle && onDeleteBundle && (
        <SellerPromoPanel
          language={language}
          sellerUid={user.uid}
          mySoftware={mySoftware}
          promoCodes={promoCodes}
          bundles={bundles}
          onCreatePromo={onCreatePromo}
          onDeletePromo={onDeletePromo}
          onCreateBundle={onCreateBundle}
          onDeleteBundle={onDeleteBundle}
        />
      )}
    </div>
  );
}
