import { useState } from 'react';
import { Laugh, ThumbsUp, Plus } from 'lucide-react';
import { JOKE_CATEGORIES, STARTER_JOKES } from '../data/jokesData';
import type { JokeCategory, JokeRecord, Language } from '../types';
import type { Translations } from '../i18n';

interface JokesSectionProps {
  t: Translations;
  language: Language;
  user: { uid: string; email: string | null } | null;
  liveJokes: JokeRecord[];
  onAddJoke: (category: JokeCategory, text: string) => Promise<void>;
  onLikeJoke: (joke: JokeRecord) => Promise<void>;
  onRequireLogin: () => void;
}

const CAT_LABELS: Record<JokeCategory, { en: string; ru: string; ka: string }> = {
  Programming: { en: 'Programming', ru: 'Программирование', ka: 'პროგრამირება' },
  Chess: { en: 'Chess', ru: 'Шахматы', ka: 'ჭადრაკი' },
  Minecraft: { en: 'Minecraft', ru: 'Майнкрафт', ka: 'მაინკრაფტი' },
  'Dev Life': { en: 'Dev Life', ru: 'Будни разработчика', ka: 'დეველოპერის ყოფა' },
};

export function JokesSection({
  t,
  language,
  user,
  liveJokes,
  onAddJoke,
  onLikeJoke,
  onRequireLogin,
}: JokesSectionProps) {
  const [catFilter, setCatFilter] = useState<'All' | JokeCategory>('All');
  const [showForm, setShowForm] = useState(false);
  const [newCat, setNewCat] = useState<JokeCategory>('Programming');
  const [newText, setNewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());

  const localizedStarter: JokeRecord[] = STARTER_JOKES.map((j) => ({
    id: j.id,
    category: j.category,
    text: language === 'ru' ? j.textRu : language === 'ka' ? j.textKa : j.text,
    authorId: j.authorId,
    authorName: j.authorName,
    likesCount: j.likesCount,
    createdAt: j.createdAt,
  }));

  const combined = [...liveJokes, ...localizedStarter];
  const filtered = combined.filter((j) => (catFilter === 'All' ? true : j.category === catFilter));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (newText.trim().length < 8) return;
    setSubmitting(true);
    try {
      await onAddJoke(newCat, newText.trim().slice(0, 600));
      setNewText('');
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (joke: JokeRecord) => {
    if (likedIds.has(joke.id)) return;
    setLikedIds((prev) => new Set(prev).add(joke.id));
    await onLikeJoke(joke);
  };

  return (
    <div className="space-y-6">
      <div className="vc-surface rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
            <Laugh className="w-3.5 h-3.5" />
            <span>{t.jokes.tabJokes}</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#F1F5F9] mt-1">{t.jokes.title}</h2>
          <p className="text-sm text-[#94A3B8] mt-1">{t.jokes.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => (user ? setShowForm((v) => !v) : onRequireLogin())}
          className="px-4 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.jokes.postJoke}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="vc-surface rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap gap-2">
            {JOKE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNewCat(c)}
                className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                  newCat === c
                    ? 'bg-[#0284C7] text-white border-[#7DD3FC]'
                    : 'bg-[#0E1116] text-[#94A3B8] border-white/[0.1]'
                }`}
              >
                {CAT_LABELS[c][language]}
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            required
            minLength={8}
            maxLength={600}
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder={t.jokes.jokePlaceholder}
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs text-[#94A3B8] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-medium text-white bg-[#0284C7] rounded-lg cursor-pointer disabled:opacity-60"
            >
              {submitting ? t.nft.sending : t.jokes.submitJoke}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {(['All', ...JOKE_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              catFilter === cat
                ? 'bg-[#151922] text-[#F1F5F9] border-[#7DD3FC]/50'
                : 'bg-[#101218] text-[#94A3B8] border-white/[0.08] hover:text-[#F1F5F9]'
            }`}
          >
            {cat === 'All' ? t.jokes.allCategories : CAT_LABELS[cat][language]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="vc-surface rounded-xl py-14 text-center text-sm text-[#94A3B8]">
          {t.jokes.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((joke) => {
            const liked = likedIds.has(joke.id);
            const displayCount = joke.likesCount + (liked && joke.id.startsWith('seed_') ? 1 : 0);
            return (
              <article
                key={joke.id}
                className="rounded-xl border border-white/[0.08] bg-[#101218] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                    <span className="font-mono uppercase tracking-wider text-[#7DD3FC]">
                      {CAT_LABELS[joke.category][language]}
                    </span>
                    <span>{joke.authorName}</span>
                  </div>
                  <p className="text-sm text-[#F1F5F9]/95 leading-relaxed whitespace-pre-line">
                    {joke.text}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => void handleLike(joke)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs border cursor-pointer transition-colors ${
                      liked
                        ? 'bg-[#7DD3FC]/15 border-[#7DD3FC]/40 text-[#7DD3FC]'
                        : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{displayCount}</span>
                  </button>
                  <span className="text-[11px] text-[#94A3B8]">{joke.createdAt.slice(0, 10)}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
