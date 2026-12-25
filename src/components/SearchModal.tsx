import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, ArrowRight } from 'lucide-react';
import type { SoftwareProduct, Publication, Discussion, PublicProfile, PageRoute } from '../types';
import { sanitizeSearchQuery } from '../utils/voidcoreLogic';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  software: SoftwareProduct[];
  publications: Publication[];
  discussions: Discussion[];
  developers: PublicProfile[];
  onNavigate: (route: PageRoute, param?: string) => void;
}

const HISTORY_KEY = 'voidcore_search_history_v1';

export function SearchModal({
  open,
  onClose,
  software,
  publications,
  discussions,
  developers,
  onNavigate,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      if (Array.isArray(saved)) setHistory(saved.slice(0, 5));
    } catch {
      // Ignore storage error
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const q = sanitizeSearchQuery(query).toLowerCase();

  const saveHistory = (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    const next = [clean, ...history.filter((h) => h.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const matchedSoftware = q
    ? software.filter((s) => `${s.title} ${s.category} ${s.shortDescription} ${s.tags.join(' ')}`.toLowerCase().includes(q)).slice(0, 4)
    : software.slice(0, 3);
  const matchedPubs = q
    ? publications.filter((p) => `${p.title} ${p.type} ${p.excerpt}`.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchedTopics = q
    ? discussions.filter((d) => `${d.title} ${d.section} ${d.body}`.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchedDevs = q
    ? developers.filter((d) => `${d.displayName} ${d.username} ${d.bio}`.toLowerCase().includes(q)).slice(0, 3)
    : [];

  const totalMatches = matchedSoftware.length + matchedPubs.length + matchedTopics.length + matchedDevs.length;

  const jump = (route: PageRoute, param?: string) => {
    saveHistory(query);
    onNavigate(route, param);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-[#050505]/78 backdrop-blur-md flex items-start justify-center pt-[10vh] px-4"
          role="dialog"
          aria-label="Global search"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl bg-[#0E1116]/96 backdrop-blur-2xl border border-white/[0.12] rounded-2xl shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.08]">
              <Search className="w-4 h-4 text-[#7DD3FC] shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search software, developers, articles, or discussions..."
                className="flex-1 bg-transparent text-sm text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus-visible:shadow-none focus-visible:border-transparent"
              />
              <kbd className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-mono text-[#94A3B8] border border-white/[0.1] rounded bg-[#171D28]">
                ESC
              </kbd>
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer transition-colors"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
              {!q && history.length > 0 && (
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-2 px-1">Recent Searches</div>
                  <div className="flex flex-wrap gap-2">
                    {history.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="px-3 py-1.5 text-xs text-[#F1F5F9] bg-[#171D28] border border-white/[0.08] rounded-lg hover:border-[#7DD3FC]/50 cursor-pointer transition-colors"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {totalMatches === 0 && (
                <div className="py-12 text-center">
                  <p className="text-sm font-display font-medium text-[#F1F5F9]">No results found</p>
                  <p className="text-xs text-[#94A3B8] mt-1">Try another keyword or browse the Marketplace directly.</p>
                </div>
              )}

              {matchedSoftware.length > 0 && (
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-2 px-1">
                    {q ? 'Software' : 'Featured Software'}
                  </div>
                  <div className="space-y-1">
                    {matchedSoftware.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => jump('software-detail', item.id)}
                        className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl hover:bg-white/[0.05] text-left cursor-pointer transition-colors group"
                      >
                        <div>
                          <div className="text-sm font-medium text-[#F1F5F9]">{item.title}</div>
                          <div className="text-xs text-[#94A3B8]">{item.category} · v{item.version}</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#7DD3FC] group-hover:translate-x-0.5 transition-all" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedPubs.length > 0 && (
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-2 px-1">Publications</div>
                  <div className="space-y-1">
                    {matchedPubs.map((pub) => (
                      <button
                        key={pub.id}
                        type="button"
                        onClick={() => jump('article-detail', pub.id)}
                        className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl hover:bg-white/[0.05] text-left cursor-pointer transition-colors group"
                      >
                        <div>
                          <div className="text-sm font-medium text-[#F1F5F9]">{pub.title}</div>
                          <div className="text-xs text-[#94A3B8]">{pub.type} · {pub.authorName}</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#7DD3FC] group-hover:translate-x-0.5 transition-all" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedTopics.length > 0 && (
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-2 px-1">Discussions</div>
                  <div className="space-y-1">
                    {matchedTopics.map((topic) => (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => jump('discussion-detail', topic.id)}
                        className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl hover:bg-white/[0.05] text-left cursor-pointer transition-colors group"
                      >
                        <div>
                          <div className="text-sm font-medium text-[#F1F5F9]">{topic.title}</div>
                          <div className="text-xs text-[#94A3B8]">{topic.section} · {topic.repliesCount} replies</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#7DD3FC] group-hover:translate-x-0.5 transition-all" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedDevs.length > 0 && (
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-2 px-1">Developers</div>
                  <div className="space-y-1">
                    {matchedDevs.map((dev) => (
                      <button
                        key={dev.uid}
                        type="button"
                        onClick={() => jump('developer-profile', dev.uid)}
                        className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl hover:bg-white/[0.05] text-left cursor-pointer transition-colors group"
                      >
                        <div>
                          <div className="text-sm font-medium text-[#F1F5F9]">{dev.displayName}</div>
                          <div className="text-xs text-[#94A3B8]">@{dev.username} · {dev.country || 'International'}</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#7DD3FC] group-hover:translate-x-0.5 transition-all" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
