import { VoidcoreLogo } from './VoidcoreLogo';
import { GROWTH_COPY } from '../data/growthI18n';
import type { Language, PageRoute } from '../types';
import type { Translations } from '../i18n';

interface FooterProps {
  t: Translations;
  language?: Language;
  onNavigate: (route: PageRoute) => void;
  onReplayIntro: () => void;
}

export function Footer({ t, language = 'en', onNavigate, onReplayIntro }: FooterProps) {
  return (
    <footer className="relative border-t border-white/[0.08] bg-[#0E1116]/92 mt-24 pb-20 overflow-hidden">
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[480px] h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(125, 211, 252, 0.55), transparent)',
        }}
        aria-hidden="true"
      />
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <VoidcoreLogo size={28} withText />
            <p className="text-sm text-[#94A3B8] max-w-sm leading-relaxed">
              {t.brandSlogan} {t.footer.rights}
            </p>
            <button
              type="button"
              onClick={onReplayIntro}
              className="text-xs font-mono tracking-[0.08em] uppercase text-[#94A3B8] hover:text-[#7DD3FC] underline underline-offset-4 cursor-pointer transition-colors"
            >
              {t.hero.replayIntro}
            </button>
          </div>

          <div className="md:col-span-3 space-y-3.5">
            <h3 className="font-display text-xs font-semibold text-[#F1F5F9] tracking-[0.08em] uppercase">
              {t.footer.platform}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              {[
                [t.nav.marketplace, 'marketplace'],
                [t.nav.articles, 'articles'],
                [t.nav.community, 'community'],
                [t.nav.developers, 'developers'],
                [GROWTH_COPY[language].roadmapNav, 'roadmap'],
                [t.nav.upload, 'upload'],
              ].map(([label, target]) => (
                <li key={target}>
                  <button
                    type="button"
                    onClick={() => onNavigate(target as PageRoute)}
                    className="hover:text-[#F1F5F9] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3.5">
            <h3 className="font-display text-xs font-semibold text-[#F1F5F9] tracking-[0.08em] uppercase">
              {t.footer.legal}
            </h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-[#94A3B8]">
              {[
                [t.footer.terms, 'terms'],
                [t.footer.privacy, 'privacy'],
                [t.footer.cookies, 'cookies'],
                [t.footer.refund, 'refund'],
                [t.footer.distribution, 'distribution'],
                [t.footer.acceptableUse, 'acceptable-use'],
                [t.footer.dmca, 'dmca'],
                [t.footer.reportAbuse, 'report'],
                [t.footer.contact, 'contact'],
              ].map(([label, target]) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => onNavigate(target as PageRoute)}
                  className="text-left hover:text-[#F1F5F9] transition-colors cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#94A3B8]">
          <span className="font-mono">© 2026 VOIDCORE. All rights reserved.</span>
          <span>Strictly legal software distribution. No malware, pirated builds, or stolen code.</span>
        </div>
      </div>
    </footer>
  );
}
