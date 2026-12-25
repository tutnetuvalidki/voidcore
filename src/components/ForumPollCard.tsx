import { BarChart3, CheckCircle2 } from 'lucide-react';
import { computePollResults } from '../utils/forumLogic';
import type { ForumCopy } from '../data/forumI18n';
import type { DiscussionPoll } from '../types';

interface ForumPollCardProps {
  poll: DiscussionPoll;
  copy: ForumCopy;
  votedOptionId?: string | null;
  localDeltaOptionId?: string | null;
  disabled?: boolean;
  onVote: (optionId: string) => void;
}

export function ForumPollCard({
  poll,
  copy,
  votedOptionId,
  localDeltaOptionId,
  disabled = false,
  onVote,
}: ForumPollCardProps) {
  const results = computePollResults(poll, localDeltaOptionId);
  const hasVoted = Boolean(votedOptionId);

  return (
    <div className="rounded-xl bg-[#0E1116] border border-white/[0.1] p-4 md:p-5 space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#7DD3FC] font-medium">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{copy.pollHeading}</span>
          </div>
          <h3 className="text-sm md:text-base font-semibold text-[#F1F5F9]">{poll.question}</h3>
        </div>
        <span className="text-[11px] text-[#94A3B8] tabular-nums shrink-0">
          {copy.pollVotes(results.totalVotes)}
        </span>
      </div>

      <div className="space-y-2">
        {results.options.map((opt) => {
          const isPicked = votedOptionId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled || hasVoted || poll.closed}
              onClick={() => onVote(opt.id)}
              className={`relative w-full text-left rounded-lg border overflow-hidden transition-colors ${
                hasVoted || poll.closed ? 'cursor-default' : 'cursor-pointer hover:border-white/[0.24]'
              } ${
                isPicked
                  ? 'border-[#7DD3FC]/70 bg-[#7DD3FC]/10'
                  : 'border-white/[0.08] bg-[#101218]'
              }`}
            >
              {hasVoted && (
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                    isPicked ? 'bg-[#7DD3FC]/28' : 'bg-white/[0.06]'
                  }`}
                  style={{ width: `${opt.pct}%` }}
                />
              )}
              <div className="relative flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs md:text-sm">
                <span className="inline-flex items-center gap-2 text-[#F1F5F9]">
                  {isPicked && <CheckCircle2 className="w-3.5 h-3.5 text-[#7DD3FC] shrink-0" />}
                  <span>{opt.text}</span>
                </span>
                {hasVoted && (
                  <span className="text-xs font-mono text-[#D4D7DE] tabular-nums shrink-0">
                    {opt.pct}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
        <span>{hasVoted ? copy.pollVoted : copy.pollSignInToVote}</span>
      </div>
    </div>
  );
}
