import { useState } from 'react';
import { CreditCard, Wallet, ShieldCheck, Trash2, Copy, Check, Plus, Eye } from 'lucide-react';
import {
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CRYPTO_NETWORK_LABELS,
  isValidCardLast4,
  isValidCryptoAddress,
  looksLikeSensitiveSecret,
  maskWalletAddress,
} from '../utils/voidcoreLogic';
import type {
  CardBrand,
  CryptoNetwork,
  PageRoute,
  PaymentMethodRecord,
  PaymentMethodUsage,
  SellerPublicPayout,
} from '../types';
import type { Translations } from '../i18n';

interface WalletViewProps {
  t: Translations;
  user: { uid: string; email: string | null } | null;
  methods: PaymentMethodRecord[];
  paymentsConfigured: boolean;
  onMethodsChange: (next: PaymentMethodRecord[]) => void;
  onPublicPayoutChange: (payout: SellerPublicPayout | null) => void;
  onNavigate: (route: PageRoute) => void;
  onNotify: (msg: string) => void;
}

const CARD_BRANDS: CardBrand[] = ['Visa', 'Mastercard', 'Amex', 'Mir', 'UnionPay', 'Other'];
const CRYPTO_NETWORKS = Object.keys(CRYPTO_NETWORK_LABELS) as CryptoNetwork[];

declare global {
  interface Window {
    ethereum?: {
      request?: (args: { method: string }) => Promise<string[]>;
    };
  }
}

export function WalletView({
  t,
  user,
  methods,
  paymentsConfigured,
  onMethodsChange,
  onPublicPayoutChange,
  onNavigate,
  onNotify,
}: WalletViewProps) {
  const [formTab, setFormTab] = useState<'card' | 'crypto'>('card');
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Card fields (PCI-safe metadata only — NEVER full card number, CVV, or expiry)
  const [cardBrand, setCardBrand] = useState<CardBrand>('Visa');
  const [cardHolder, setCardHolder] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [cardLabel, setCardLabel] = useState('');
  const [cardUsage, setCardUsage] = useState<PaymentMethodUsage>('both');
  const [cardDefaultBuy, setCardDefaultBuy] = useState(true);
  const [cardDefaultPayout, setCardDefaultPayout] = useState(true);

  // Crypto wallet fields (public receiving address only — NEVER seed phrase or private key)
  const [cryptoNetwork, setCryptoNetwork] = useState<CryptoNetwork>('USDT_TRC20');
  const [walletAddress, setWalletAddress] = useState('');
  const [cryptoLabel, setCryptoLabel] = useState('');
  const [cryptoUsage, setCryptoUsage] = useState<PaymentMethodUsage>('both');
  const [cryptoDefaultBuy, setCryptoDefaultBuy] = useState(false);
  const [cryptoDefaultPayout, setCryptoDefaultPayout] = useState(false);
  const [cryptoPublicCheckout, setCryptoPublicCheckout] = useState(false);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center space-y-5">
        <h1 className="font-display text-2xl font-semibold text-[#F1F5F9]">{t.wallet.title}</h1>
        <p className="text-sm text-[#94A3B8] leading-relaxed">{t.wallet.subtitle}</p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
          >
            {t.nav.register}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-6 py-2.5 text-sm font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.12] rounded-lg cursor-pointer"
          >
            {t.nav.signIn}
          </button>
        </div>
      </div>
    );
  }

  const clearDefaultsInFirestore = async (
    kind: 'buy' | 'payout',
    keepId: string
  ): Promise<PaymentMethodRecord[]> => {
    const updated: PaymentMethodRecord[] = [];
    for (const m of methods) {
      const flag = kind === 'buy' ? m.isDefaultBuy : m.isDefaultPayout;
      if (flag && m.id !== keepId) {
        const patch = kind === 'buy' ? { isDefaultBuy: false } : { isDefaultPayout: false };
        await updateDoc(doc(db, 'paymentMethods', m.id), { ...patch, updatedAt: serverTimestamp() });
        updated.push({ ...m, ...patch, updatedAt: new Date().toISOString() });
      } else {
        updated.push(m);
      }
    }
    return updated;
  };

  const syncPublicPayout = async (
    method: Pick<PaymentMethodRecord, 'cryptoNetwork' | 'walletAddress' | 'label'> | null
  ) => {
    const ref = doc(db, 'sellerPayouts', user.uid);
    if (method && method.cryptoNetwork && method.walletAddress) {
      await setDoc(ref, {
        sellerId: user.uid,
        cryptoNetwork: method.cryptoNetwork,
        walletAddress: method.walletAddress,
        label: method.label.slice(0, 80),
        updatedAt: serverTimestamp(),
      });
      onPublicPayoutChange({
        sellerId: user.uid,
        cryptoNetwork: method.cryptoNetwork,
        walletAddress: method.walletAddress,
        label: method.label,
        updatedAt: new Date().toISOString(),
      });
    } else {
      await deleteDoc(ref).catch(() => {});
      onPublicPayoutChange(null);
    }
  };

  const handleDetectEvmWallet = async () => {
    const eth = window.ethereum;
    if (!eth?.request) {
      onNotify('No browser EVM wallet extension detected. Paste your public address manually.');
      return;
    }
    try {
      const accounts = await eth.request({ method: 'eth_requestAccounts' });
      const addr = accounts?.[0];
      if (addr && isValidCryptoAddress('ETH_ERC20', addr)) {
        if (cryptoNetwork !== 'ETH_ERC20' && cryptoNetwork !== 'USDT_BEP20') {
          setCryptoNetwork('ETH_ERC20');
        }
        setWalletAddress(addr);
        if (!cryptoLabel.trim()) setCryptoLabel('Browser EVM Wallet');
        onNotify('Public EVM wallet address loaded.');
      } else {
        onNotify('Could not read a valid EVM address from browser wallet.');
      }
    } catch {
      onNotify('Wallet connection request was cancelled.');
    }
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedLast4 = cardLast4.replace(/\s+/g, '');
    if (looksLikeSensitiveSecret(cardLast4) || looksLikeSensitiveSecret(cardLabel)) {
      onNotify('Security safeguard: enter only the last 4 digits — never a full card number.');
      return;
    }
    if (!isValidCardLast4(cleanedLast4)) {
      onNotify('Enter exactly 4 digits for the card ending.');
      return;
    }

    setSaving(true);
    try {
      const methodId = `card_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const safeLabel = (cardLabel.trim() || `${cardBrand} •••• ${cleanedLast4}`).slice(0, 80);
      const safeHolder = cardHolder.trim().slice(0, 80);
      const effectiveBuy = cardUsage !== 'payout' && (cardDefaultBuy || !methods.some((m) => m.isDefaultBuy));
      const effectivePayout = cardUsage !== 'buy' && (cardDefaultPayout || !methods.some((m) => m.isDefaultPayout));

      let nextList = methods;
      if (effectiveBuy) nextList = await clearDefaultsInFirestore('buy', methodId);
      if (effectivePayout) {
        const tempMethods = nextList;
        nextList = [];
        for (const m of tempMethods) {
          if (m.isDefaultPayout && m.id !== methodId) {
            await updateDoc(doc(db, 'paymentMethods', m.id), { isDefaultPayout: false, updatedAt: serverTimestamp() });
            nextList.push({ ...m, isDefaultPayout: false });
          } else {
            nextList.push(m);
          }
        }
      }

      await setDoc(doc(db, 'paymentMethods', methodId), {
        userId: user.uid,
        type: 'card',
        label: safeLabel,
        usage: cardUsage,
        isDefaultBuy: effectiveBuy,
        isDefaultPayout: effectivePayout,
        cardBrand,
        cardHolder: safeHolder,
        cardLast4: cleanedLast4,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const nowIso = new Date().toISOString();
      const created: PaymentMethodRecord = {
        id: methodId,
        userId: user.uid,
        type: 'card',
        label: safeLabel,
        usage: cardUsage,
        isDefaultBuy: effectiveBuy,
        isDefaultPayout: effectivePayout,
        cardBrand,
        cardHolder: safeHolder,
        cardLast4: cleanedLast4,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      onMethodsChange([created, ...nextList]);
      setCardLast4('');
      setCardLabel('');
      setCardHolder('');
      onNotify('Bank card reference linked securely (last 4 digits only).');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'paymentMethods');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCrypto = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedAddr = walletAddress.trim();
    if (looksLikeSensitiveSecret(cleanedAddr)) {
      onNotify('Security safeguard: never enter a seed phrase, private key, or full card number.');
      return;
    }
    if (!isValidCryptoAddress(cryptoNetwork, cleanedAddr)) {
      onNotify(`Enter a valid public ${CRYPTO_NETWORK_LABELS[cryptoNetwork]} wallet address.`);
      return;
    }

    setSaving(true);
    try {
      const methodId = `crypto_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const safeLabel = (cryptoLabel.trim() || CRYPTO_NETWORK_LABELS[cryptoNetwork]).slice(0, 80);
      const effectiveBuy = cryptoUsage !== 'payout' && (cryptoDefaultBuy || !methods.some((m) => m.isDefaultBuy));
      const effectivePayout = cryptoUsage !== 'buy' && (cryptoDefaultPayout || !methods.some((m) => m.isDefaultPayout));
      const allowPublic = cryptoPublicCheckout && cryptoUsage !== 'buy';

      let nextList = methods;
      if (effectiveBuy) nextList = await clearDefaultsInFirestore('buy', methodId);
      if (effectivePayout) {
        const tempMethods = nextList;
        nextList = [];
        for (const m of tempMethods) {
          if (m.isDefaultPayout && m.id !== methodId) {
            await updateDoc(doc(db, 'paymentMethods', m.id), { isDefaultPayout: false, updatedAt: serverTimestamp() });
            nextList.push({ ...m, isDefaultPayout: false });
          } else {
            nextList.push(m);
          }
        }
      }
      if (allowPublic) {
        const temp = nextList;
        nextList = [];
        for (const m of temp) {
          if (m.isPublicForCheckout) {
            await updateDoc(doc(db, 'paymentMethods', m.id), { isPublicForCheckout: false, updatedAt: serverTimestamp() });
            nextList.push({ ...m, isPublicForCheckout: false });
          } else {
            nextList.push(m);
          }
        }
      }

      await setDoc(doc(db, 'paymentMethods', methodId), {
        userId: user.uid,
        type: 'crypto',
        label: safeLabel,
        usage: cryptoUsage,
        isDefaultBuy: effectiveBuy,
        isDefaultPayout: effectivePayout,
        cryptoNetwork,
        walletAddress: cleanedAddr,
        isPublicForCheckout: allowPublic,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (allowPublic) {
        await syncPublicPayout({ cryptoNetwork, walletAddress: cleanedAddr, label: safeLabel });
      }

      const nowIso = new Date().toISOString();
      const created: PaymentMethodRecord = {
        id: methodId,
        userId: user.uid,
        type: 'crypto',
        label: safeLabel,
        usage: cryptoUsage,
        isDefaultBuy: effectiveBuy,
        isDefaultPayout: effectivePayout,
        cryptoNetwork,
        walletAddress: cleanedAddr,
        isPublicForCheckout: allowPublic,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      onMethodsChange([created, ...nextList]);
      setWalletAddress('');
      setCryptoLabel('');
      onNotify('Public crypto wallet linked.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'paymentMethods');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (target: PaymentMethodRecord, kind: 'buy' | 'payout') => {
    try {
      const nextList = await clearDefaultsInFirestore(kind, target.id);
      const patch = kind === 'buy' ? { isDefaultBuy: true } : { isDefaultPayout: true };
      await updateDoc(doc(db, 'paymentMethods', target.id), { ...patch, updatedAt: serverTimestamp() });
      onMethodsChange(nextList.map((m) => (m.id === target.id ? { ...m, ...patch } : m)));
      onNotify(kind === 'buy' ? 'Default purchase method updated.' : 'Default payout method updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `paymentMethods/${target.id}`);
    }
  };

  const handleTogglePublicCrypto = async (target: PaymentMethodRecord) => {
    if (target.type !== 'crypto' || target.usage === 'buy') return;
    const enable = !target.isPublicForCheckout;
    try {
      const nextList: PaymentMethodRecord[] = [];
      for (const m of methods) {
        if (m.id === target.id) {
          await updateDoc(doc(db, 'paymentMethods', m.id), {
            isPublicForCheckout: enable,
            updatedAt: serverTimestamp(),
          });
          nextList.push({ ...m, isPublicForCheckout: enable });
        } else if (enable && m.isPublicForCheckout) {
          await updateDoc(doc(db, 'paymentMethods', m.id), {
            isPublicForCheckout: false,
            updatedAt: serverTimestamp(),
          });
          nextList.push({ ...m, isPublicForCheckout: false });
        } else {
          nextList.push(m);
        }
      }
      await syncPublicPayout(enable ? target : null);
      onMethodsChange(nextList);
      onNotify(
        enable
          ? 'Public crypto receiving address is now visible to buyers at checkout.'
          : 'Public crypto receiving address hidden from checkout.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `paymentMethods/${target.id}`);
    }
  };

  const handleDelete = async (target: PaymentMethodRecord) => {
    try {
      await deleteDoc(doc(db, 'paymentMethods', target.id));
      if (target.isPublicForCheckout) {
        await syncPublicPayout(null);
      }
      onMethodsChange(methods.filter((m) => m.id !== target.id));
      onNotify('Payment method removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `paymentMethods/${target.id}`);
    }
  };

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      onNotify('Copy failed — please select and copy manually.');
    }
  };

  const usageLabel = (u: PaymentMethodUsage) =>
    u === 'buy' ? t.wallet.usageBuy : u === 'payout' ? t.wallet.usagePayout : t.wallet.usageBoth;

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-12 space-y-8">
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9] tracking-tight">
          {t.wallet.title}
        </h1>
        <p className="text-sm text-[#94A3B8] mt-2 max-w-2xl">{t.wallet.subtitle}</p>
      </div>

      {/* Honest security & payment gateway disclosure */}
      <div className="p-4 rounded-xl bg-[#101218] border border-white/[0.1] flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#7DD3FC] shrink-0 mt-0.5" />
        <div className="text-xs text-[#94A3B8] leading-relaxed">
          <strong className="text-[#F1F5F9] block mb-1">
            {t.wallet.noticeTitle}
            {paymentsConfigured ? '' : ' · Test Mode'}
          </strong>
          {t.wallet.noticeBody}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Add Card or Crypto Wallet */}
        <section className="lg:col-span-6 vc-surface rounded-xl p-6 space-y-6">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#0E1116] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setFormTab('card')}
              className={`py-2.5 px-3 text-xs font-medium rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                formTab === 'card'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              {t.wallet.cardsTab}
            </button>
            <button
              type="button"
              onClick={() => setFormTab('crypto')}
              className={`py-2.5 px-3 text-xs font-medium rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                formTab === 'crypto'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              <Wallet className="w-4 h-4" />
              {t.wallet.cryptoTab}
            </button>
          </div>

          {formTab === 'card' ? (
            <form onSubmit={handleAddCard} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="card-brand" className="block text-xs text-[#94A3B8] mb-1.5">Card Brand</label>
                  <select
                    id="card-brand"
                    value={cardBrand}
                    onChange={(e) => setCardBrand(e.target.value as CardBrand)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                  >
                    {CARD_BRANDS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="card-last4" className="block text-xs text-[#94A3B8] mb-1.5">Last 4 Digits Only</label>
                  <input
                    id="card-last4"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                    placeholder="4242"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] font-mono"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="card-holder" className="block text-xs text-[#94A3B8] mb-1.5">Cardholder Name (optional)</label>
                <input
                  id="card-holder"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder="NAME SURNAME"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="card-label" className="block text-xs text-[#94A3B8] mb-1.5">Label (optional)</label>
                  <input
                    id="card-label"
                    value={cardLabel}
                    onChange={(e) => setCardLabel(e.target.value)}
                    placeholder="Personal Visa"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label htmlFor="card-usage" className="block text-xs text-[#94A3B8] mb-1.5">Purpose</label>
                  <select
                    id="card-usage"
                    value={cardUsage}
                    onChange={(e) => setCardUsage(e.target.value as PaymentMethodUsage)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                  >
                    <option value="both">{t.wallet.usageBoth}</option>
                    <option value="buy">{t.wallet.usageBuy}</option>
                    <option value="payout">{t.wallet.usagePayout}</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 text-xs text-[#94A3B8]">
                {cardUsage !== 'payout' && (
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cardDefaultBuy}
                      onChange={(e) => setCardDefaultBuy(e.target.checked)}
                      className="accent-[#7DD3FC]"
                    />
                    <span>{t.wallet.defaultBuy}</span>
                  </label>
                )}
                {cardUsage !== 'buy' && (
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cardDefaultPayout}
                      onChange={(e) => setCardDefaultPayout(e.target.checked)}
                      className="accent-[#7DD3FC]"
                    />
                    <span>{t.wallet.defaultPayout}</span>
                  </label>
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                {saving ? 'Saving...' : t.wallet.addCard}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAddCrypto} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="crypto-net" className="block text-xs text-[#94A3B8] mb-1.5">Network</label>
                  <select
                    id="crypto-net"
                    value={cryptoNetwork}
                    onChange={(e) => setCryptoNetwork(e.target.value as CryptoNetwork)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                  >
                    {CRYPTO_NETWORKS.map((net) => (
                      <option key={net} value={net}>{CRYPTO_NETWORK_LABELS[net]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="crypto-usage" className="block text-xs text-[#94A3B8] mb-1.5">Purpose</label>
                  <select
                    id="crypto-usage"
                    value={cryptoUsage}
                    onChange={(e) => setCryptoUsage(e.target.value as PaymentMethodUsage)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                  >
                    <option value="both">{t.wallet.usageBoth}</option>
                    <option value="buy">{t.wallet.usageBuy}</option>
                    <option value="payout">{t.wallet.usagePayout}</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="crypto-addr" className="block text-xs text-[#94A3B8]">Public Wallet Address</label>
                  <button
                    type="button"
                    onClick={() => void handleDetectEvmWallet()}
                    className="text-[11px] font-medium text-[#7DD3FC] hover:underline cursor-pointer"
                  >
                    {t.wallet.connectBrowser}
                  </button>
                </div>
                <input
                  id="crypto-addr"
                  required
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder={
                    cryptoNetwork === 'USDT_TRC20'
                      ? 'T...'
                      : cryptoNetwork === 'BTC'
                      ? 'bc1...'
                      : cryptoNetwork === 'TON'
                      ? 'EQ... or UQ...'
                      : cryptoNetwork === 'SOL'
                      ? 'Solana public address'
                      : '0x...'
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] font-mono"
                />
              </div>

              <div>
                <label htmlFor="crypto-label" className="block text-xs text-[#94A3B8] mb-1.5">Label (optional)</label>
                <input
                  id="crypto-label"
                  value={cryptoLabel}
                  onChange={(e) => setCryptoLabel(e.target.value)}
                  placeholder="Main Payout Wallet"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                />
              </div>

              <div className="space-y-2 text-xs text-[#94A3B8]">
                {cryptoUsage !== 'payout' && (
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cryptoDefaultBuy}
                      onChange={(e) => setCryptoDefaultBuy(e.target.checked)}
                      className="accent-[#7DD3FC]"
                    />
                    <span>{t.wallet.defaultBuy}</span>
                  </label>
                )}
                {cryptoUsage !== 'buy' && (
                  <>
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cryptoDefaultPayout}
                        onChange={(e) => setCryptoDefaultPayout(e.target.checked)}
                        className="accent-[#7DD3FC]"
                      />
                      <span>{t.wallet.defaultPayout}</span>
                    </label>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cryptoPublicCheckout}
                        onChange={(e) => setCryptoPublicCheckout(e.target.checked)}
                        className="mt-0.5 accent-[#7DD3FC]"
                      />
                      <span>{t.wallet.publicCheckout}</span>
                    </label>
                  </>
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                {saving ? 'Saving...' : t.wallet.addCrypto}
              </button>
            </form>
          )}
        </section>

        {/* Right: Saved Cards & Crypto Wallets */}
        <section className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
            {t.wallet.savedMethods} ({methods.length})
          </h2>

          {methods.length === 0 ? (
            <div className="vc-surface rounded-xl py-14 px-6 text-center text-sm text-[#94A3B8]">
              {t.wallet.emptyMethods}
            </div>
          ) : (
            <div className="space-y-3">
              {methods.map((m) => (
                <div key={m.id} className="vc-surface rounded-xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[#0E1116] border border-white/[0.08] flex items-center justify-center shrink-0">
                        {m.type === 'card' ? (
                          <CreditCard className="w-4 h-4 text-[#7DD3FC]" />
                        ) : (
                          <Wallet className="w-4 h-4 text-[#7DD3FC]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#F1F5F9] truncate">{m.label}</div>
                        <div className="font-mono text-xs text-[#94A3B8] mt-0.5 break-all">
                          {m.type === 'card'
                            ? `${m.cardBrand} •••• ${m.cardLast4}${m.cardHolder ? ` · ${m.cardHolder}` : ''}`
                            : `${m.cryptoNetwork ? CRYPTO_NETWORK_LABELS[m.cryptoNetwork] : 'Crypto'} · ${maskWalletAddress(m.walletAddress || '')}`}
                        </div>
                        <div className="text-[11px] text-[#94A3B8] mt-1">
                          {usageLabel(m.usage)}
                          {m.isDefaultBuy ? ` · ${t.wallet.defaultBuy}` : ''}
                          {m.isDefaultPayout ? ` · ${t.wallet.defaultPayout}` : ''}
                          {m.isPublicForCheckout ? ' · Public at checkout' : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {m.type === 'crypto' && m.walletAddress && (
                        <button
                          type="button"
                          onClick={() => void handleCopy(m.id, m.walletAddress || '')}
                          className="p-1.5 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                          aria-label="Copy wallet address"
                        >
                          {copiedId === m.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDelete(m)}
                        className="p-1.5 text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                        aria-label={`Remove ${m.label}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.06]">
                    {m.usage !== 'payout' && !m.isDefaultBuy && (
                      <button
                        type="button"
                        onClick={() => void handleSetDefault(m, 'buy')}
                        className="px-3 py-1.5 text-[11px] font-medium text-[#F1F5F9] bg-[#0E1116] border border-white/[0.1] rounded-md hover:border-white/25 cursor-pointer"
                      >
                        Set default buy
                      </button>
                    )}
                    {m.usage !== 'buy' && !m.isDefaultPayout && (
                      <button
                        type="button"
                        onClick={() => void handleSetDefault(m, 'payout')}
                        className="px-3 py-1.5 text-[11px] font-medium text-[#F1F5F9] bg-[#0E1116] border border-white/[0.1] rounded-md hover:border-white/25 cursor-pointer"
                      >
                        Set default payout
                      </button>
                    )}
                    {m.type === 'crypto' && m.usage !== 'buy' && (
                      <button
                        type="button"
                        onClick={() => void handleTogglePublicCrypto(m)}
                        className={`px-3 py-1.5 text-[11px] font-medium rounded-md border inline-flex items-center gap-1.5 cursor-pointer ${
                          m.isPublicForCheckout
                            ? 'bg-[#7DD3FC]/15 border-[#7DD3FC]/40 text-[#F1F5F9]'
                            : 'bg-[#0E1116] border-white/[0.1] text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {m.isPublicForCheckout ? 'Visible at checkout' : 'Show at checkout'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
