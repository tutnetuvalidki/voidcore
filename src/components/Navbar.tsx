import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ShoppingBag, Bell, Menu, X, ChevronDown, Globe, CheckCheck } from 'lucide-react';
import { VoidcoreLogo } from './VoidcoreLogo';
import { GROWTH_COPY } from '../data/growthI18n';
import type { AppNotification, Language, PageRoute, PublicProfile } from '../types';
import type { Translations } from '../i18n';

interface NavbarProps {
  route: PageRoute;
  onNavigate: (route: PageRoute, param?: string) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  t: Translations;
  user: { uid: string; email: string | null } | null;
  profile: PublicProfile | null;
  isAdmin: boolean;
  cartCount: number;
  unreadNotifications: number;
  notifications?: AppNotification[];
  onMarkAllRead?: () => Promise<void>;
  onOpenSearch: () => void;
  onLogout: () => void;
}

export function Navbar({
  route,
  onNavigate,
  language,
  onLanguageChange,
  t,
  user,
  profile,
  isAdmin,
  cartCount,
  unreadNotifications,
  notifications = [],
  onMarkAllRead,
  onOpenSearch,
  onLogout,
}: NavbarProps) {
  const gc = GROWTH_COPY[language];
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const langRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    const onScroll = () => setScrolled(window.scrollY > 18);
    document.addEventListener('mousedown', close);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      document.removeEventListener('mousedown', close);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const navItems: { label: string; target: PageRoute }[] = [
    { label: t.nav.home, target: 'home' },
    { label: t.nav.marketplace, target: 'marketplace' },
    { label: t.nav.services, target: 'services' },
    { label: t.nav.games, target: 'games' },
    { label: t.nav.articles, target: 'articles' },
    { label: t.nav.community, target: 'community' },
    { label: t.nav.developers, target: 'developers' },
    { label: gc.roadmapNav, target: 'roadmap' },
  ];

  const handleNav = (target: PageRoute) => {
    onNavigate(target);
    setMobileOpen(false);
    setMenuOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
        scrolled
          ? 'bg-[#0E1116]/94 border-b border-white/[0.11] shadow-[0_14px_40px_-24px_rgba(0,0,0,0.95)]'
          : 'bg-[#0E1116]/68 border-b border-white/[0.06]'
      }`}
    >
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => {
            const win = window as unknown as { __vcLogoClicks?: { n: number; t: number } };
            const now = Date.now();
            const prev = win.__vcLogoClicks || { n: 0, t: 0 };
            const nextN = now - prev.t < 1500 ? prev.n + 1 : 1;
            win.__vcLogoClicks = { n: nextN, t: now };
            if (nextN >= 5) {
              win.__vcLogoClicks = { n: 0, t: 0 };
              window.dispatchEvent(new CustomEvent('voidcore:logo5'));
            }
            handleNav('home');
          }}
          className="cursor-pointer focus-visible:outline-offset-4 whitespace-nowrap shrink-0"
          aria-label="VOIDCORE Home"
        >
          <VoidcoreLogo size={26} withText />
        </button>

        {/* Zone 2: Clean single-line navigation links with animated active indicator */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-6" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active =
              route === item.target ||
              (item.target === 'marketplace' && route === 'software-detail') ||
              (item.target === 'community' && route === 'discussion-detail') ||
              (item.target === 'articles' && route === 'article-detail') ||
              (item.target === 'developers' && route === 'developer-profile');
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`relative text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer py-1.5 transition-colors duration-200 ${
                  active ? 'text-[#F1F5F9]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="vc-nav-active-bar"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full bg-[#0284C7]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="p-2 text-[#94A3B8] hover:text-[#F1F5F9] rounded-lg hover:bg-white/[0.06] transition-all duration-200 cursor-pointer"
            aria-label={t.nav.search}
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>

          {/* Language Switcher */}
          <div className="relative hidden sm:block" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-medium text-[#94A3B8] hover:text-[#F1F5F9] rounded-lg hover:bg-white/[0.06] transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
              aria-label="Select language"
              aria-expanded={langOpen}
            >
              <Globe className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{language.toUpperCase()}</span>
            </button>
            <AnimatePresence>
              {langOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute right-0 mt-2 w-36 bg-[#131821]/97 border border-white/[0.12] rounded-xl shadow-[0_24px_50px_-12px_rgba(0,0,0,0.92)] py-1.5 z-50"
                >
                  {(
                    [
                      ['en', 'English'],
                      ['ru', 'Русский'],
                      ['ka', 'ქართული'],
                    ] as [Language, string][]
                  ).map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        onLanguageChange(code);
                        setLangOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        language === code
                          ? 'text-[#F1F5F9] bg-[#7DD3FC]/18'
                          : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-white/[0.05]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => handleNav('cart')}
            className="relative p-2 text-[#94A3B8] hover:text-[#F1F5F9] rounded-lg hover:bg-white/[0.06] transition-all duration-200 cursor-pointer"
            aria-label={t.nav.cart}
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 flex items-center justify-center rounded-full bg-[#0284C7] text-white text-[10px] font-mono font-semibold tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          {user ? (
            <>
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative p-2 text-[#94A3B8] hover:text-[#F1F5F9] rounded-lg hover:bg-white/[0.06] transition-all duration-200 cursor-pointer"
                  aria-label={t.nav.notifications}
                  aria-expanded={notifOpen}
                >
                  <Bell className="w-[18px] h-[18px]" strokeWidth={1.75} />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 flex items-center justify-center rounded-full bg-[#0284C7] text-white text-[10px] font-mono font-semibold tabular-nums">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-[#131821]/98 border border-white/[0.12] rounded-xl shadow-[0_24px_50px_-12px_rgba(0,0,0,0.92)] overflow-hidden z-50"
                    >
                      <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#F1F5F9]">{t.nav.notifications}</span>
                        {unreadNotifications > 0 && onMarkAllRead && (
                          <button
                            type="button"
                            onClick={() => void onMarkAllRead()}
                            className="text-[11px] text-[#7DD3FC] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>{gc.notifMarkRead}</span>
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
                        {notifications.length === 0 ? (
                          <div className="px-4 py-8 text-center text-xs text-[#94A3B8]">{gc.notifEmpty}</div>
                        ) : (
                          notifications.slice(0, 6).map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                handleNav((n.linkPage as PageRoute) || 'notifications');
                              }}
                              className={`w-full text-left px-4 py-3 hover:bg-white/[0.04] transition-colors cursor-pointer ${
                                n.read ? 'opacity-70' : 'bg-[#7DD3FC]/[0.05]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#94A3B8]">
                                <span className="uppercase">{n.type}</span>
                                <span>{n.createdAt.slice(0, 10)}</span>
                              </div>
                              <div className="text-xs font-semibold text-[#F1F5F9] mt-0.5 truncate">{n.title}</div>
                              <div className="text-[11px] text-[#94A3B8] line-clamp-2 mt-0.5">{n.message}</div>
                            </button>
                          ))
                        )}
                      </div>
                      <div className="px-4 py-2.5 border-t border-white/[0.08] bg-[#0E1116]/80">
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            handleNav('notifications');
                          }}
                          className="w-full text-center text-xs font-medium text-[#F1F5F9] hover:text-[#7DD3FC] cursor-pointer"
                        >
                          {gc.notifViewAll}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="relative hidden md:block" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg border border-white/[0.1] bg-[#171D28]/90 hover:border-[#7DD3FC]/45 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 backdrop-blur-md"
                  aria-expanded={menuOpen}
                >
                  <span className="w-6 h-6 rounded-full bg-[#7DD3FC]/20 border border-[#7DD3FC]/40 text-[#F1F5F9] text-xs font-display font-semibold flex items-center justify-center">
                    {(profile?.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </span>
                  <span className="text-xs font-medium text-[#F1F5F9] max-w-[110px] truncate">
                    {profile?.displayName || user.email?.split('@')[0]}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#94A3B8] transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-0 mt-2 w-52 bg-[#131821]/97 border border-white/[0.12] rounded-xl shadow-[0_24px_50px_-12px_rgba(0,0,0,0.92)] py-1.5 z-50"
                    >
                      {[
                        { label: t.nav.dashboard, target: 'dashboard' as PageRoute },
                        { label: t.nav.upload, target: 'upload' as PageRoute },
                        { label: t.nav.seller, target: 'seller' as PageRoute },
                        { label: t.nav.wallet, target: 'wallet' as PageRoute },
                        { label: t.nav.messages, target: 'messages' as PageRoute },
                        { label: t.nav.purchases, target: 'purchases' as PageRoute },
                        { label: t.nav.settings, target: 'settings' as PageRoute },
                        ...(isAdmin ? [{ label: t.nav.admin, target: 'admin' as PageRoute }] : []),
                      ].map((entry) => (
                        <button
                          key={entry.target}
                          type="button"
                          onClick={() => handleNav(entry.target)}
                          className={`w-full text-left px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                            route === entry.target
                              ? 'text-[#F1F5F9] bg-[#7DD3FC]/15'
                              : 'text-[#F1F5F9]/85 hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          {entry.label}
                        </button>
                      ))}
                      <div className="my-1.5 border-t border-white/[0.08]" />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-medium text-[#7DD3FC] hover:bg-[#7DD3FC]/12 cursor-pointer transition-colors"
                      >
                        {t.nav.signOut}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div className="hidden md:flex items-center gap-2 ml-1">
              <button
                type="button"
                onClick={() => handleNav('login')}
                className="px-3.5 py-2 text-xs font-medium text-[#F1F5F9]/90 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.nav.signIn}
              </button>
              <button
                type="button"
                onClick={() => handleNav('register')}
                className="vc-btn-primary px-4 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.nav.register}
              </button>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 text-[#F1F5F9] hover:bg-white/[0.06] rounded-lg cursor-pointer transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Smooth Animated Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden border-t border-white/[0.08] bg-[#0E1116]/98 px-5 py-5 space-y-1.5 shadow-2xl"
          >
            {navItems.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                  route === item.target
                    ? 'bg-[#7DD3FC]/16 text-[#F1F5F9] border border-[#7DD3FC]/30'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-white/[0.04]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-3 mt-2 border-t border-white/[0.08] flex items-center gap-2">
              {(['en', 'ru', 'ka'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLanguageChange(code)}
                  className={`px-3.5 py-2 text-xs font-mono font-medium rounded-lg cursor-pointer transition-colors ${
                    language === code
                      ? 'bg-[#0284C7] text-white'
                      : 'bg-[#171D28] text-[#94A3B8] border border-white/[0.08]'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="pt-3 mt-2 border-t border-white/[0.08] flex flex-col gap-2">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('dashboard')}
                    className="w-full text-left px-3.5 py-2.5 text-sm text-[#F1F5F9] rounded-lg bg-[#171D28] border border-white/[0.06] cursor-pointer"
                  >
                    {t.nav.dashboard}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('upload')}
                    className="w-full text-left px-3.5 py-2.5 text-sm text-[#F1F5F9] rounded-lg bg-[#171D28] border border-white/[0.06] cursor-pointer"
                  >
                    {t.nav.upload}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('wallet')}
                    className="w-full text-left px-3.5 py-2.5 text-sm text-[#F1F5F9] rounded-lg bg-[#171D28] border border-white/[0.06] cursor-pointer"
                  >
                    {t.nav.wallet}
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleNav('admin')}
                      className="w-full text-left px-3.5 py-2.5 text-sm text-[#F1F5F9] rounded-lg bg-[#171D28] border border-[#7DD3FC]/30 cursor-pointer"
                    >
                      {t.nav.admin}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="w-full text-left px-3.5 py-2.5 text-sm font-medium text-[#7DD3FC] cursor-pointer"
                  >
                    {t.nav.signOut}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleNav('login')}
                    className="vc-btn-secondary py-2.5 text-sm font-medium rounded-lg cursor-pointer"
                  >
                    {t.nav.signIn}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('register')}
                    className="vc-btn-primary py-2.5 text-sm font-medium rounded-lg cursor-pointer"
                  >
                    {t.nav.register}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
