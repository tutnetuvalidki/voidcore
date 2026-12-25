import { Award, CheckCircle2, Sparkles } from 'lucide-react';
import { computeForumQuests, type DailyQuestProgress, type MemberRankInfo } from '../utils/forumLogic';
import type { ForumCopy } from '../data/forumI18n';

interface ForumSidebarWidgetsProps {
  copy: ForumCopy;
  rank: MemberRankInfo;
  todayProgress: DailyQuestProgress;
  claimedQuestIds: ReadonlySet<string>;
  signedIn: boolean;
  onClaimQuest: (questId: string, xpReward: number) => void;
}

export function ForumSidebarWidgets({
  copy,
  rank,
  todayProgress,
  claimedQuestIds,
  signedIn,
  onClaimQuest,
}: ForumSidebarWidgetsProps) {
  const quests = computeForumQuests(todayProgress, claimedQuestIds);

  return (
    <div className="space-y-4 pt-4">
      <div className="rounded-xl bg-[#101218] border border-white/[0.08] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F1F5F9]">
            <Award className="w-4 h-4" style={{ color: rank.accentHex }} />
            <span>{copy.rankCardTitle}</span>
          </div>
          <span
            className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08]"
            style={{ color: rank.accentHex }}
          >
            {copy.levelLabel(rank.level)}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-semibold text-[#F1F5F9]">{copy.ranks[rank.key]}</span>
          <span className="text-[11px] text-[#94A3B8] tabular-nums">
            {rank.level >= 5 ? copy.maxLevelLabel : copy.xpLabel(rank.xp, rank.nextThreshold)}
          </span>
        </div>

        <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(4, rank.progressPct))}%`, backgroundColor: rank.accentHex }}
          />
        </div>
      </div>

      <div className="rounded-xl bg-[#101218] border border-white/[0.08] p-4 space-y-3">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F1F5F9]">
          <Sparkles className="w-4 h-4 text-[#7DD3FC]" />
          <span>{copy.questsTitle}</span>
        </div>

        <ul className="space-y-2.5">
          {quests.map((q) => (
            <li key={q.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={q.claimed ? 'text-[#94A3B8] line-through' : 'text-[#E6E9F0]'}>
                  {copy.questLabels[q.id]}
                </span>
                <span className="text-[10px] font-mono text-[#ff9aa2] shrink-0">+{q.xpReward} XP</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1 rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${q.completed ? 'bg-emerald-400' : 'bg-[#0284C7]'}`}
                    style={{ width: `${Math.round((q.progress / q.target) * 100)}%` }}
                  />
                </div>
                {q.claimed ? (
                  <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300 shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    {copy.questClaimed}
                  </span>
                ) : q.completed && signedIn ? (
                  <button
                    type="button"
                    onClick={() => onClaimQuest(q.id, q.xpReward)}
                    className="px-2 py-0.5 text-[10px] font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded cursor-pointer shrink-0"
                  >
                    {copy.questClaim}
                  </button>
                ) : (
                  <span className="text-[10px] font-mono text-[#94A3B8] tabular-nums shrink-0">
                    {q.progress}/{q.target}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
