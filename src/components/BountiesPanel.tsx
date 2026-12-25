import { useMemo, useState } from 'react';
import { Bug, CheckCircle2, Plus, Send, UserCheck, Coins, Sparkles } from 'lucide-react';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import { filterBounties } from '../utils/ecosystemLogic';
import type { BountyStatus, BountyTask, Language } from '../types';

interface BountiesPanelProps {
  language: Language;
  user: { uid: string; email: string | null } | null;
  isAdmin?: boolean;
  bounties: BountyTask[];
  onCreateBounty: (args: {
    title: string;
    description: string;
    category: BountyTask['category'];
    rewardUsd: number;
    rewardXp: number;
  }) => Promise<void>;
  onApplyBounty: (bountyId: string, args: { pitch: string; estimatedDays: number }) => Promise<void>;
  onAssignBounty: (bountyId: string, applicantId: string, applicantName: string) => Promise<void>;
  onCompleteBounty: (bountyId: string) => Promise<void>;
  onRequireLogin: () => void;
}

const CATEGORIES: Array<'all' | BountyTask['category']> = [
  'all',
  'bugfix',
  'feature',
  'security',
  'design',
  'docs',
  'plugin',
];

export function BountiesPanel({
  language,
  user,
  isAdmin = false,
  bounties,
  onCreateBounty,
  onApplyBounty,
  onAssignBounty,
  onCompleteBounty,
  onRequireLogin,
}: BountiesPanelProps) {
  const ec = ECOSYSTEM_COPY[language];
  const [statusFilter, setStatusFilter] = useState<'all' | BountyStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | BountyTask['category']>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [applyForId, setApplyForId] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<BountyTask['category']>('feature');
  const [rewardUsd, setRewardUsd] = useState('100');
  const [rewardXp, setRewardXp] = useState('250');

  const [pitch, setPitch] = useState('');
  const [estDays, setEstDays] = useState('3');

  const visibleBounties = useMemo(
    () => filterBounties(bounties, statusFilter, categoryFilter),
    [bounties, statusFilter, categoryFilter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (title.trim().length < 4 || description.trim().length < 6) return;
    setBusyKey('__create__');
    try {
      await onCreateBounty({
        title: title.trim(),
        description: description.trim(),
        category,
        rewardUsd: Math.max(0, Number(rewardUsd) || 0),
        rewardXp: Math.max(0, Number(rewardXp) || 0),
      });
      setTitle('');
      setDescription('');
      setShowCreate(false);
    } finally {
      setBusyKey(null);
    }
  };

  const handleApply = async (e: React.FormEvent, bountyId: string) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!pitch.trim()) return;
    setBusyKey(`apply_${bountyId}`);
    try {
      await onApplyBounty(bountyId, {
        pitch: pitch.trim(),
        estimatedDays: Math.max(1, Number(estDays) || 3),
      });
      setPitch('');
      setEstDays('3');
      setApplyForId(null);
    } finally {
      setBusyKey(null);
    }
  };

  const statusLabel = (s: BountyStatus) =>
    s === 'open' ? ec.bountyOpen : s === 'in_progress' ? ec.bountyInProgress : ec.bountyCompleted;

  const statusBadgeClass = (s: BountyStatus) =>
    s === 'open'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
      : s === 'in_progress'
        ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
        : 'bg-white/[0.06] text-[#94A3B8] border-white/[0.1]';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'open', 'in_progress', 'completed'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                statusFilter === s
                  ? 'bg-[#0284C7] border-[#7DD3FC] text-white'
                  : 'bg-[#101218] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {s === 'all' ? 'All' : statusLabel(s)}
            </button>
          ))}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | BountyTask['category'])}
            className="px-3 py-1.5 text-xs bg-[#101218] border border-white/[0.08] rounded-lg text-[#F1F5F9]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All categories' : c}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => (user ? setShowCreate((v) => !v) : onRequireLogin())}
          className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{ec.bountyCreate}</span>
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="vc-surface rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Bounty title"
              maxLength={140}
              required
              className="md:col-span-2 px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BountyTask['category'])}
              className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            >
              {CATEGORIES.filter((c) => c !== 'all').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Acceptance criteria and deliverables..."
            rows={2}
            maxLength={1200}
            required
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <input
              type="number"
              min={0}
              max={100000}
              value={rewardUsd}
              onChange={(e) => setRewardUsd(e.target.value)}
              placeholder="USD reward"
              className="px-3.5 py-2.5 text-sm font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <input
              type="number"
              min={0}
              max={10000}
              value={rewardXp}
              onChange={(e) => setRewardXp(e.target.value)}
              placeholder="XP reward"
              className="px-3.5 py-2.5 text-sm font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <button
              type="submit"
              disabled={busyKey === '__create__'}
              className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
            >
              {ec.bountyCreate}
            </button>
          </div>
        </form>
      )}

      {visibleBounties.length === 0 ? (
        <div className="vc-surface rounded-2xl py-16 text-center text-sm text-[#94A3B8]">
          {ec.bountyEmpty}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBounties.map((b) => {
            const isOwnerOrAdmin = Boolean(user && (b.authorId === user.uid || isAdmin));
            const alreadyApplied = Boolean(user && b.applications.some((a) => a.userId === user.uid));
            return (
              <article key={b.id} className="vc-surface rounded-2xl p-6 space-y-4 border border-white/[0.08]">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className={`px-2 py-0.5 rounded border uppercase ${statusBadgeClass(b.status)}`}>
                        {statusLabel(b.status)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#94A3B8]">
                        <Bug className="w-3 h-3" />
                        {b.category}
                      </span>
                      <span className="text-[#94A3B8]">by {b.authorName}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">{b.title}</h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">{b.description}</p>
                    {b.assigneeName && (
                      <div className="inline-flex items-center gap-1.5 text-xs text-amber-300 font-mono">
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>{b.assigneeName}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-3 shrink-0">
                    <div className="flex items-center gap-3 font-mono text-sm">
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold tabular-nums">
                        <Coins className="w-4 h-4" />
                        ${b.rewardUsd}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-300 font-semibold tabular-nums">
                        <Sparkles className="w-3.5 h-3.5" />
                        +{b.rewardXp} XP
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {b.status === 'open' && !alreadyApplied && (!user || b.authorId !== user.uid) && (
                        <button
                          type="button"
                          onClick={() => (user ? setApplyForId(applyForId === b.id ? null : b.id) : onRequireLogin())}
                          className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>{ec.bountyApply}</span>
                        </button>
                      )}
                      {isOwnerOrAdmin && b.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => onCompleteBounty(b.id)}
                          className="px-3.5 py-1.5 text-xs font-medium text-emerald-200 bg-emerald-500/15 border border-emerald-400/30 hover:bg-emerald-500/25 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{ec.bountyComplete}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {applyForId === b.id && (
                  <form
                    onSubmit={(e) => handleApply(e, b.id)}
                    className="rounded-xl p-4 bg-[#0E1116]/80 border border-white/[0.08] space-y-3"
                  >
                    <textarea
                      value={pitch}
                      onChange={(e) => setPitch(e.target.value)}
                      placeholder="Briefly describe your approach and timeline..."
                      rows={2}
                      maxLength={400}
                      required
                      className="w-full px-3 py-2 text-sm bg-[#101218] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={estDays}
                        onChange={(e) => setEstDays(e.target.value)}
                        className="w-28 px-3 py-1.5 text-xs font-mono bg-[#101218] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                      />
                      <button
                        type="submit"
                        disabled={busyKey === `apply_${b.id}`}
                        className="px-4 py-1.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        {ec.bountyApply}
                      </button>
                    </div>
                  </form>
                )}

                {b.applications.length > 0 && (
                  <div className="pt-3 border-t border-white/[0.06] space-y-2">
                    <div className="text-[11px] font-mono text-[#94A3B8] uppercase tracking-wider">
                      {ec.bountyApplications} ({b.applications.length})
                    </div>
                    {b.applications.map((app) => (
                      <div
                        key={app.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#0E1116]/70 border border-white/[0.06] text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#F1F5F9]">{app.userName}</span>
                          <span className="font-mono text-[#94A3B8] ml-2">~{app.estimatedDays}d</span>
                          <p className="text-[#94A3B8] mt-0.5">{app.pitch}</p>
                        </div>
                        {isOwnerOrAdmin && b.status === 'open' && (
                          <button
                            type="button"
                            onClick={() => onAssignBounty(b.id, app.userId, app.userName)}
                            className="px-3 py-1.5 text-[11px] font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-md cursor-pointer shrink-0"
                          >
                            {ec.bountyAssign}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
