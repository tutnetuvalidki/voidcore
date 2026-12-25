import { useState } from 'react';
import { AtSign, Code2, FileCode2, Quote } from 'lucide-react';
import type { ForumCopy } from '../data/forumI18n';
import type { PublicProfile } from '../types';

interface ForumComposerToolbarProps {
  copy: ForumCopy;
  developers: PublicProfile[];
  onInsert: (snippet: string) => void;
}

export function ForumComposerToolbar({ copy, developers, onInsert }: ForumComposerToolbarProps) {
  const [mentionOpen, setMentionOpen] = useState(false);

  return (
    <div className="relative flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => onInsert('\n```ts\n// code here\n```\n')}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9] bg-[#0E1116] border border-white/[0.08] hover:border-white/[0.18] rounded-md cursor-pointer transition-colors"
      >
        <FileCode2 className="w-3.5 h-3.5" />
        {copy.toolbarCodeBlock}
      </button>
      <button
        type="button"
        onClick={() => onInsert('`code`')}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9] bg-[#0E1116] border border-white/[0.08] hover:border-white/[0.18] rounded-md cursor-pointer transition-colors"
      >
        <Code2 className="w-3.5 h-3.5" />
        {copy.toolbarInlineCode}
      </button>
      <button
        type="button"
        onClick={() => onInsert('\n> ')}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9] bg-[#0E1116] border border-white/[0.08] hover:border-white/[0.18] rounded-md cursor-pointer transition-colors"
      >
        <Quote className="w-3.5 h-3.5" />
        {copy.toolbarQuote}
      </button>
      <button
        type="button"
        onClick={() => setMentionOpen((v) => !v)}
        aria-expanded={mentionOpen}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium border rounded-md cursor-pointer transition-colors ${
          mentionOpen
            ? 'text-white bg-[#151922] border-white/[0.2]'
            : 'text-[#94A3B8] hover:text-[#F1F5F9] bg-[#0E1116] border-white/[0.08] hover:border-white/[0.18]'
        }`}
      >
        <AtSign className="w-3.5 h-3.5" />
        {copy.toolbarMention}
      </button>

      {mentionOpen && (
        <div
          className="absolute left-0 top-full mt-1.5 z-20 w-60 rounded-xl bg-[#101218] border border-white/[0.14] shadow-xl p-1.5 space-y-0.5"
          role="menu"
          aria-label={copy.mentionPickerTitle}
        >
          <p className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-[#94A3B8]">
            {copy.mentionPickerTitle}
          </p>
          {developers.slice(0, 8).map((dev) => (
            <button
              key={dev.uid}
              type="button"
              role="menuitem"
              onClick={() => {
                onInsert(`@${dev.username} `);
                setMentionOpen(false);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs text-[#F1F5F9] hover:bg-white/[0.06] cursor-pointer"
            >
              <span className="truncate">{dev.displayName}</span>
              <span className="text-[#7dd3fc] font-mono text-[11px] ml-2">@{dev.username}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
