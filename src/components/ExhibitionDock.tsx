import { useEffect } from 'react';
import {
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Pause,
  Play,
  Box,
  Layers,
  X,
} from 'lucide-react';
import {
  EXHIBIT_DEFINITIONS,
  FINISH_OPTIONS,
  type ExhibitId,
  type MaterialFinish,
} from '../three/types';
import type { Language } from '../types';

interface ExhibitionDockProps {
  language: Language;
  open: boolean;
  onToggleOpen: () => void;
  zenMode: boolean;
  onToggleZenMode: () => void;
  activeExhibit: ExhibitId;
  onSelectExhibit: (id: ExhibitId) => void;
  finish: MaterialFinish;
  onSelectFinish: (finish: MaterialFinish) => void;
  exploded: number;
  onChangeExploded: (val: number) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onResetCamera: () => void;
}

const LABELS = {
  en: {
    showControls: '3D Controls',
    hideControls: 'Hide 3D Panel',
    explore: '3D View',
    exitExplore: 'Back to Site',
    explode: 'Explode',
    reset: 'Reset',
    orbit: 'Orbit',
    dragHint: 'Drag to rotate · Scroll to zoom · Esc to return',
  },
  ru: {
    showControls: '3D Панель',
    hideControls: 'Скрыть панель',
    explore: '3D Обзор',
    exitExplore: 'К сайту',
    explode: 'Разбор',
    reset: 'Сброс',
    orbit: 'Вращение',
    dragHint: 'Тяните для вращения · Колёсико — масштаб · Esc — выход',
  },
  ka: {
    showControls: '3D პანელი',
    hideControls: 'დამალვა',
    explore: '3D ხედი',
    exitExplore: 'საიტზე დაბრუნება',
    explode: 'დაშლა',
    reset: 'განულება',
    orbit: 'ბრუნვა',
    dragHint: 'გადაათრიეთ მოსაბრუნებლად · გორგოლაჭი — მასშტაბი · Esc — გასვლა',
  },
};

/**
 * Collapsible Bottom Control Dock pinned to bottom center (zero mid-viewport occlusion).
 * Intentionally omits CSS backdrop-filter over WebGL to keep rendering smooth on all GPUs.
 */
export function ExhibitionDock({
  language,
  open,
  onToggleOpen,
  zenMode,
  onToggleZenMode,
  activeExhibit,
  onSelectExhibit,
  finish,
  onSelectFinish,
  exploded,
  onChangeExploded,
  autoRotate,
  onToggleAutoRotate,
  onResetCamera,
}: ExhibitionDockProps) {
  const l = LABELS[language];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (inInput) return;
      if (e.key === 'h' || e.key === 'H') {
        onToggleOpen();
      } else if (e.key === 'Escape' && zenMode) {
        onToggleZenMode();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onToggleOpen, onToggleZenMode, zenMode]);

  const currentDef =
    EXHIBIT_DEFINITIONS.find((d) => d.id === activeExhibit) || EXHIBIT_DEFINITIONS[0];

  return (
    <>
      {/* Minimal top-left spec badge shown only inside Zen 3D Explore mode */}
      {zenMode && (
        <div className="fixed top-6 left-6 z-40 pointer-events-none select-none">
          <div className="text-[11px] font-mono tracking-[0.18em] text-[#94A3B8] uppercase">
            {currentDef.code} · VOIDCORE 3D
          </div>
          <div className="font-display text-2xl font-semibold text-[#F1F5F9] tracking-tight mt-0.5">
            {currentDef.label[language]}
          </div>
          <div className="text-xs text-[#9AA4B8] mt-1">{currentDef.subtitle[language]}</div>
        </div>
      )}

      {/* Exit button shown top-right in Zen 3D Explore mode */}
      {zenMode && (
        <button
          type="button"
          onClick={onToggleZenMode}
          className="fixed top-6 right-6 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#131821]/92 border border-white/[0.14] text-xs font-medium text-[#F1F5F9] hover:border-[#7DD3FC]/60 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>{l.exitExplore}</span>
        </button>
      )}

      {/* Unified Collapsible Control Dock — parked bottom-right when collapsed to avoid covering cards */}
      <div
        className={`fixed bottom-4 z-40 flex flex-col max-w-[94vw] pointer-events-none transition-all duration-200 ${
          open || zenMode
            ? 'left-1/2 -translate-x-1/2 items-center'
            : 'right-4 items-end'
        }`}
      >
        {zenMode && (
          <div className="text-[11px] font-mono text-[#9AA4B8]/90 mb-1.5 hidden sm:block select-none">
            {l.dragHint}
          </div>
        )}

        {/* Toggle / Expand Handle */}
        <div className="flex items-center gap-2 pointer-events-auto mb-1.5">
          <button
            type="button"
            onClick={onToggleZenMode}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              zenMode
                ? 'bg-[#0284C7] border-[#7DD3FC] text-white'
                : 'bg-[#131821]/92 border-white/[0.14] text-[#F1F5F9] hover:border-[#7DD3FC]/60'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>{zenMode ? l.exitExplore : l.explore}</span>
          </button>

          <button
            type="button"
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#131821]/92 border border-white/[0.12] text-[11px] font-medium text-[#9AA4B8] hover:text-[#F1F5F9] hover:border-white/25 transition-colors cursor-pointer whitespace-nowrap"
          >
            {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{open ? l.hideControls : l.showControls}</span>
          </button>
        </div>

        {/* Expanded Compact Dock Panel (two tidy rows on narrow screens, fits cleanly at 1440px) */}
        {open && (
          <div className="vc-dock pointer-events-auto rounded-2xl px-4 py-3 flex flex-col items-center gap-2.5 max-w-[min(860px,94vw)]">
            {/* Row 1: Exhibit Selector Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {EXHIBIT_DEFINITIONS.map((ex) => {
                const active = ex.id === activeExhibit;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onSelectExhibit(ex.id)}
                    title={ex.label[language]}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#7DD3FC]/22 text-[#F1F5F9] border border-[#7DD3FC]/60'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-75">{ex.code}</span>
                    <span>{ex.label[language]}</span>
                  </button>
                );
              })}
            </div>

            {/* Divider */}
            <div className="w-full h-px bg-white/[0.08]" aria-hidden="true" />

            {/* Row 2: Explode Slider | Material Finish Swatches | Orbit & Reset */}
            <div className="flex flex-wrap items-center justify-center gap-4">
              <label className="flex items-center gap-2.5 shrink-0 cursor-pointer">
                <Layers className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span className="text-[11px] text-[#9AA4B8] whitespace-nowrap">{l.explode}</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={exploded}
                  onChange={(e) => onChangeExploded(parseFloat(e.target.value))}
                  className="w-28 accent-[#7DD3FC] cursor-pointer"
                  aria-label={l.explode}
                />
                <span className="text-[10px] font-mono text-[#F1F5F9] w-8 text-right tabular-nums">
                  {Math.round(exploded * 100)}%
                </span>
              </label>

              <div className="hidden sm:block w-px h-5 bg-white/[0.1]" aria-hidden="true" />

              <div className="flex items-center gap-2 shrink-0">
                {FINISH_OPTIONS.map((opt) => {
                  const selected = finish === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectFinish(opt.id)}
                      title={opt.label[language]}
                      aria-label={opt.label[language]}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-white/[0.08] border-[#F1F5F9]/50 text-[#F1F5F9]'
                          : 'border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${opt.swatch} 45%, ${opt.accent} 100%)`,
                        }}
                      />
                      <span>{opt.label[language]}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:block w-px h-5 bg-white/[0.1]" aria-hidden="true" />

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onToggleAutoRotate}
                  title={l.orbit}
                  aria-label={l.orbit}
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    autoRotate
                      ? 'bg-white/[0.08] border-white/20 text-[#F1F5F9]'
                      : 'bg-transparent border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={onResetCamera}
                  title={l.reset}
                  aria-label={l.reset}
                  className="p-1.5 rounded-lg border border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-white/20 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
