import { useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { SafeImage } from '../components/SafeImage';
import { CodeSnippetsPanel } from '../components/CodeSnippetsPanel';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import { PUBLICATION_TYPES, SOFTWARE_CATEGORIES, ARTICLE_COVER_IMAGE } from '../data/seedData';
import type { CodeSnippetRecord, Language, Publication, PublicationType, PageRoute, SnippetLanguage } from '../types';

interface ArticlesViewsProps {
  language?: Language;
  publications: Publication[];
  snippets?: CodeSnippetRecord[];
  selectedId?: string;
  user: { uid: string; email: string | null } | null;
  isAdmin?: boolean;
  displayName: string;
  onNavigate: (route: PageRoute, param?: string) => void;
  onAddPublication: (p: Publication) => void;
  onCreateSnippet?: (args: {
    title: string;
    description: string;
    language: SnippetLanguage;
    code: string;
    tags: string[];
  }) => Promise<void>;
  onToggleLikeSnippet?: (snippetId: string) => Promise<void>;
  onDeleteSnippet?: (snippetId: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ArticlesViews({
  language = 'en',
  publications,
  snippets = [],
  selectedId,
  user,
  isAdmin = false,
  displayName,
  onNavigate,
  onAddPublication,
  onCreateSnippet,
  onToggleLikeSnippet,
  onDeleteSnippet,
  onNotify,
}: ArticlesViewsProps) {
  const ec = ECOSYSTEM_COPY[language];
  const [sectionTab, setSectionTab] = useState<'articles' | 'snippets'>('articles');
  const [typeFilter, setTypeFilter] = useState('All');
  const [showEditor, setShowEditor] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  const [title, setTitle] = useState('');
  const [pubType, setPubType] = useState<PublicationType>('Technical Article');
  const [category, setCategory] = useState<string>('Developer Tools');
  const [content, setContent] = useState('');
  const [codeBlock, setCodeBlock] = useState('');
  const [tags, setTags] = useState('architecture, guide');
  const [status, setStatus] = useState<'draft' | 'published'>('published');
  const [saving, setSaving] = useState(false);

  const selected = selectedId ? publications.find((p) => p.id === selectedId) : null;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('login');
      return;
    }
    if (title.trim().length < 3 || content.trim().length < 10) {
      onNotify('Please provide a title and article body (minimum 10 characters).');
      return;
    }
    setSaving(true);
    try {
      const ref = await addDoc(collection(db, 'publications'), {
        title: title.trim().slice(0, 140),
        type: pubType,
        category,
        excerpt: content.trim().slice(0, 200),
        content: content.trim().slice(0, 12000),
        codeBlock: codeBlock.trim().slice(0, 6000),
        externalUrl: '',
        coverUrl: ARTICLE_COVER_IMAGE,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 10),
        status,
        authorId: user.uid,
        authorName: (displayName || 'Author').slice(0, 64),
        likesCount: 0,
        viewsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      onAddPublication({
        id: ref.id,
        title: title.trim(),
        type: pubType,
        category,
        excerpt: content.trim().slice(0, 200),
        content: content.trim(),
        codeBlock: codeBlock.trim(),
        externalUrl: '',
        coverUrl: ARTICLE_COVER_IMAGE,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        status,
        authorId: user.uid,
        authorName: displayName || 'Author',
        likesCount: 0,
        viewsCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setTitle('');
      setContent('');
      setCodeBlock('');
      setShowEditor(false);
      onNotify(status === 'draft' ? 'Draft saved privately.' : 'Publication published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'publications');
    } finally {
      setSaving(false);
    }
  };

  if (selected) {
    return (
      <article className="max-w-4xl mx-auto px-5 md:px-8 py-12 space-y-8">
        <button
          type="button"
          onClick={() => onNavigate('articles')}
          className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Publications
        </button>

        <div className="space-y-3">
          <div className="text-xs text-[#94A3B8]">
            {selected.type} · {selected.category} · {selected.authorName} · {selected.createdAt.slice(0, 10)}
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9] leading-tight">
            {selected.title}
          </h1>
        </div>

        <div className="aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#101218] border border-white/[0.08]">
          <SafeImage src={selected.coverUrl} alt={selected.title} className="w-full h-full object-cover" />
        </div>

        <div className="text-base text-[#F1F5F9]/90 leading-[1.8] whitespace-pre-line">
          {selected.content}
        </div>

        {selected.codeBlock && (
          <div>
            <h2 className="text-xs font-medium text-[#94A3B8] mb-2">Source Snippet</h2>
            <pre className="bg-[#101218] border border-white/[0.08] rounded-xl p-5 font-mono text-xs text-[#F1F5F9] overflow-x-auto leading-relaxed">
              <code>{selected.codeBlock}</code>
            </pre>
          </div>
        )}

        {selected.tags.length > 0 && (
          <div className="pt-6 border-t border-white/[0.08] text-xs text-[#94A3B8]">
            Tags: {selected.tags.join(' · ')}
          </div>
        )}
      </article>
    );
  }

  const visible = publications.filter(
    (p) => p.status === 'published' && (typeFilter === 'All' || p.type === typeFilter)
  );

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9]">
            {sectionTab === 'articles' ? 'Publications & Articles' : ec.snippetsTitle}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-2">
            {sectionTab === 'articles'
              ? 'Release notes, tutorials, source code essays, and technical logs.'
              : ec.snippetsSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          <div className="inline-flex p-1 rounded-lg bg-[#101218] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setSectionTab('articles')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
                sectionTab === 'articles' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {ec.articlesTab} ({publications.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('snippets')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
                sectionTab === 'snippets' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {ec.snippetsTab} ({snippets.length})
            </button>
          </div>
          {sectionTab === 'articles' && (
            <button
              type="button"
              onClick={() => (user ? setShowEditor((v) => !v) : onNavigate('login'))}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {showEditor ? 'Close Editor' : 'Write Publication'}
            </button>
          )}
        </div>
      </div>

      {sectionTab === 'snippets' ? (
        <CodeSnippetsPanel
          language={language}
          user={user}
          isAdmin={isAdmin}
          snippets={snippets}
          onCreateSnippet={async (args) => { await onCreateSnippet?.(args); }}
          onToggleLike={async (id) => { await onToggleLikeSnippet?.(id); }}
          onDeleteSnippet={async (id) => { await onDeleteSnippet?.(id); }}
          onRequireLogin={() => onNavigate('login')}
        />
      ) : (
      <>
      {showEditor && (
        <form onSubmit={handlePublish} className="vc-surface rounded-xl p-6 md:p-8 mb-10 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">Publication Editor</h2>
            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className="px-3.5 py-1.5 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.1] rounded-md cursor-pointer"
            >
              {previewMode ? 'Edit' : 'Preview'}
            </button>
          </div>

          {previewMode ? (
            <div className="p-6 rounded-lg bg-[#0E1116] border border-white/[0.08] space-y-4">
              <div className="text-xs text-[#94A3B8]">{pubType} · {category}</div>
              <h3 className="font-display text-2xl font-semibold text-[#F1F5F9]">{title || 'Untitled publication'}</h3>
              <p className="text-sm text-[#F1F5F9]/85 whitespace-pre-line">{content || 'Body preview will appear here.'}</p>
              {codeBlock && (
                <pre className="p-4 rounded-lg bg-[#101218] font-mono text-xs overflow-x-auto">{codeBlock}</pre>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Publication title"
                  aria-label="Publication title"
                  className="md:col-span-2 px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                />
                <select
                  value={pubType}
                  onChange={(e) => setPubType(e.target.value as PublicationType)}
                  aria-label="Publication type"
                  className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                >
                  {PUBLICATION_TYPES.map((pt) => (
                    <option key={pt} value={pt}>{pt}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Category"
                  className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                >
                  {SOFTWARE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="Tags (comma separated)"
                  aria-label="Tags"
                  className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                />
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
                  aria-label="Publish status"
                  className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                >
                  <option value="published">Publish Immediately</option>
                  <option value="draft">Save as Draft</option>
                </select>
              </div>
              <textarea
                required
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your technical article, devlog, or tutorial..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
              <textarea
                rows={4}
                value={codeBlock}
                onChange={(e) => setCodeBlock(e.target.value)}
                placeholder="Optional code block snippet..."
                className="w-full px-3.5 py-2.5 font-mono text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
          >
            {saving ? 'Saving...' : status === 'draft' ? 'Save Draft' : 'Publish'}
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-2 mb-8">
        {['All', ...PUBLICATION_TYPES].map((pt) => (
          <button
            key={pt}
            type="button"
            onClick={() => setTypeFilter(pt)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
              typeFilter === pt
                ? 'bg-[#151922] border-[#7DD3FC]/60 text-[#F1F5F9]'
                : 'bg-[#101218] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {pt}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visible.map((pub) => (
          <button
            key={pub.id}
            type="button"
            onClick={() => onNavigate('article-detail', pub.id)}
            className="vc-card rounded-xl overflow-hidden text-left flex flex-col cursor-pointer"
          >
            <div className="aspect-[16/9] w-full bg-[#101218] overflow-hidden border-b border-white/[0.06]">
              <SafeImage src={pub.coverUrl} alt={pub.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="text-xs text-[#94A3B8] mb-2">{pub.type} · {pub.authorName}</div>
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9] leading-snug">{pub.title}</h2>
              <p className="text-sm text-[#94A3B8] mt-2 line-clamp-3 flex-1">{pub.excerpt || pub.content}</p>
              <div className="text-xs text-[#94A3B8] mt-4 pt-3 border-t border-white/[0.06] tabular-nums">
                {pub.viewsCount} views · {pub.likesCount} likes
              </div>
            </div>
          </button>
        ))}
      </div>
      </>
      )}
    </div>
  );
}
