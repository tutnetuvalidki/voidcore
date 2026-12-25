import { useState } from 'react';
import { Check, Copy, Link2, Users } from 'lucide-react';
import { GROWTH_COPY } from '../data/growthI18n';
import { generateReferralCode, normalizePromoCode } from '../utils/growthLogic';
import type { Language, PublicProfile } from '../types';

interface ReferralCardProps {
  language: Language;
  uid: string;
  profile: PublicProfile | null;
  developers: PublicProfile[];
  onApplyReferralCode: (code: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ReferralCard({
  language,
  uid,
  profile,
  developers,
  onApplyReferralCode,
  onNotify,
}: ReferralCardProps) {
  const c = GROWTH_COPY[language];
  const myCode = profile?.referralCode || generateReferralCode(uid, profile?.username);
  const invitedCount = developers.filter((d) => d.referredBy === myCode && d.uid !== uid).length;
  const bonusXp = invitedCount * 150;

  const baseUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'https://voidcore.app/';
  const inviteLink = `${baseUrl}?ref=${encodeURIComponent(myCode)}`;

  const [copied, setCopied] = useState(false);
  const [friendCode, setFriendCode] = useState('');
  const [applying, setApplying] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      onNotify(c.refCopied);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify(inviteLink);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizePromoCode(friendCode);
    if (!clean || clean === myCode) return;
    setApplying(true);
    try {
      await onApplyReferralCode(clean);
      setFriendCode('');
    } finally {
      setApplying(false);
    }
  };

  return (
    <section className="vc-surface rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
            <Link2 className="w-5 h-5 text-cyan-300" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{c.refTitle}</h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">{c.refSubtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-5 shrink-0">
          <div className="text-right">
            <div className="text-[10px] text-[#94A3B8] uppercase tracking-wider">{c.refInvitedCount}</div>
            <div className="font-mono text-xl font-semibold text-[#F1F5F9] tabular-nums inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-cyan-300" />
              {invitedCount}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-[#94A3B8] uppercase tracking-wider">{c.refBonusXp}</div>
            <div className="font-mono text-xl font-semibold text-emerald-300 tabular-nums">+{bonusXp}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-4 rounded-xl bg-[#0E1116] border border-white/[0.08] px-4 py-3">
          <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">{c.refCodeLabel}</div>
          <div className="font-mono text-base font-semibold text-[#F1F5F9] mt-1 tracking-wider">{myCode}</div>
        </div>
        <div className="md:col-span-8 rounded-xl bg-[#0E1116] border border-white/[0.08] px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">{c.refLinkLabel}</div>
            <div className="font-mono text-xs text-[#E6E9F0] truncate mt-1">{inviteLink}</div>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? c.refCopied : c.refCopy}</span>
          </button>
        </div>
      </div>

      {profile?.referredBy ? (
        <div className="text-xs text-emerald-300 font-mono">
          {c.refCodeLabel}: {profile.referredBy} ✓
        </div>
      ) : (
        <form onSubmit={handleApply} className="flex flex-col sm:flex-row gap-2.5">
          <input
            value={friendCode}
            onChange={(e) => setFriendCode(e.target.value.toUpperCase())}
            placeholder={c.refApplyPlaceholder}
            maxLength={24}
            className="flex-1 px-3.5 py-2 text-xs font-mono uppercase bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
          />
          <button
            type="submit"
            disabled={applying || !friendCode.trim()}
            className="px-4 py-2 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.12] hover:border-white/25 rounded-lg cursor-pointer disabled:opacity-50"
          >
            {c.refApplyBtn}
          </button>
        </form>
      )}
    </section>
  );
}
