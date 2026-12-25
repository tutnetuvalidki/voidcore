import { Flame, Gamepad2, Heart, Laugh, MessageSquare, ThumbsUp, TrendingUp } from 'lucide-react';
import { PLATFORM_COPY } from '../data/platformI18n';
import {
  computeWeeklyTrendingGames,
  computeWeeklyTrendingJokes,
  computeWeeklyTrendingTopics,
} from '../utils/platformLogic';
import type { Discussion, GameListing, JokeRecord, Language, PageRoute } from '../types';

interface ForumTrendingDigestProps {
  language: Language;
  discussions: Discussion[];
  jokes: JokeRecord[];
  games: GameListing[];
  onNavigate: (route: PageRoute, param?: string) => void;
  onOpenJokes: () => void;
}

export function ForumTrendingDigest({
  language,
  discussions,
  jokes,
  games,
  onNavigate,
  onOpenJokes,
}: ForumTrendingDigestProps) {
  const c = PLATFORM_COPY[language];
  const topTopics = computeWeeklyTrendingTopics(discussions, 5);
  const topJokes = computeWeeklyTrendingJokes(jokes, 4);
  const topGames = computeWeeklyTrendingGames(games, 4);

  return (
    <div className="space-y-6">
      <div className="vc-surface rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{c.tabTrending}</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#F1F5F9] mt-1">
            {c.trendingTitle}
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">{c.trendingSubtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Trending Discussions */}
        <section className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#101218] p-5 space-y-4">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
            <Flame className="w-4 h-4 text-[#7DD3FC]" />
            <span>{c.trendingTopics}</span>
          </div>

          <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0E1116] overflow-hidden">
            {topTopics.map((topic, idx) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => onNavigate('discussion-detail', topic.id)}
                className="w-full p-4 text-left hover:bg-white/[0.03] transition-colors flex items-start gap-3 cursor-pointer"
              >
                <span className="font-mono text-xs text-[#7DD3FC] font-semibold mt-0.5 shrink-0">
                  #{idx + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-sm font-semibold text-[#F1F5F9] line-clamp-1">
                    {topic.title}
                  </div>
                  <div className="text-[11px] text-[#94A3B8] flex flex-wrap items-center gap-3 tabular-nums">
                    <span>{topic.authorName}</span>
                    <span className="inline-flex items-center gap-1">
                      <ThumbsUp className="w-3 h-3" />
                      {topic.likesCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      {topic.repliesCount}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Right Column: Jokes + Games */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-white/[0.08] bg-[#101218] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
                <Laugh className="w-4 h-4 text-amber-300" />
                <span>{c.trendingJokes}</span>
              </div>
              <button
                type="button"
                onClick={onOpenJokes}
                className="text-xs text-[#7DD3FC] hover:underline cursor-pointer"
              >
                →
              </button>
            </div>
            <div className="space-y-2.5">
              {topJokes.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">—</p>
              ) : (
                topJokes.map((j) => (
                  <div
                    key={j.id}
                    className="p-3.5 rounded-xl bg-[#0E1116] border border-white/[0.06] space-y-2"
                  >
                    <p className="text-xs text-[#E6E9F0] leading-relaxed line-clamp-3">{j.text}</p>
                    <div className="flex items-center justify-between text-[11px] text-[#94A3B8] tabular-nums">
                      <span>{j.authorName}</span>
                      <span className="inline-flex items-center gap-1 text-[#7DD3FC]">
                        <Heart className="w-3 h-3" />
                        {j.likesCount}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#101218] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
                <Gamepad2 className="w-4 h-4 text-emerald-300" />
                <span>{c.trendingGames}</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="text-xs text-[#7DD3FC] hover:underline cursor-pointer"
              >
                →
              </button>
            </div>
            <div className="space-y-2">
              {topGames.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">—</p>
              ) : (
                topGames.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onNavigate('games')}
                    className="w-full p-3 rounded-xl bg-[#0E1116] border border-white/[0.06] hover:border-white/20 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F1F5F9] truncate">{g.title}</div>
                      <div className="text-[11px] text-[#94A3B8] truncate">{g.creatorName}</div>
                    </div>
                    <div className="font-mono text-[11px] text-[#94A3B8] shrink-0 tabular-nums">
                      {g.playsCount} · {g.likesCount} ♥
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
