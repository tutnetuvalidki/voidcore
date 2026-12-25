import { useEffect, useRef, useState } from 'react';
import { Terminal, X } from 'lucide-react';
import { WOW_COPY } from '../data/wowI18n';
import { executeTerminalCommand } from '../utils/wowLogic';
import type { Language, PageRoute } from '../types';

interface DevTerminalModalProps {
  open: boolean;
  language: Language;
  displayName: string;
  reputation: number;
  nftCount: number;
  secretCount: number;
  softwareCount: number;
  onClose: () => void;
  onNavigate: (route: PageRoute) => void;
  onToggleSynth: () => void;
  onUnlockSecret: (secretId: string) => void;
}

const QUICK_CMDS = ['help', 'ls', 'whoami', 'stats', 'synth', 'secrets', 'matrix'];

export function DevTerminalModal({
  open,
  language,
  displayName,
  reputation,
  nftCount,
  secretCount,
  softwareCount,
  onClose,
  onNavigate,
  onToggleSynth,
  onUnlockSecret,
}: DevTerminalModalProps) {
  const wc = WOW_COPY[language];
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState<number>(-1);
  const [lines, setLines] = useState<string[]>([
    'VOIDCORE Interactive CLI — ready.',
    wc.terminalHint,
  ]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  if (!open) return null;

  const runCmd = (raw: string) => {
    const out = executeTerminalCommand(raw, {
      displayName,
      reputation,
      nftCount,
      secretCount,
      softwareCount,
    });
    if (out.clear) {
      setLines([]);
    } else {
      setLines((prev) => [...prev, `$ ${raw}`, ...out.lines].slice(-80));
    }
    if (raw.trim()) {
      setHistory((prev) => [raw.trim(), ...prev].slice(0, 30));
    }
    setHistIdx(-1);
    setInput('');

    if (out.unlockSecretId) onUnlockSecret(out.unlockSecretId);
    if (out.toggleSynth) onToggleSynth();
    if (out.navigateTo) {
      onNavigate(out.navigateTo as PageRoute);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="VOIDCORE Developer Terminal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl overflow-hidden bg-[#0E1116] border border-cyan-400/30 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#131821] border-b border-white/[0.08] flex items-center justify-between">
          <div className="inline-flex items-center gap-2 font-mono text-xs text-cyan-300">
            <Terminal className="w-4 h-4" />
            <span>voidcore@shell:~$</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close terminal"
            className="p-1 text-[#94A3B8] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 h-72 overflow-y-auto font-mono text-xs leading-relaxed space-y-1 text-[#E6E9F0]">
          {lines.map((line, i) => (
            <div
              key={i}
              className={
                line.startsWith('$')
                  ? 'text-cyan-300 font-semibold mt-1.5'
                  : line.startsWith('★')
                    ? 'text-amber-300 font-semibold'
                    : 'text-[#cbd5e1] whitespace-pre-wrap'
              }
            >
              {line}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="px-4 py-2 bg-[#131821] border-t border-white/[0.06] flex flex-wrap gap-1.5">
          {QUICK_CMDS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => runCmd(c)}
              className="px-2 py-0.5 rounded bg-white/[0.05] hover:bg-cyan-500/20 text-[10px] font-mono text-[#94A3B8] hover:text-cyan-200 cursor-pointer"
            >
              {c}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCmd(input);
          }}
          className="px-4 py-3 bg-[#131821] border-t border-white/[0.08] flex items-center gap-2 font-mono text-xs"
        >
          <span className="text-[#7DD3FC] font-bold">&gt;</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' && history.length > 0) {
                e.preventDefault();
                const nextIdx = Math.min(history.length - 1, histIdx + 1);
                setHistIdx(nextIdx);
                setInput(history[nextIdx]);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                const nextIdx = Math.max(-1, histIdx - 1);
                setHistIdx(nextIdx);
                setInput(nextIdx === -1 ? '' : history[nextIdx]);
              } else if (e.key === 'Escape') {
                onClose();
              }
            }}
            placeholder="help | cd marketplace | unlock void2026 | matrix"
            className="flex-1 bg-transparent text-[#F1F5F9] placeholder:text-[#64748b] focus:outline-none"
          />
        </form>
      </div>
    </div>
  );
}
