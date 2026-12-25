import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { parseForumBody } from '../utils/forumLogic';
import type { PublicProfile } from '../types';

interface ForumRichBodyProps {
  text: string;
  developers: PublicProfile[];
  copyLabel: string;
  copiedLabel: string;
  onMentionClick?: (uid: string) => void;
}

export function ForumRichBody({
  text,
  developers,
  copyLabel,
  copiedLabel,
  onMentionClick,
}: ForumRichBodyProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const blocks = parseForumBody(text);

  const handleCopy = async (code: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIdx(idx);
      window.setTimeout(() => {
        setCopiedIdx((prev) => (prev === idx ? null : prev));
      }, 1800);
    } catch {
      // Clipboard blocked in sandbox
    }
  };

  const resolveMentionUid = (handle: string): string | null => {
    const lower = handle.toLowerCase();
    const hit = developers.find(
      (d) => d.username.toLowerCase() === lower || d.displayName.toLowerCase().replace(/\s+/g, '') === lower
    );
    return hit?.uid || null;
  };

  return (
    <div className="space-y-3">
      {blocks.map((block, bIdx) => {
        if (block.type === 'codeblock') {
          const isCopied = copiedIdx === bIdx;
          return (
            <div
              key={`cb-${bIdx}`}
              className="rounded-xl bg-[#0E1116] border border-white/[0.08] overflow-hidden"
            >
              <div className="flex items-center justify-between px-3.5 py-1.5 border-b border-white/[0.06] bg-white/[0.02]">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
                  {block.lang || 'code'}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(block.code, bIdx)}
                  className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                  aria-label={isCopied ? copiedLabel : copyLabel}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-300">{copiedLabel}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>{copyLabel}</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3.5 overflow-x-auto text-xs leading-relaxed font-mono text-[#E6E9F0]">
                <code>{block.code}</code>
              </pre>
            </div>
          );
        }

        return (
          <p
            key={`p-${bIdx}`}
            className="text-sm md:text-[15px] text-[#F1F5F9]/88 leading-relaxed whitespace-pre-line break-words"
          >
            {block.tokens.map((tok, tIdx) => {
              if (tok.type === 'code') {
                return (
                  <code
                    key={`t-${tIdx}`}
                    className="px-1.5 py-0.5 mx-0.5 rounded bg-white/[0.07] border border-white/[0.08] font-mono text-[12px] text-[#ff9aa2]"
                  >
                    {tok.value}
                  </code>
                );
              }
              if (tok.type === 'link') {
                return (
                  <a
                    key={`t-${tIdx}`}
                    href={tok.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#7DD3FC] hover:underline break-all"
                  >
                    {tok.url}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                );
              }
              if (tok.type === 'mention') {
                const targetUid = resolveMentionUid(tok.handle);
                if (targetUid && onMentionClick) {
                  return (
                    <button
                      key={`t-${tIdx}`}
                      type="button"
                      onClick={() => onMentionClick(targetUid)}
                      className="inline font-medium text-[#7dd3fc] hover:text-white underline-offset-2 hover:underline cursor-pointer"
                    >
                      @{tok.handle}
                    </button>
                  );
                }
                return (
                  <span key={`t-${tIdx}`} className="font-medium text-[#7dd3fc]">
                    @{tok.handle}
                  </span>
                );
              }
              return <span key={`t-${tIdx}`}>{tok.value}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}
