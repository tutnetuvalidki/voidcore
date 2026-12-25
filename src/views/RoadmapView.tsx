import { useMemo, useState } from 'react';
import { ChevronUp, Plus, Trash2, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { GROWTH_COPY } from '../data/growthI18n';
import { filterAndSortRoadmap } from '../utils/growthLogic';
import type { Language, RoadmapIdea, RoadmapStatus } from '../types';

interface RoadmapViewProps {
  language: Language;
  user: { uid: string; email: string | null } | null;
  isAdmin: boolean;
  ideas: RoadmapIdea[];
  onCreateIdea: (args: { title: string; description: string; category: string }) => Promise<void>;
  onToggleVote: (ideaId: string) => Promise<void>;
  onUpdateStatus: (ideaId: string, status: RoadmapStatus) => Promise<void>;
  onDeleteIdea: (ideaId: string) => Promise<void>;
  onRequireLogin: () => void;
}

const CATEGORIES: Array<{ value: RoadmapIdea['category']; label: Record<Language, string> }> = [
  { value: 'marketplace', label: { en: 'Marketplace', ru: 'Маркетплейс', ka: 'მარკეტპლეისი' } },
  { value: 'services', label: { en: 'Services', ru: 'Услуги', ka: 'სერვისები' } },
  { value: 'games', label: { en: 'Games', ru: 'Игры', ka: 'თამაშები' } },
  { value: 'nft', label: { en: '3D & NFT', ru: '3D и NFT', ka: '3D და NFT' } },
  { value: 'ui', label: { en: 'UI / UX', ru: 'Интерфейс', ka: 'ინტერფეისი' } },
  { value: 'core', label: { en: 'Core & Security', ru: 'Ядро и защита', ka: 'ბირთვი და უსაფრთხოება' } },
];

export function RoadmapView({
  language,
  user,
  isAdmin,
  ideas,
  onCreateIdea,
  onToggleVote,
  onUpdateStatus,
  onDeleteIdea,
  onRequireLogin,
}: RoadmapViewProps) {
  const c = GROWTH_COPY[language];
  const [filter, setFilter] = useState<'all' | RoadmapStatus>('all');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<RoadmapIdea['category']>('marketplace');
  const [submitting, setSubmitting] = useState(false);

  const visibleIdeas = useMemo(() => filterAndSortRoadmap(ideas, filter), [ideas, filter]);

  const counts = useMemo(
    () => ({
      all: ideas.length,
      planned: ideas.filter((i) => i.status === 'planned').length,
      in_progress: ideas.filter((i) => i.status === 'in_progress').length,
      done: ideas.filter((i) => i.status === 'done').length,
    }),
    [ideas]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!title.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      await onCreateIdea({
        title: title.trim(),
        description: description.trim(),
        category,
      });
      setTitle('');
      setDescription('');
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStatusBadge = (status: RoadmapStatus) => {
    if (status === 'done') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] bg-emerald-500/15 text-emerald-300 border-emerald-400/30">
          <CheckCircle2 className="w-3 h-3" />
          {c.roadmapDone}
        </span>
      );
    }
    if (status === 'in_progress') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] bg-amber-500/15 text-amber-300 border-amber-400/30">
          <Sparkles className="w-3 h-3" />
          {c.roadmapInProgress}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] bg-cyan-500/15 text-cyan-300 border-cyan-400/30">
        <Clock className="w-3 h-3" />
        {c.roadmapPlanned}
      </span>
    );
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 md:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9]">
            {c.roadmapTitle}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-2 max-w-2xl">{c.roadmapSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => (user ? setShowForm((v) => !v) : onRequireLogin())}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{c.roadmapNewIdea}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="vc-surface rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={c.roadmapIdeaTitle}
              maxLength={90}
              required
              className="md:col-span-2 px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as RoadmapIdea['category'])}
              aria-label={c.roadmapCategory}
              className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label[language]}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={c.roadmapIdeaDesc}
            rows={3}
            maxLength={500}
            required
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
            >
              {c.roadmapSubmit}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', `${c.roadmapAll} (${counts.all})`],
            ['planned', `${c.roadmapPlanned} (${counts.planned})`],
            ['in_progress', `${c.roadmapInProgress} (${counts.in_progress})`],
            ['done', `${c.roadmapDone} (${counts.done})`],
          ] as Array<['all' | RoadmapStatus, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-4 py-2 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
              filter === key
                ? 'bg-[#0284C7] text-white border-[#7DD3FC]'
                : 'bg-[#101218] text-[#94A3B8] border-white/[0.08] hover:text-[#F1F5F9]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {visibleIdeas.length === 0 ? (
        <div className="vc-surface rounded-2xl py-16 text-center text-sm text-[#94A3B8]">
          {c.roadmapEmpty}
        </div>
      ) : (
        <div className="space-y-3.5">
          {visibleIdeas.map((idea) => {
            const voted = Boolean(user && idea.voterIds.includes(user.uid));
            const canDelete = isAdmin || Boolean(user && idea.authorId === user.uid);
            const catLabel = CATEGORIES.find((x) => x.value === idea.category)?.label[language] || idea.category;

            return (
              <article
                key={idea.id}
                className="vc-surface rounded-2xl p-5 flex items-start gap-4 border border-white/[0.08]"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      onRequireLogin();
                      return;
                    }
                    void onToggleVote(idea.id);
                  }}
                  aria-label={voted ? c.roadmapVoted : c.roadmapVote}
                  className={`w-14 py-2.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 shrink-0 cursor-pointer transition-colors ${
                    voted
                      ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/60 text-[#ff8893]'
                      : 'bg-[#0E1116] border-white/[0.1] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-white/25'
                  }`}
                >
                  <ChevronUp className="w-4 h-4" />
                  <span className="font-mono text-xs font-semibold tabular-nums">{idea.votesCount}</span>
                </button>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-semibold text-[#F1F5F9]">{idea.title}</h2>
                    {renderStatusBadge(idea.status)}
                    <span className="px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-[11px] text-[#94A3B8]">
                      {catLabel}
                    </span>
                  </div>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">{idea.description}</p>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-[#94A3B8]">
                    <span>
                      {idea.authorName} · {idea.createdAt.slice(0, 10)}
                    </span>
                    <div className="flex items-center gap-2">
                      {isAdmin && (
                        <select
                          value={idea.status}
                          onChange={(e) => void onUpdateStatus(idea.id, e.target.value as RoadmapStatus)}
                          aria-label="Status"
                          className="px-2 py-1 text-[11px] bg-[#0E1116] border border-white/[0.12] rounded-md text-[#F1F5F9]"
                        >
                          <option value="planned">{c.roadmapPlanned}</option>
                          <option value="in_progress">{c.roadmapInProgress}</option>
                          <option value="done">{c.roadmapDone}</option>
                        </select>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void onDeleteIdea(idea.id)}
                          aria-label="Delete idea"
                          className="p-1 text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
