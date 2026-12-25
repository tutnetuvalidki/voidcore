import { useMemo, useState } from 'react';
import { Code2, Copy, Check, Heart, Plus, Play, EyeOff, Search, Trash2 } from 'lucide-react';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import { buildSandboxSrcDoc, filterSnippets } from '../utils/ecosystemLogic';
import type { CodeSnippetRecord, Language, SnippetLanguage } from '../types';

interface CodeSnippetsPanelProps {
  language: Language;
  user: { uid: string; email: string | null } | null;
  isAdmin?: boolean;
  snippets: CodeSnippetRecord[];
  onCreateSnippet: (args: {
    title: string;
    description: string;
    language: SnippetLanguage;
    code: string;
    tags: string[];
  }) => Promise<void>;
  onToggleLike: (snippetId: string) => Promise<void>;
  onDeleteSnippet: (snippetId: string) => Promise<void>;
  onRequireLogin: () => void;
}

const LANGUAGES: Array<'all' | SnippetLanguage> = ['all', 'typescript', 'javascript', 'python', 'bash', 'css', 'html'];
const SANDBOX_LANGS: readonly SnippetLanguage[] = ['html', 'css', 'javascript'];

export function CodeSnippetsPanel({
  language,
  user,
  isAdmin = false,
  snippets,
  onCreateSnippet,
  onToggleLike,
  onDeleteSnippet,
  onRequireLogin,
}: CodeSnippetsPanelProps) {
  const ec = ECOSYSTEM_COPY[language];
  const [langFilter, setLangFilter] = useState<'all' | SnippetLanguage>('all');
  const [queryText, setQueryText] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [snippetLang, setSnippetLang] = useState<SnippetLanguage>('javascript');
  const [code, setCode] = useState('');
  const [tagsRaw, setTagsRaw] = useState('helper, ui');

  const visibleSnippets = useMemo(
    () => filterSnippets(snippets, langFilter, queryText),
    [snippets, langFilter, queryText]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!title.trim() || !code.trim()) return;
    setBusy(true);
    try {
      await onCreateSnippet({
        title: title.trim(),
        description: description.trim(),
        language: snippetLang,
        code: code.trim(),
        tags: tagsRaw
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 8),
      });
      setTitle('');
      setDescription('');
      setCode('');
      setShowCreate(false);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // clipboard fallback
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={ec.snippetSearchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#101218] border border-white/[0.08] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]"
            />
          </div>
          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as 'all' | SnippetLanguage)}
            className="px-3 py-2 text-xs font-mono bg-[#101218] border border-white/[0.08] rounded-lg text-[#F1F5F9]"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l === 'all' ? 'All languages' : l}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => (user ? setShowCreate((v) => !v) : onRequireLogin())}
          className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{ec.snippetCreate}</span>
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="vc-surface rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Snippet title"
              maxLength={120}
              required
              className="md:col-span-2 px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <select
              value={snippetLang}
              onChange={(e) => setSnippetLang(e.target.value as SnippetLanguage)}
              className="px-3.5 py-2.5 text-sm font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            >
              {LANGUAGES.filter((l) => l !== 'all').map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description..."
              maxLength={400}
              className="md:col-span-2 px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <input
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="tags, comma, separated"
              className="px-3.5 py-2.5 text-xs font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste code here..."
            rows={7}
            maxLength={8000}
            required
            className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
            >
              {ec.snippetCreate}
            </button>
          </div>
        </form>
      )}

      {visibleSnippets.length === 0 ? (
        <div className="vc-surface rounded-2xl py-16 text-center text-sm text-[#94A3B8]">
          {ec.snippetEmpty}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {visibleSnippets.map((snip) => {
            const canPreview = SANDBOX_LANGS.includes(snip.language);
            const isPreviewOpen = previewId === snip.id;
            const liked = Boolean(user && snip.likedBy.includes(user.uid));
            const canDelete = Boolean(user && (isAdmin || snip.authorId === user.uid));
            const srcDoc = isPreviewOpen ? buildSandboxSrcDoc(snip) : '';

            return (
              <article key={snip.id} className="vc-surface rounded-2xl overflow-hidden flex flex-col border border-white/[0.08]">
                <div className="p-5 space-y-3 border-b border-white/[0.06]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono mb-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0E1116] border border-white/[0.1] text-cyan-300 uppercase">
                          <Code2 className="w-3 h-3" />
                          {snip.language}
                        </span>
                        <span className="text-[#94A3B8]">{snip.authorName}</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#F1F5F9] truncate">{snip.title}</h3>
                      {snip.description && (
                        <p className="text-xs text-[#94A3B8] mt-1">{snip.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!user) {
                            onRequireLogin();
                            return;
                          }
                          await onToggleLike(snip.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono inline-flex items-center gap-1 cursor-pointer ${
                          liked
                            ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/50 text-[#7DD3FC]'
                            : 'bg-[#0E1116] border-white/[0.1] text-[#E6E9F0] hover:border-white/25'
                        }`}
                      >
                        <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
                        <span>{snip.likesCount}</span>
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteSnippet(snip.id)}
                          aria-label="Delete snippet"
                          className="p-1.5 text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {snip.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {snip.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded bg-white/[0.04] text-[10px] font-mono text-[#94A3B8]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <pre className="p-4 bg-[#0E1116] font-mono text-xs text-[#E6E9F0] overflow-x-auto max-h-64 leading-relaxed">
                  {snip.code}
                </pre>

                <div className="px-4 py-3 bg-[#0c0e14] border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(snip.id, snip.code)}
                      className="px-3 py-1.5 rounded-lg bg-[#151922] border border-white/[0.1] hover:border-white/25 text-xs text-[#F1F5F9] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedId === snip.id ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === snip.id ? ec.snippetCopied : ec.snippetCopy}</span>
                    </button>

                    {canPreview && (
                      <button
                        type="button"
                        onClick={() => setPreviewId(isPreviewOpen ? null : snip.id)}
                        className={`px-3 py-1.5 rounded-lg border text-xs inline-flex items-center gap-1.5 cursor-pointer ${
                          isPreviewOpen
                            ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/50 text-[#7DD3FC]'
                            : 'bg-[#151922] border-white/[0.1] text-[#E6E9F0] hover:border-white/25'
                        }`}
                      >
                        {isPreviewOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{isPreviewOpen ? ec.snippetHidePreview : ec.snippetPreview}</span>
                      </button>
                    )}
                  </div>
                </div>

                {isPreviewOpen && (
                  <div className="border-t border-white/[0.08] bg-[#0E1116] p-3">
                    <iframe
                      title={`Preview: ${snip.title}`}
                      sandbox="allow-scripts"
                      srcDoc={srcDoc}
                      className="w-full h-44 rounded-lg border border-white/[0.1] bg-[#0E1116]"
                    />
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
