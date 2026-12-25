import { useMemo, useState } from 'react';
import { Download, Image as ImageIcon, Lock, Sparkles } from 'lucide-react';
import { WOW_COPY } from '../data/wowI18n';
import {
  buildProfileCardSvg,
  SECRET_ARTIFACTS,
  type BadgeCardTheme,
} from '../utils/wowLogic';
import type { Language, PublicProfile } from '../types';

interface BadgeCardExporterProps {
  language: Language;
  uid: string;
  profile: PublicProfile | null;
  nftCount: number;
  xpLevel: number;
  unlockedSecretIds: string[];
  onNotify: (msg: string) => void;
}

const THEMES: Array<{ id: BadgeCardTheme; color: string; label: string }> = [
  { id: 'obsidian', color: '#1e293b', label: 'Obsidian' },
  { id: 'crimson', color: '#7DD3FC', label: 'Crimson' },
  { id: 'cyan', color: '#06B6D4', label: 'Cyan' },
  { id: 'gold', color: '#F59E0B', label: 'Gold' },
];

export function BadgeCardExporter({
  language,
  uid,
  profile,
  nftCount,
  xpLevel,
  unlockedSecretIds,
  onNotify,
}: BadgeCardExporterProps) {
  const wc = WOW_COPY[language];
  const [theme, setTheme] = useState<BadgeCardTheme>('crimson');

  const svgMarkup = useMemo(
    () =>
      buildProfileCardSvg({
        displayName: profile?.displayName || 'VOIDCORE Member',
        username: profile?.username || 'creator',
        role: profile?.role || 'developer',
        reputation: profile?.reputation ?? 0,
        nftCount,
        xpLevel,
        secretsCount: unlockedSecretIds.length,
        theme,
        uid,
      }),
    [profile, nftCount, xpLevel, unlockedSecretIds.length, theme, uid]
  );

  const previewDataUrl = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
    [svgMarkup]
  );

  const downloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voidcore-badge-${(profile?.username || 'creator').toLowerCase()}.svg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('SVG badge downloaded.');
  };

  const downloadPng = () => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1360;
      canvas.height = 680;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `voidcore-badge-${(profile?.username || 'creator').toLowerCase()}.png`;
      a.click();
      onNotify('PNG badge downloaded.');
    };
    img.src = previewDataUrl;
  };

  return (
    <section className="vc-surface rounded-2xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F1F5F9] inline-flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[#7DD3FC]" />
            <span>{wc.badgeTitle}</span>
          </h2>
          <p className="text-xs text-[#94A3B8] mt-1">{wc.badgeSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {THEMES.map((th) => (
            <button
              key={th.id}
              type="button"
              onClick={() => setTheme(th.id)}
              aria-label={th.label}
              className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                theme === th.id ? 'border-white scale-110' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
              style={{ backgroundColor: th.color }}
            />
          ))}
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden border border-white/[0.1] bg-[#0E1116] max-w-2xl">
        <img src={previewDataUrl} alt="VOIDCORE creator badge card preview" className="w-full h-auto block" />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={downloadPng}
          className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{wc.badgeDownloadPng}</span>
        </button>
        <button
          type="button"
          onClick={downloadSvg}
          className="px-4 py-2 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.12] hover:border-white/25 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{wc.badgeDownloadSvg}</span>
        </button>
      </div>

      {/* Hidden Artifacts & Easter Eggs strip */}
      <div className="pt-5 border-t border-white/[0.06] space-y-3">
        <div className="text-xs font-mono text-[#94A3B8] uppercase tracking-wider inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>
            {wc.secretsTitle} ({unlockedSecretIds.length}/{SECRET_ARTIFACTS.length})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SECRET_ARTIFACTS.map((art) => {
            const unlocked = unlockedSecretIds.includes(art.id);
            const title = language === 'ru' ? art.titleRu : language === 'ka' ? art.titleKa : art.titleEn;
            const hint = language === 'ru' ? art.hintRu : language === 'ka' ? art.hintKa : art.hintEn;
            return (
              <div
                key={art.id}
                className={`rounded-xl p-3.5 border space-y-1.5 ${
                  unlocked ? 'bg-[#171D28] border-amber-400/40' : 'bg-[#0E1116]/60 border-white/[0.06] opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="truncate text-[#F1F5F9]">{title}</span>
                  {unlocked ? (
                    <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: art.colorHex }} />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#64748b] shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-[#94A3B8] leading-snug">{hint}</p>
                <div className="font-mono text-[10px]" style={{ color: unlocked ? art.colorHex : '#64748b' }}>
                  {unlocked ? `${wc.secretsUnlocked} · +${art.rewardXp} XP` : `+${art.rewardXp} XP`}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
