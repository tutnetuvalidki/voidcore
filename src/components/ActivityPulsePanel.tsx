import { useMemo, useState } from 'react';
import { Activity, Flame } from 'lucide-react';
import { WOW_COPY } from '../data/wowI18n';
import { buildActivityPulse } from '../utils/wowLogic';
import type {
  BountyTask,
  CodeSnippetRecord,
  Discussion,
  GameScoreRecord,
  HackathonEvent,
  Language,
  NftCraftLog,
  PageRoute,
} from '../types';

interface ActivityPulsePanelProps {
  language: Language;
  craftLogs: NftCraftLog[];
  hackathons: HackathonEvent[];
  bounties: BountyTask[];
  gameScores: GameScoreRecord[];
  snippets: CodeSnippetRecord[];
  discussions: Discussion[];
  onNavigate: (route: PageRoute) => void;
}

export function ActivityPulsePanel({
  language,
  craftLogs,
  hackathons,
  bounties,
  gameScores,
  snippets,
  discussions,
  onNavigate,
}: ActivityPulsePanelProps) {
  const wc = WOW_COPY[language];
  const [likedIds, setLikedIds] = useState<string[]>([]);

  const items = useMemo(
    () =>
      buildActivityPulse({
        craftLogs,
        hackathons,
        bounties,
        gameScores,
        snippets,
        discussions,
      }).slice(0, 8),
    [craftLogs, hackathons, bounties, gameScores, snippets, discussions]
  );

  const toggleReact = (id: string) => {
    setLikedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <section className="max-w-[1320px] mx-auto px-5 md:px-8 py-14">
      <div className="vc-surface rounded-2xl p-6 md:p-8 space-y-6 border border-white/[0.08]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F1F5F9] inline-flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0284C7] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#0284C7]" />
              </span>
              <Activity className="w-5 h-5 text-[#7DD3FC]" />
              <span>{wc.pulseTitle}</span>
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1">{wc.pulseSubtitle}</p>
          </div>
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">{wc.pulseEmpty}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {items.map((item) => {
              const reacted = likedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="px-4 py-3 rounded-xl bg-[#0E1116]/80 border border-white/[0.06] flex items-center justify-between gap-3 hover:border-white/[0.15] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => item.route && onNavigate(item.route)}
                    className="flex items-start gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <span
                      className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: item.colorHex }}
                    />
                    <div className="min-w-0 text-xs leading-relaxed">
                      <span className="font-semibold text-[#F1F5F9]">{item.actor}</span>{' '}
                      <span className="text-[#94A3B8]">{item.headline}</span>
                      <div className="font-mono text-[10px] text-[#94A3B8]/70 mt-0.5 uppercase">
                        {item.kind} · {item.timestamp.slice(0, 10)}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleReact(item.id)}
                    aria-label="React"
                    className={`p-1.5 rounded-lg border cursor-pointer shrink-0 transition-colors ${
                      reacted
                        ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/50 text-[#7DD3FC]'
                        : 'bg-[#101218] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
