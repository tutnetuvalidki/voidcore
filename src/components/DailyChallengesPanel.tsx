import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Code2, Copy, Crown, Flame, ShieldCheck, Swords, XCircle } from 'lucide-react';
import { PLATFORM_COPY } from '../data/platformI18n';
import { getTodayDateKey } from '../utils/forumLogic';
import { getDailyChallenges, type DailyChallengeItem } from '../utils/platformLogic';
import type { Language } from '../types';

interface DailyChallengesPanelProps {
  language: Language;
  userId?: string | null;
  onNotify: (msg: string) => void;
}

interface StoredChallengeState {
  dateKey: string;
  solvedIds: string[];
  streak: number;
  lastCompletedDate: string;
}

function getStorageKey(uid?: string | null): string {
  return `voidcore_daily_challenges_v1_${uid || 'guest'}`;
}

export function DailyChallengesPanel({ language, userId, onNotify }: DailyChallengesPanelProps) {
  const c = PLATFORM_COPY[language];
  const todayKey = getTodayDateKey();
  const challenges = useMemo(() => getDailyChallenges(todayKey), [todayKey]);

  const [state, setState] = useState<StoredChallengeState>(() => {
    try {
      const raw = localStorage.getItem(getStorageKey(userId));
      if (raw) {
        const parsed = JSON.parse(raw) as StoredChallengeState;
        return {
          dateKey: todayKey,
          solvedIds: parsed.dateKey === todayKey && Array.isArray(parsed.solvedIds) ? parsed.solvedIds : [],
          streak: Number.isFinite(parsed.streak) ? parsed.streak : 0,
          lastCompletedDate: parsed.lastCompletedDate || '',
        };
      }
    } catch {
      // Ignore storage error
    }
    return { dateKey: todayKey, solvedIds: [], streak: 0, lastCompletedDate: '' };
  });

  const [wrongChoice, setWrongChoice] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(getStorageKey(userId));
      if (raw) {
        const parsed = JSON.parse(raw) as StoredChallengeState;
        setState({
          dateKey: todayKey,
          solvedIds: parsed.dateKey === todayKey && Array.isArray(parsed.solvedIds) ? parsed.solvedIds : [],
          streak: Number.isFinite(parsed.streak) ? parsed.streak : 0,
          lastCompletedDate: parsed.lastCompletedDate || '',
        });
      }
    } catch {
      // Ignore
    }
  }, [userId, todayKey]);

  const handleAnswer = (item: DailyChallengeItem, optionIdx: number) => {
    if (state.solvedIds.includes(item.id)) return;
    if (optionIdx !== item.correctIndex) {
      setWrongChoice((prev) => ({ ...prev, [item.id]: optionIdx }));
      onNotify(c.challengeWrong);
      return;
    }

    const nextSolved = [...state.solvedIds, item.id];
    const earnedStreak = state.lastCompletedDate !== todayKey;
    const nextState: StoredChallengeState = {
      dateKey: todayKey,
      solvedIds: nextSolved,
      streak: earnedStreak ? state.streak + 1 : state.streak,
      lastCompletedDate: todayKey,
    };
    setState(nextState);
    try {
      localStorage.setItem(getStorageKey(userId), JSON.stringify(nextState));
    } catch {
      // Ignore
    }
    setWrongChoice((prev) => {
      const copy = { ...prev };
      delete copy[item.id];
      return copy;
    });
    onNotify(`${c.challengeSolved} (+${item.xpReward} XP)`);
  };

  const handleCopyDuel = async (item: DailyChallengeItem) => {
    const base = `${window.location.origin}${window.location.pathname}#games?duel=${encodeURIComponent(item.id)}&day=${encodeURIComponent(todayKey)}`;
    try {
      await navigator.clipboard.writeText(base);
    } catch {
      // Clipboard fallback ignored
    }
    setCopiedId(item.id);
    onNotify(c.challengeDuelCopied);
    window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
  };

  const getTitle = (it: DailyChallengeItem) =>
    language === 'ru' ? it.titleRu : language === 'ka' ? it.titleKa : it.titleEn;
  const getPrompt = (it: DailyChallengeItem) =>
    language === 'ru' ? it.promptRu : language === 'ka' ? it.promptKa : it.promptEn;
  const getExplanation = (it: DailyChallengeItem) =>
    language === 'ru' ? it.explanationRu : language === 'ka' ? it.explanationKa : it.explanationEn;

  const kindIcon = (kind: DailyChallengeItem['kind']) => {
    if (kind === 'chess') return <Crown className="w-3.5 h-3.5 text-amber-300" />;
    if (kind === 'security') return <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />;
    return <Code2 className="w-3.5 h-3.5 text-sky-300" />;
  };

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#101218] p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
            <Swords className="w-3.5 h-3.5" />
            <span>{todayKey}</span>
          </div>
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">
            {c.challengesTitle}
          </h2>
          <p className="text-xs text-[#94A3B8] max-w-2xl">{c.challengesSubtitle}</p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0E1116] border border-amber-400/25 text-amber-300 font-mono text-xs self-start sm:self-auto shrink-0">
          <Flame className="w-4 h-4" />
          <span>{c.streakLabel(state.streak)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {challenges.map((item) => {
          const solved = state.solvedIds.includes(item.id);
          const wrongIdx = wrongChoice[item.id];
          return (
            <article
              key={item.id}
              className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                solved
                  ? 'border-emerald-400/35 bg-emerald-500/[0.04]'
                  : 'border-white/[0.08] bg-[#0E1116]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="inline-flex items-center gap-1.5 text-[#E6E9F0]">
                    {kindIcon(item.kind)}
                    {c.challengeKinds[item.kind]}
                  </span>
                  <span className="text-emerald-300">+{item.xpReward} XP</span>
                </div>

                <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                  {getTitle(item)}
                </h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{getPrompt(item)}</p>

                {item.snippet && (
                  <pre className="p-2.5 rounded-lg bg-[#101218] border border-white/[0.08] text-[11px] font-mono text-sky-200 overflow-x-auto">
                    {item.snippet}
                  </pre>
                )}

                <div className="space-y-1.5 pt-1">
                  {item.options.map((opt, idx) => {
                    const isCorrectOpt = solved && idx === item.correctIndex;
                    const isWrongOpt = !solved && wrongIdx === idx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={solved}
                        onClick={() => handleAnswer(item, idx)}
                        className={`w-full px-3 py-2 rounded-lg border text-left text-xs font-mono transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${
                          isCorrectOpt
                            ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
                            : isWrongOpt
                              ? 'bg-[#7DD3FC]/15 border-[#7DD3FC]/45 text-[#ff9aa2]'
                              : 'bg-[#101218] border-white/[0.08] text-[#E6E9F0] hover:border-white/25'
                        }`}
                      >
                        <span className="truncate">{opt}</span>
                        {isCorrectOpt && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        {isWrongOpt && <XCircle className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {solved && (
                  <p className="text-[11px] text-emerald-300/90 leading-relaxed pt-1">
                    {getExplanation(item)}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleCopyDuel(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#151922] border border-white/[0.08] text-[11px] text-[#E6E9F0] hover:border-white/25 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedId === item.id ? c.challengeDuelCopied : c.challengeCopyDuel}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
