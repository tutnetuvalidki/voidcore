import { useState } from 'react';
import { Award, Medal, Trophy } from 'lucide-react';
import { PLATFORM_COPY } from '../data/platformI18n';
import {
  getCurrentSeasonKey,
  rankLeaderboardEntries,
} from '../utils/platformLogic';
import type { GameScoreRecord, Language, MiniGameId, PageRoute } from '../types';

interface GameLeaderboardCardProps {
  language: Language;
  scores: GameScoreRecord[];
  currentUid?: string;
  onNavigate: (route: PageRoute, param?: string) => void;
}

const GAME_TABS: ReadonlyArray<{ id: MiniGameId; label: Record<Language, string> }> = [
  { id: 'snake', label: { en: 'VOID Snake', ru: 'VOID Snake', ka: 'VOID Snake' } },
  { id: 'reflex', label: { en: 'Pulse Reflex', ru: 'Реакция', ka: 'რეაქცია' } },
  { id: 'memory', label: { en: 'Hex Memory', ru: 'Память', ka: 'მეხსიერება' } },
];

export function GameLeaderboardCard({
  language,
  scores,
  currentUid,
  onNavigate,
}: GameLeaderboardCardProps) {
  const c = PLATFORM_COPY[language];
  const seasonKey = getCurrentSeasonKey();
  const [selectedGame, setSelectedGame] = useState<MiniGameId>('snake');

  const ranked = rankLeaderboardEntries(scores, selectedGame, seasonKey, 10);

  const unitLabel = (gameId: MiniGameId) => {
    if (gameId === 'reflex') return c.scoreUnitHits;
    if (gameId === 'memory') return c.scoreUnitMoves;
    return c.scoreUnitPoints;
  };

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#101218] p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300">
            <Trophy className="w-3.5 h-3.5" />
            <span>{c.tournamentBadge} · {c.seasonLabel} {seasonKey}</span>
          </div>
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">
            {c.leaderboardTitle}
          </h2>
          <p className="text-xs text-[#94A3B8] max-w-xl">{c.tournamentHint}</p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-[#0E1116] border border-white/[0.08] self-start md:self-auto">
          {GAME_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedGame(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                selectedGame === tab.id
                  ? 'bg-[#0284C7] text-white'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {tab.label[language]}
            </button>
          ))}
        </div>
      </div>

      {ranked.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#0E1116]/70 py-10 px-4 text-center text-xs text-[#94A3B8]">
          {c.noScoresYet}
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0E1116] overflow-hidden">
          {ranked.map((entry) => {
            const isMe = Boolean(currentUid && entry.userId === currentUid);
            const medalClass =
              entry.badgeKey === 'gold'
                ? 'text-amber-300 bg-amber-500/15 border-amber-400/35'
                : entry.badgeKey === 'silver'
                  ? 'text-slate-200 bg-slate-400/15 border-slate-300/35'
                  : entry.badgeKey === 'bronze'
                    ? 'text-orange-300 bg-orange-500/15 border-orange-400/35'
                    : 'text-[#94A3B8] bg-white/[0.03] border-white/[0.08]';
            return (
              <div
                key={entry.id}
                className={`px-4 py-3 flex items-center justify-between gap-3 ${
                  isMe ? 'bg-[#7DD3FC]/10' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg border font-mono text-xs font-semibold inline-flex items-center justify-center shrink-0 ${medalClass}`}
                  >
                    {entry.rank <= 3 ? (
                      <Medal className="w-3.5 h-3.5" />
                    ) : (
                      entry.rank
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('developer-profile', entry.userId)}
                    className="text-sm font-medium text-[#F1F5F9] hover:underline truncate cursor-pointer text-left"
                  >
                    {entry.userName}
                  </button>
                </div>

                <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                  {entry.rewardXp > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/12 border border-emerald-400/25 text-emerald-300 text-[11px]">
                      <Award className="w-3 h-3" />
                      {c.rankReward(entry.rewardXp)}
                    </span>
                  )}
                  <span className="text-[#F1F5F9] font-semibold tabular-nums">
                    {entry.score} {unitLabel(selectedGame)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
