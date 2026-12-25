import { motion } from 'framer-motion';
import { ArrowRight, Box, Layers } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { VoidcoreLogo } from '../components/VoidcoreLogo';
import { TiltCard } from '../components/TiltCard';
import { ActivityPulsePanel } from '../components/ActivityPulsePanel';
import { SOFTWARE_CATEGORIES, PLATFORM_UPDATES } from '../data/seedData';
import { formatCurrency, getDistributionMode } from '../utils/voidcoreLogic';
import { EXHIBIT_DEFINITIONS, type ExhibitId } from '../three/types';
import type {
  BountyTask,
  CodeSnippetRecord,
  GameScoreRecord,
  HackathonEvent,
  Language,
  NftCraftLog,
  SoftwareProduct,
  Publication,
  Discussion,
  PublicProfile,
  PageRoute,
} from '../types';
import type { Translations } from '../i18n';

interface HomeViewProps {
  t: Translations;
  language: Language;
  software: SoftwareProduct[];
  publications: Publication[];
  discussions: Discussion[];
  developers: PublicProfile[];
  craftLogs?: NftCraftLog[];
  hackathons?: HackathonEvent[];
  bounties?: BountyTask[];
  gameScores?: GameScoreRecord[];
  snippets?: CodeSnippetRecord[];
  isSignedIn: boolean;
  activeExhibit: ExhibitId;
  onSelectExhibit: (id: ExhibitId) => void;
  onOpenZen3D: (id?: ExhibitId) => void;
  onNavigate: (route: PageRoute, param?: string) => void;
  onSelectCategory: (category: string) => void;
}

const UI_COPY = {
  en: {
    explore3d: 'Enter 3D View',
    exhibitStripTitle: 'Interactive 3D Exhibition',
    exhibitStripSub: 'Select a pavilion below to smoothly fly the live 3D camera between precision-engineered models.',
    inspect3d: 'Inspect in 3D',
  },
  ru: {
    explore3d: '3D Обзор',
    exhibitStripTitle: 'Интерактивная 3D Экспозиция',
    exhibitStripSub: 'Выберите экспонат ниже — камера плавно перелетит к выбранной объёмной 3D модели в реальном времени.',
    inspect3d: 'Открыть в 3D',
  },
  ka: {
    explore3d: '3D ხედი',
    exhibitStripTitle: 'ინტერაქტიული 3D ექსპოზიცია',
    exhibitStripSub: 'აირჩიეთ ექსპონატი — კამერა გლუვად გადავა არჩეულ 3D მოდელზე რეალურ დროში.',
    inspect3d: '3D-ში ნახვა',
  },
};

const sectionReveal = {
  initial: { opacity: 0.94, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.08 },
  transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
};

export function HomeView({
  t,
  language,
  software,
  publications,
  discussions,
  developers,
  craftLogs = [],
  hackathons = [],
  bounties = [],
  gameScores = [],
  snippets = [],
  isSignedIn,
  activeExhibit,
  onSelectExhibit,
  onOpenZen3D,
  onNavigate,
  onSelectCategory,
}: HomeViewProps) {
  const copy = UI_COPY[language];
  const featuredSoftware = software.slice(0, 6);
  const featuredPubs = publications.slice(0, 3);
  const featuredDevs = developers.slice(0, 3);
  const featuredDiscussions = discussions.slice(0, 3);
  const currentExhibit =
    EXHIBIT_DEFINITIONS.find((e) => e.id === activeExhibit) || EXHIBIT_DEFINITIONS[0];

  return (
    <div className="space-y-20 md:space-y-24 pb-20">
      {/* Unobstructed Full-Viewport 3D Showcase Hero */}
      <section className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-between">
        <div className="max-w-[1320px] w-full mx-auto px-5 md:px-8 pt-16 md:pt-24 lg:pt-28 pb-10">
          <div className="max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-3 mb-6"
            >
              <VoidcoreLogo size={28} />
              <span className="h-3.5 w-px bg-white/20" aria-hidden="true" />
              <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#9AA4B8] whitespace-nowrap">
                {t.brandSlogan}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="font-display font-semibold text-[#F1F5F9] text-[clamp(2.2rem,4.3vw,3.65rem)] leading-[1.08] tracking-[-0.03em] mb-6"
            >
              {t.hero.title}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.46, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="text-base md:text-lg text-[#C4CBD9] leading-relaxed max-w-lg mb-9"
            >
              {t.hero.subtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center gap-3.5"
            >
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="vc-btn-primary inline-flex items-center gap-2 px-7 py-3.5 text-sm font-medium rounded-xl cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenZen3D(activeExhibit)}
                className="vc-btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium rounded-xl cursor-pointer whitespace-nowrap shrink-0"
              >
                <Box className="w-4 h-4 text-[#7DD3FC]" />
                <span>{copy.explore3d}</span>
              </button>
            </motion.div>
          </div>
        </div>

        {/* Bottom-of-Hero Active Exhibit Strip floating in 3D space */}
        <div className="max-w-[1320px] w-full mx-auto px-5 md:px-8 pb-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
            <div>
              <div className="text-[11px] font-mono tracking-[0.16em] text-[#94A3B8] uppercase">
                {currentExhibit.code} / 06 · {currentExhibit.label[language]}
              </div>
              <p className="text-xs text-[#9AA4B8] mt-1 max-w-xl">{copy.exhibitStripSub}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenZen3D(activeExhibit)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F1F5F9] hover:text-[#7DD3FC] transition-colors cursor-pointer self-start md:self-auto whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{copy.inspect3d}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {EXHIBIT_DEFINITIONS.map((ex) => {
              const active = ex.id === activeExhibit;
              return (
                <button
                  key={ex.id}
                  type="button"
                  data-active={active}
                  onClick={() => onSelectExhibit(ex.id)}
                  className="vc-exhibit-tab rounded-xl px-3.5 py-3 text-left cursor-pointer"
                >
                  <div className="text-[10px] font-mono text-[#94A3B8] tracking-widest">
                    {ex.code}
                  </div>
                  <div className="font-display text-xs font-semibold text-[#F1F5F9] mt-1 truncate">
                    {ex.label[language]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Popular Software — Spatial Depth Cards */}
      <motion.section {...sectionReveal} className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="flex items-end justify-between gap-4 mb-9">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F1F5F9] tracking-tight">
              {t.sections.popularSoftware}
            </h2>
            <p className="text-sm text-[#94A3B8] mt-2">{t.sections.popularSoftwareSub}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="text-sm font-medium text-[#F1F5F9] hover:text-[#7DD3FC] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 group"
          >
            {t.sections.viewAll}
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {featuredSoftware.length === 0 ? (
          <div className="vc-surface rounded-2xl py-16 px-6 text-center">
            <h3 className="font-display text-xl font-semibold text-[#F1F5F9]">
              {t.marketplace.noCatalogTitle}
            </h3>
            <p className="text-sm text-[#94A3B8] mt-2.5 max-w-xl mx-auto leading-relaxed">
              {t.marketplace.noCatalogBody}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3.5 mt-7">
              <button
                type="button"
                onClick={() => onNavigate(isSignedIn ? 'upload' : 'register')}
                className="vc-btn-primary px-6 py-2.5 text-sm font-medium rounded-xl cursor-pointer"
              >
                {t.nav.upload}
              </button>
              {!isSignedIn && (
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="vc-btn-secondary px-6 py-2.5 text-sm font-medium rounded-xl cursor-pointer"
                >
                  {t.nav.signIn}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredSoftware.map((item) => {
              const mode = getDistributionMode(item);
              const modeLabel =
                mode === 'for-sale'
                  ? formatCurrency(item.price)
                  : mode === 'open-source'
                  ? t.marketplace.modeOpenSource
                  : t.marketplace.modeFree;
              return (
                <TiltCard key={item.id} className="h-full" maxTilt={3.2}>
                  <button
                    type="button"
                    onClick={() => onNavigate('software-detail', item.id)}
                    className="vc-card w-full h-full rounded-2xl overflow-hidden text-left flex flex-col cursor-pointer group"
                  >
                    <div className="aspect-[4/3] w-full bg-[#131821] overflow-hidden border-b border-white/[0.06]">
                      <SafeImage
                        src={item.coverUrl}
                        alt={item.title}
                        fallbackTitle={item.title}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col relative z-10">
                      <div className="text-[11px] font-mono text-[#94A3B8] mb-2">
                        {item.category} · v{item.version}
                        {item.status === 'pending' ? ` · ${t.marketplace.pendingReview}` : ''}
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#F1F5F9] group-hover:text-white transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#94A3B8] mt-2 line-clamp-2 leading-relaxed flex-1">
                        {item.shortDescription}
                      </p>
                      <div className="mt-5 pt-4 border-t border-white/[0.07] flex items-center justify-between">
                        <span className="text-xs text-[#94A3B8] truncate pr-3">{item.sellerName}</span>
                        <span className="font-mono text-sm font-medium text-[#F1F5F9] tabular-nums">
                          {modeLabel}
                        </span>
                      </div>
                    </div>
                  </button>
                </TiltCard>
              );
            })}
          </div>
        )}
      </motion.section>

      {/* Categories Strip */}
      <motion.section {...sectionReveal} className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="mb-8">
          <h2 className="font-display text-2xl font-semibold text-[#F1F5F9] tracking-tight">
            {t.sections.categories}
          </h2>
          <p className="text-sm text-[#94A3B8] mt-2">{t.sections.categoriesSub}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {SOFTWARE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className="vc-card px-4 py-3.5 text-left text-sm font-medium text-[#F1F5F9]/92 rounded-xl cursor-pointer flex items-center justify-between group"
            >
              <span className="truncate relative z-10">{cat}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#7DD3FC] group-hover:translate-x-0.5 transition-all shrink-0 ml-2 relative z-10" />
            </button>
          ))}
        </div>
      </motion.section>

      {/* Latest Publications */}
      <motion.section {...sectionReveal} className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="flex items-end justify-between gap-4 mb-9">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F1F5F9] tracking-tight">
              {t.sections.latestPublications}
            </h2>
            <p className="text-sm text-[#94A3B8] mt-2">{t.sections.latestPublicationsSub}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('articles')}
            className="text-sm font-medium text-[#F1F5F9] hover:text-[#7DD3FC] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 group"
          >
            {t.sections.viewAll}
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {featuredPubs.map((pub) => (
            <TiltCard key={pub.id} className="h-full" maxTilt={2.6}>
              <button
                type="button"
                onClick={() => onNavigate('article-detail', pub.id)}
                className="vc-card w-full h-full rounded-2xl overflow-hidden text-left flex flex-col cursor-pointer group"
              >
                <div className="aspect-[16/9] w-full bg-[#131821] overflow-hidden border-b border-white/[0.06]">
                  <SafeImage
                    src={pub.coverUrl}
                    alt={pub.title}
                    fallbackTitle={pub.type}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col relative z-10">
                  <div className="text-[11px] font-mono text-[#94A3B8] mb-2">
                    {pub.type} · {pub.authorName}
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#F1F5F9] leading-snug group-hover:text-white transition-colors">
                    {pub.title}
                  </h3>
                  <p className="text-sm text-[#94A3B8] mt-2 line-clamp-2 leading-relaxed flex-1">
                    {pub.excerpt || pub.content}
                  </p>
                </div>
              </button>
            </TiltCard>
          ))}
        </div>
      </motion.section>

      {/* Split Section: Recent Discussions & Featured Developers */}
      <motion.section {...sectionReveal} className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#F1F5F9]">
                  {t.sections.recentDiscussions}
                </h2>
                <p className="text-sm text-[#94A3B8] mt-1">{t.sections.recentDiscussionsSub}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('community')}
                className="text-xs font-medium text-[#F1F5F9] hover:text-[#7DD3FC] whitespace-nowrap cursor-pointer transition-colors"
              >
                {t.sections.viewAll}
              </button>
            </div>
            <div className="vc-surface rounded-2xl divide-y divide-white/[0.06] overflow-hidden">
              {featuredDiscussions.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onNavigate('discussion-detail', topic.id)}
                  className="w-full px-5 py-5 text-left hover:bg-white/[0.03] transition-colors cursor-pointer block group"
                >
                  <div className="text-[11px] font-mono text-[#94A3B8] mb-1.5">
                    {topic.pinned ? 'Pinned · ' : ''}
                    {topic.section} · {topic.authorName}
                  </div>
                  <h3 className="text-base font-display font-semibold text-[#F1F5F9] group-hover:text-white leading-snug transition-colors">
                    {topic.title}
                  </h3>
                  <div className="text-xs font-mono text-[#94A3B8] mt-2 tabular-nums">
                    {topic.repliesCount} replies · {topic.likesCount} likes
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#F1F5F9]">
                  {t.sections.featuredAuthors}
                </h2>
                <p className="text-sm text-[#94A3B8] mt-1">{t.sections.featuredAuthorsSub}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('developers')}
                className="text-xs font-medium text-[#F1F5F9] hover:text-[#7DD3FC] whitespace-nowrap cursor-pointer transition-colors"
              >
                {t.sections.viewAll}
              </button>
            </div>
            <div className="space-y-3">
              {featuredDevs.map((dev) => (
                <button
                  key={dev.uid}
                  type="button"
                  onClick={() => onNavigate('developer-profile', dev.uid)}
                  className="vc-card w-full p-4 rounded-2xl text-left cursor-pointer flex items-start gap-4 group"
                >
                  <div className="w-11 h-11 rounded-full bg-[#161C2B] border border-white/[0.12] group-hover:border-[#7DD3FC]/50 flex items-center justify-center font-display font-semibold text-[#F1F5F9] shrink-0 transition-colors relative z-10">
                    {dev.displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1 relative z-10">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-display font-semibold text-[#F1F5F9] truncate">
                        {dev.displayName}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#94A3B8] mt-0.5">
                      @{dev.username} · {dev.role.replace('_', ' ')}
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-1.5 line-clamp-2">{dev.bio}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      {/* Live Platform Activity Pulse */}
      <ActivityPulsePanel
        language={language}
        craftLogs={craftLogs}
        hackathons={hackathons}
        bounties={bounties}
        gameScores={gameScores}
        snippets={snippets}
        discussions={discussions}
        onNavigate={(r) => onNavigate(r)}
      />

      {/* Platform Updates */}
      <motion.section {...sectionReveal} className="max-w-[1320px] mx-auto px-5 md:px-8">
        <h2 className="font-display text-2xl font-semibold text-[#F1F5F9] mb-6">
          {t.sections.platformUpdates}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLATFORM_UPDATES.map((upd) => (
            <div key={upd.id} className="vc-card rounded-2xl p-6">
              <div className="relative z-10">
                <div className="text-[11px] font-mono text-[#94A3B8] mb-2">{upd.date}</div>
                <h3 className="font-display text-base font-semibold text-[#F1F5F9] leading-snug mb-2">
                  {upd.title}
                </h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed">{upd.summary}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.section>
    </div>
  );
}
