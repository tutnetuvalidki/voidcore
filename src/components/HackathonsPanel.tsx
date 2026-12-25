import { useMemo, useState } from 'react';
import { Trophy, Plus, Clock, ThumbsUp, Send, ExternalLink, Award } from 'lucide-react';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import { computeHackathonTimeRemaining } from '../utils/ecosystemLogic';
import type { DeveloperTeam, HackathonEvent, Language } from '../types';

interface HackathonsPanelProps {
  language: Language;
  user: { uid: string; email: string | null } | null;
  hackathons: HackathonEvent[];
  teams: DeveloperTeam[];
  onCreateHackathon: (args: {
    title: string;
    description: string;
    theme: string;
    prizeBadge: string;
    rewardXp: number;
    endsAt: string;
  }) => Promise<void>;
  onSubmitEntry: (
    hackathonId: string,
    args: { title: string; description: string; projectUrl: string; teamTag?: string }
  ) => Promise<void>;
  onVoteEntry: (hackathonId: string, submissionId: string) => Promise<void>;
  onRequireLogin: () => void;
}

export function HackathonsPanel({
  language,
  user,
  hackathons,
  teams,
  onCreateHackathon,
  onSubmitEntry,
  onVoteEntry,
  onRequireLogin,
}: HackathonsPanelProps) {
  const ec = ECOSYSTEM_COPY[language];
  const [showCreate, setShowCreate] = useState(false);
  const [submitForId, setSubmitForId] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [theme, setTheme] = useState('');
  const [description, setDescription] = useState('');
  const [prizeBadge, setPrizeBadge] = useState('');
  const [rewardXp, setRewardXp] = useState('500');
  const [daysOpen, setDaysOpen] = useState('14');

  const [entryTitle, setEntryTitle] = useState('');
  const [entryDesc, setEntryDesc] = useState('');
  const [entryUrl, setEntryUrl] = useState('https://github.com/');
  const [entryTeamTag, setEntryTeamTag] = useState('');

  const myTeams = useMemo(
    () => (user ? teams.filter((tm) => tm.memberIds.includes(user.uid)) : []),
    [teams, user]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (title.trim().length < 3 || description.trim().length < 5) return;
    setBusyKey('__create__');
    try {
      const endMs = Date.now() + Math.max(1, Number(daysOpen) || 14) * 86400 * 1000;
      await onCreateHackathon({
        title: title.trim(),
        theme: theme.trim() || 'Open Build',
        description: description.trim(),
        prizeBadge: prizeBadge.trim() || 'Sprint Winner Crest',
        rewardXp: Math.min(10000, Math.max(50, Number(rewardXp) || 500)),
        endsAt: new Date(endMs).toISOString(),
      });
      setTitle('');
      setTheme('');
      setDescription('');
      setPrizeBadge('');
      setShowCreate(false);
    } finally {
      setBusyKey(null);
    }
  };

  const handleSubmitEntry = async (e: React.FormEvent, hackathonId: string) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!entryTitle.trim() || !entryDesc.trim()) return;
    setBusyKey(`sub_${hackathonId}`);
    try {
      await onSubmitEntry(hackathonId, {
        title: entryTitle.trim(),
        description: entryDesc.trim(),
        projectUrl: entryUrl.trim().startsWith('https://') ? entryUrl.trim() : 'https://github.com/',
        teamTag: entryTeamTag || undefined,
      });
      setEntryTitle('');
      setEntryDesc('');
      setEntryUrl('https://github.com/');
      setEntryTeamTag('');
      setSubmitForId(null);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-mono text-[#94A3B8] uppercase tracking-wider">
          {ec.hackathonsTab} · {hackathons.length}
        </div>
        <button
          type="button"
          onClick={() => (user ? setShowCreate((v) => !v) : onRequireLogin())}
          className="px-4 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{ec.hackathonCreate}</span>
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="vc-surface rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={ec.hackathonsTitle}
              maxLength={120}
              required
              className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <input
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="Theme (e.g. CLI Tools, Shaders)"
              maxLength={80}
              className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Rules, goals, and judging criteria..."
            rows={2}
            maxLength={1000}
            required
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              value={prizeBadge}
              onChange={(e) => setPrizeBadge(e.target.value)}
              placeholder={ec.hackathonPrize}
              maxLength={80}
              className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <input
              type="number"
              min={50}
              max={10000}
              value={rewardXp}
              onChange={(e) => setRewardXp(e.target.value)}
              placeholder="XP"
              className="px-3.5 py-2.5 text-sm font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <input
              type="number"
              min={1}
              max={90}
              value={daysOpen}
              onChange={(e) => setDaysOpen(e.target.value)}
              placeholder="Days"
              className="px-3.5 py-2.5 text-sm font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busyKey === '__create__'}
              className="px-5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
            >
              {ec.hackathonCreate}
            </button>
          </div>
        </form>
      )}

      {hackathons.length === 0 ? (
        <div className="vc-surface rounded-2xl py-16 text-center text-sm text-[#94A3B8]">
          {ec.hackathonEmpty}
        </div>
      ) : (
        <div className="space-y-6">
          {hackathons.map((hack) => {
            const sortedSubs = [...hack.submissions].sort((a, b) => b.votesCount - a.votesCount);
            const remaining = computeHackathonTimeRemaining(hack.endsAt);
            return (
              <article key={hack.id} className="vc-surface rounded-2xl p-6 space-y-5 border border-white/[0.08]">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-[#7DD3FC]/20 text-[#7DD3FC] border border-[#7DD3FC]/30 uppercase">
                        {hack.status}
                      </span>
                      <span className="text-[#94A3B8]">{hack.theme}</span>
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Award className="w-3.5 h-3.5" />
                        {hack.prizeBadge} · +{hack.rewardXp} XP
                      </span>
                    </div>
                    <h3 className="font-display text-xl md:text-2xl font-semibold text-[#F1F5F9]">
                      {hack.title}
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">{hack.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="px-3.5 py-2 rounded-xl bg-[#0E1116] border border-white/[0.1] text-left">
                      <div className="text-[10px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#7DD3FC]" />
                        {ec.hackathonEndsIn}
                      </div>
                      <div className="font-mono text-sm font-semibold text-[#F1F5F9] tabular-nums">
                        {remaining}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => (user ? setSubmitForId(submitForId === hack.id ? null : hack.id) : onRequireLogin())}
                      className="px-4 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{ec.hackathonSubmitEntry}</span>
                    </button>
                  </div>
                </div>

                {submitForId === hack.id && (
                  <form
                    onSubmit={(e) => handleSubmitEntry(e, hack.id)}
                    className="rounded-xl p-4 bg-[#0E1116]/80 border border-white/[0.08] space-y-3"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <input
                        value={entryTitle}
                        onChange={(e) => setEntryTitle(e.target.value)}
                        placeholder="Project name"
                        maxLength={100}
                        required
                        className="px-3 py-2 text-sm bg-[#101218] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                      />
                      <input
                        value={entryUrl}
                        onChange={(e) => setEntryUrl(e.target.value)}
                        placeholder="https://github.com/..."
                        maxLength={240}
                        className="px-3 py-2 text-sm bg-[#101218] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                      />
                      <select
                        value={entryTeamTag}
                        onChange={(e) => setEntryTeamTag(e.target.value)}
                        className="px-3 py-2 text-sm bg-[#101218] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                      >
                        <option value="">Solo</option>
                        {myTeams.map((tm) => (
                          <option key={tm.id} value={tm.tag}>
                            [{tm.tag}] {tm.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      value={entryDesc}
                      onChange={(e) => setEntryDesc(e.target.value)}
                      placeholder="Short project summary..."
                      rows={2}
                      maxLength={400}
                      required
                      className="w-full px-3 py-2 text-sm bg-[#101218] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={busyKey === `sub_${hack.id}`}
                        className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        {ec.hackathonSubmitEntry}
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                  <div className="text-xs font-mono text-[#94A3B8] uppercase tracking-wider inline-flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {ec.hackathonSubmissions} ({sortedSubs.length})
                    </span>
                  </div>
                  {sortedSubs.length === 0 ? (
                    <p className="text-xs text-[#94A3B8]">—</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {sortedSubs.map((sub, idx) => {
                        const hasVoted = Boolean(user && sub.voterIds.includes(user.uid));
                        return (
                          <div
                            key={sub.id}
                            className="rounded-xl p-4 bg-[#0E1116]/70 border border-white/[0.08] flex flex-col gap-2"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono text-[11px] text-amber-300">#{idx + 1}</span>
                                  <h4 className="font-display text-sm font-semibold text-[#F1F5F9] truncate">
                                    {sub.title}
                                  </h4>
                                  {sub.teamTag && (
                                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-[#E6E9F0]">
                                      [{sub.teamTag}]
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[#94A3B8] mt-0.5">{sub.authorName}</div>
                              </div>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!user) {
                                    onRequireLogin();
                                    return;
                                  }
                                  await onVoteEntry(hack.id, sub.id);
                                }}
                                className={`px-2.5 py-1 rounded-lg text-xs font-mono inline-flex items-center gap-1 cursor-pointer border transition-colors shrink-0 ${
                                  hasVoted
                                    ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/50 text-[#7DD3FC]'
                                    : 'bg-[#101218] border-white/[0.1] text-[#E6E9F0] hover:border-white/25'
                                }`}
                              >
                                <ThumbsUp className="w-3 h-3" />
                                <span>{sub.votesCount}</span>
                              </button>
                            </div>
                            <p className="text-xs text-[#94A3B8] leading-relaxed">{sub.description}</p>
                            {sub.projectUrl && sub.projectUrl.startsWith('https://') && (
                              <a
                                href={sub.projectUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-[#7DD3FC] hover:underline mt-auto"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Project Link</span>
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
