import { useMemo } from 'react';
import { Award, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { GROWTH_COPY } from '../data/growthI18n';
import {
  XP_PASS_REWARDS,
  calculateUserXp,
  getBestGameScoreForUser,
} from '../utils/growthLogic';
import type {
  Discussion,
  GameListing,
  GameScoreRecord,
  Language,
  NftGiftRecord,
  OrderRecord,
  PublicProfile,
} from '../types';

interface XpPassCardProps {
  language: Language;
  profile: PublicProfile | null;
  uid: string;
  orders: OrderRecord[];
  nftGifts: NftGiftRecord[];
  discussions: Discussion[];
  games: GameListing[];
  gameScores: GameScoreRecord[];
  referralsCount: number;
}

const TIER_LABELS: Record<Language, Record<string, string>> = {
  en: { recruit: 'Recruit', builder: 'Builder', architect: 'Architect', phantom: 'Phantom', apex: 'Apex' },
  ru: { recruit: 'Новичок', builder: 'Инженер', architect: 'Архитектор', phantom: 'Фантом', apex: 'Апекс' },
  ka: { recruit: 'ახალბედა', builder: 'ინჟინერი', architect: 'არქიტექტორი', phantom: 'ფანტომი', apex: 'აპექსი' },
};

export function XpPassCard({
  language,
  profile,
  uid,
  orders,
  nftGifts,
  discussions,
  games,
  gameScores,
  referralsCount,
}: XpPassCardProps) {
  const c = GROWTH_COPY[language];

  const xp = useMemo(() => {
    const ownedGiftsCount = nftGifts.filter((g) => g.recipientId === uid).length;
    const myGamesCount = games.filter((g) => g.creatorId === uid).length;
    const bestAnswersCount = discussions.filter((d) => d.authorId === uid && Boolean(d.solvedReplyId)).length;
    const bestGameScore = getBestGameScoreForUser(gameScores, uid);

    return calculateUserXp({
      reputation: profile?.reputation || 0,
      softwareCount: profile?.softwareCount || 0,
      publicationsCount: profile?.publicationsCount || 0,
      giftsCount: ownedGiftsCount,
      gamesCount: myGamesCount,
      ordersCount: orders.length,
      bestAnswersCount,
      referralsCount,
      bestGameScore,
    });
  }, [profile, uid, orders, nftGifts, discussions, games, gameScores, referralsCount]);

  return (
    <section className="vc-surface rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#7DD3FC]/15 border border-[#7DD3FC]/35 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-[#7DD3FC]" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{c.xpTitle}</h2>
            <div className="text-xs text-[#94A3B8] mt-0.5">
              {TIER_LABELS[language][xp.tierKey]} · {xp.totalXp} XP
            </div>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <div className="font-mono text-2xl font-semibold text-[#F1F5F9] tabular-nums">
            {c.xpLevel} {xp.level}
          </div>
          <div className="text-[11px] text-[#94A3B8] tabular-nums">
            {xp.nextLevelXp - xp.currentLevelXp} XP {c.xpNext}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="h-2.5 rounded-full bg-[#0E1116] border border-white/[0.08] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#0284C7] to-amber-400 transition-all duration-500"
            style={{ width: `${xp.progressPct}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] font-mono text-[#94A3B8] tabular-nums">
          <span>{xp.currentLevelXp} / {xp.nextLevelXp} XP</span>
          <span>{xp.progressPct}%</span>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="text-xs font-medium text-[#94A3B8] uppercase tracking-wider flex items-center gap-1.5">
          <Award className="w-3.5 h-3.5 text-amber-300" />
          <span>{c.xpRewardsTitle}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {XP_PASS_REWARDS.map((reward) => {
            const unlocked = xp.level >= reward.level;
            const label =
              language === 'ru' ? reward.labelRu : language === 'ka' ? reward.labelKa : reward.labelEn;
            return (
              <div
                key={reward.id}
                className={`rounded-xl border p-3 flex flex-col gap-1.5 ${
                  unlocked
                    ? 'bg-emerald-500/[0.07] border-emerald-400/30 text-[#F1F5F9]'
                    : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span>{c.xpLocked} {reward.level}</span>
                  {unlocked ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Lock className="w-3 h-3 opacity-70" />
                  )}
                </div>
                <div className="text-xs font-medium leading-snug">{label}</div>
                <div className={`text-[10px] ${unlocked ? 'text-emerald-300' : 'text-[#94A3B8]/70'}`}>
                  {unlocked ? c.xpUnlocked : reward.kind}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
