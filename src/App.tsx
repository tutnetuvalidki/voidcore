import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { auth, db, ADMIN_BOOTSTRAP_EMAIL, handleFirestoreError, OperationType } from './firebase';
import { TRANSLATIONS } from './i18n';
import { SEED_SOFTWARE, SEED_PUBLICATIONS, SEED_DISCUSSIONS, SEED_DEVELOPERS } from './data/seedData';
import { getNftGiftById, type NftGiftDefinition, type NftGiftIconKey, type NftGiftRarity, type NftTheme } from './data/nftGifts';
import {
  calculateOrderBreakdown,
  calculateSellerPayout,
  formatPaymentMethodLabel,
  buildThreadId,
  isValidUsername,
  isNftPromoActive,
  getNftCheckoutPrice,
  isSafeGameUrl,
  normalizeAdminScopes,
  hasScopeAccess,
  computeWarningStrike,
  MAX_WARNINGS_BEFORE_BAN,
} from './utils/voidcoreLogic';
import { getCurrentSeasonKey, validateNftBid } from './utils/platformLogic';
import {
  extractReferralFromUrl,
  generateReferralCode,
  normalizePromoCode,
  sanitizeShowroomIds,
} from './utils/growthLogic';
import { PLATFORM_COPY } from './data/platformI18n';
import { GROWTH_COPY } from './data/growthI18n';
import { Ban, CheckCircle2 } from 'lucide-react';
import type {
  AdminScope,
  Language,
  PageRoute,
  PublicProfile,
  SoftwareProduct,
  Publication,
  Discussion,
  CartItem,
  OrderRecord,
  PaymentMethodRecord,
  SellerPublicPayout,
  SellerSaleRecord,
  NftGiftRecord,
  NftMarketListing,
  NftMarketSaleType,
  CustomNftSubmission,
  JokeCategory,
  JokeRecord,
  ServiceCategory,
  ServiceListing,
  ServiceOrderRecord,
  ServiceOrderStatus,
  ServiceReviewRecord,
  GameGenre,
  GameListing,
  GameScoreRecord,
  MiniGameId,
  GlobalChatMessage,
  ModerationWarningRecord,
  DirectMessage,
  AppNotification,
  SoftwareCollection,
  PromoCodeRecord,
  SoftwareBundle,
  DeveloperTeam,
  RoadmapIdea,
  RoadmapStatus,
  NftCraftLog,
  HackathonEvent,
  HackathonSubmission,
  BountyTask,
  BountyApplication,
  SoftwareChangelogEntry,
  CodeSnippetRecord,
  SnippetLanguage,
} from './types';
import { SEED_BOUNTIES, SEED_HACKATHONS, SEED_SNIPPETS } from './utils/ecosystemLogic';

import { ErrorBoundary } from './components/ErrorBoundary';
import { Voidcore3DStage } from './components/Voidcore3DStage';
import { ExhibitionDock } from './components/ExhibitionDock';
import { CustomCursor } from './components/CustomCursor';
import { CinematicIntro } from './components/CinematicIntro';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { AmbientSynthDock } from './components/AmbientSynthDock';
import { DevTerminalModal } from './components/DevTerminalModal';
import { ModerationActionModal, type ModerationTarget } from './components/ModerationActionModal';
import { WOW_COPY } from './data/wowI18n';
import { SECRET_ARTIFACTS, matchesKonamiSuffix } from './utils/wowLogic';
import type { ExhibitId, MaterialFinish } from './three/types';

import { HomeView } from './views/HomeView';
import { MarketplaceView } from './views/MarketplaceView';
import { ServicesView } from './views/ServicesView';
import { GamesView } from './views/GamesView';
import { SoftwareDetailView } from './views/SoftwareDetailView';
import { SoftwareUploadView } from './views/SoftwareUploadView';
import { AuthViews } from './views/AuthViews';
import { CommunityViews } from './views/CommunityViews';
import { ArticlesViews } from './views/ArticlesViews';
import { DevelopersViews } from './views/DevelopersViews';
import { CommerceViews } from './views/CommerceViews';
import { WalletView } from './views/WalletView';
import { AccountViews } from './views/AccountViews';
import { AdminDashboardView } from './views/AdminDashboardView';
import { LegalViews } from './views/LegalViews';
import { RoadmapView } from './views/RoadmapView';

const INTRO_SEEN_KEY = 'voidcore_intro_seen_v1';
const LANG_KEY = 'voidcore_lang_v1';

function parseHashRoute(): { route: PageRoute; param?: string } {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return { route: 'home' };
  const [rawRoute, rawParam] = hash.split('/');
  const validRoutes: PageRoute[] = [
    'home', 'marketplace', 'services', 'games', 'roadmap', 'software-detail', 'upload', 'developers', 'developer-profile',
    'community', 'discussion-detail', 'articles', 'article-detail', 'login', 'register',
    'forgot-password', 'dashboard', 'profile', 'settings', 'messages', 'notifications',
    'cart', 'checkout', 'purchases', 'seller', 'wallet', 'admin', 'terms', 'privacy', 'cookies',
    'refund', 'distribution', 'acceptable-use', 'dmca', 'report', 'contact',
  ];
  if (validRoutes.includes(rawRoute as PageRoute)) {
    return { route: rawRoute as PageRoute, param: rawParam ? decodeURIComponent(rawParam) : undefined };
  }
  return { route: 'home' };
}

function VoidcoreApp() {
  const initialHash = useMemo(() => parseHashRoute(), []);
  const [route, setRoute] = useState<PageRoute>(initialHash.route);
  const [routeParam, setRouteParam] = useState<string | undefined>(initialHash.param);
  const [marketplaceCategory, setMarketplaceCategory] = useState<string>('All');

  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY) as Language | null;
      if (saved === 'en' || saved === 'ru' || saved === 'ka') return saved;
    } catch {
      // Ignore
    }
    return 'en';
  });

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    return true;
  });
  const [introShort, setIntroShort] = useState<boolean>(() => {
    try {
      return localStorage.getItem(INTRO_SEEN_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [paymentsConfigured, setPaymentsConfigured] = useState(false);

  // Interactive 3D Exhibition stage state
  const [activeExhibit, setActiveExhibit] = useState<ExhibitId>('core');
  const [materialFinish, setMaterialFinish] = useState<MaterialFinish>('titanium');
  const [exploded, setExploded] = useState(0);
  const [autoRotate3D, setAutoRotate3D] = useState(true);
  const [dockOpen, setDockOpen] = useState(false);
  const [zenMode3D, setZenMode3D] = useState(false);
  const [cameraResetSignal, setCameraResetSignal] = useState(0);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [adminScopes, setAdminScopes] = useState<AdminScope[]>([]);
  const [warnings, setWarnings] = useState<ModerationWarningRecord[]>([]);
  const [modTarget, setModTarget] = useState<ModerationTarget | null>(null);

  const [software, setSoftware] = useState<SoftwareProduct[]>(SEED_SOFTWARE);
  const [publications, setPublications] = useState<Publication[]>(SEED_PUBLICATIONS);
  const [discussions, setDiscussions] = useState<Discussion[]>(SEED_DISCUSSIONS);
  const [developers, setDevelopers] = useState<PublicProfile[]>(SEED_DEVELOPERS);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodRecord[]>([]);
  const [sellerPayouts, setSellerPayouts] = useState<Record<string, SellerPublicPayout>>({});
  const [sellerSales, setSellerSales] = useState<SellerSaleRecord[]>([]);
  const [nftGifts, setNftGifts] = useState<NftGiftRecord[]>([]);
  const [customNfts, setCustomNfts] = useState<CustomNftSubmission[]>([]);
  const [jokes, setJokes] = useState<JokeRecord[]>([]);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [serviceOrders, setServiceOrders] = useState<ServiceOrderRecord[]>([]);
  const [serviceReviews, setServiceReviews] = useState<ServiceReviewRecord[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_service_reviews_v1');
      return raw ? (JSON.parse(raw) as ServiceReviewRecord[]) : [];
    } catch {
      return [];
    }
  });
  const [games, setGames] = useState<GameListing[]>([]);
  const [gameScores, setGameScores] = useState<GameScoreRecord[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_game_scores_v1');
      return raw ? (JSON.parse(raw) as GameScoreRecord[]) : [];
    } catch {
      return [];
    }
  });
  const [nftMarketListings, setNftMarketListings] = useState<NftMarketListing[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_nft_market_v1');
      return raw ? (JSON.parse(raw) as NftMarketListing[]) : [];
    } catch {
      return [];
    }
  });
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [activeRecipient, setActiveRecipient] = useState<PublicProfile | null>(null);

  const [softwareCollections, setSoftwareCollections] = useState<SoftwareCollection[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_collections_v1');
      return raw ? (JSON.parse(raw) as SoftwareCollection[]) : [];
    } catch {
      return [];
    }
  });
  const [promoCodes, setPromoCodes] = useState<PromoCodeRecord[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_promos_v1');
      return raw ? (JSON.parse(raw) as PromoCodeRecord[]) : [];
    } catch {
      return [];
    }
  });
  const [softwareBundles, setSoftwareBundles] = useState<SoftwareBundle[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_bundles_v1');
      return raw ? (JSON.parse(raw) as SoftwareBundle[]) : [];
    } catch {
      return [];
    }
  });
  const [teams, setTeams] = useState<DeveloperTeam[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_teams_v1');
      return raw ? (JSON.parse(raw) as DeveloperTeam[]) : [];
    } catch {
      return [];
    }
  });
  const [roadmapIdeas, setRoadmapIdeas] = useState<RoadmapIdea[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_roadmap_v1');
      return raw ? (JSON.parse(raw) as RoadmapIdea[]) : [];
    } catch {
      return [];
    }
  });
  const [craftLogs, setCraftLogs] = useState<NftCraftLog[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_craft_logs_v1');
      return raw ? (JSON.parse(raw) as NftCraftLog[]) : [];
    } catch {
      return [];
    }
  });
  const [hackathons, setHackathons] = useState<HackathonEvent[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_hackathons_v1');
      const parsed = raw ? (JSON.parse(raw) as HackathonEvent[]) : [];
      return parsed.length > 0 ? parsed : SEED_HACKATHONS;
    } catch {
      return SEED_HACKATHONS;
    }
  });
  const [bounties, setBounties] = useState<BountyTask[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_bounties_v1');
      const parsed = raw ? (JSON.parse(raw) as BountyTask[]) : [];
      return parsed.length > 0 ? parsed : SEED_BOUNTIES;
    } catch {
      return SEED_BOUNTIES;
    }
  });
  const [changelogEntries, setChangelogEntries] = useState<SoftwareChangelogEntry[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_changelogs_v1');
      return raw ? (JSON.parse(raw) as SoftwareChangelogEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [codeSnippets, setCodeSnippets] = useState<CodeSnippetRecord[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_snippets_v1');
      const parsed = raw ? (JSON.parse(raw) as CodeSnippetRecord[]) : [];
      return parsed.length > 0 ? parsed : SEED_SNIPPETS;
    } catch {
      return SEED_SNIPPETS;
    }
  });
  const [subscribedSoftwareIds, setSubscribedSoftwareIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_release_subs_guest');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [synthToggleSignal, setSynthToggleSignal] = useState(0);
  const [unlockedSecretIds, setUnlockedSecretIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('voidcore_secrets_v1');
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const konamiBufferRef = useRef<string[]>([]);

  // Auto-capture ?ref=CODE into localStorage for referral attribution on sign-in
  useEffect(() => {
    try {
      const captured = extractReferralFromUrl(window.location.search);
      if (captured) {
        localStorage.setItem('voidcore_pending_ref_v1', captured);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const key = `voidcore_release_subs_${user?.uid || 'guest'}`;
    try {
      const raw = localStorage.getItem(key);
      setSubscribedSoftwareIds(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setSubscribedSoftwareIds([]);
    }
  }, [user?.uid]);

  const isRootOwner = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase()
  );
  const isFullAdmin = hasScopeAccess(isRootOwner, adminScopes, 'full');
  const canModerateSales = hasScopeAccess(isRootOwner, adminScopes, 'sales');
  const canModerateServices = hasScopeAccess(isRootOwner, adminScopes, 'services');
  const canModerateChat = hasScopeAccess(isRootOwner, adminScopes, 'chat');
  const isAdmin = isRootOwner || adminScopes.length > 0;
  const isBanned = Boolean(user && profile?.isBanned);

  const communityDefs: NftGiftDefinition[] = useMemo(
    () =>
      customNfts
        .filter((c) => c.status === 'approved')
        .map((c) => ({
          id: c.id,
          serialPrefix: 'CM',
          name: c.name,
          nameRu: c.name,
          nameKa: c.name,
          description: c.description,
          descriptionRu: c.description,
          descriptionKa: c.description,
          rarity: c.rarity,
          theme: c.theme,
          postPromoPrice: c.price,
          maxSupply: c.maxSupply,
          accentHex: c.accentHex,
          glowHex: `${c.accentHex}40`,
          iconKey: c.iconKey as NftGiftIconKey,
          isCommunity: true,
          creatorName: c.creatorName,
        })),
    [customNfts]
  );

  const t = TRANSLATIONS[language];

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const unlockSecret = useCallback(
    (secretId: string) => {
      const def = SECRET_ARTIFACTS.find((a) => a.id === secretId);
      if (!def) return;
      setUnlockedSecretIds((prev) => {
        if (prev.includes(secretId)) return prev;
        const next = [...prev, secretId];
        try {
          localStorage.setItem('voidcore_secrets_v1', JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        const title =
          language === 'ru' ? def.titleRu : language === 'ka' ? def.titleKa : def.titleEn;
        notify(`${WOW_COPY[language].secretFoundToast}: ${title} (+${def.rewardXp} XP)`);
        return next;
      });
    },
    [language, notify]
  );

  // Global hotkeys (Ctrl+~/Ctrl+` terminal toggle, Konami sequence, 5 rapid logo clicks)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === '`' || e.key === '~' || e.code === 'Backquote')) {
        e.preventDefault();
        setTerminalOpen((v) => !v);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const nextBuf = [...konamiBufferRef.current, e.key].slice(-10);
      konamiBufferRef.current = nextBuf;
      if (matchesKonamiSuffix(nextBuf)) {
        konamiBufferRef.current = [];
        unlockSecret('konami-key');
      }
    };
    const onLogoFive = () => unlockSecret('five-clicks');
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('voidcore:logo5', onLogoFive);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('voidcore:logo5', onLogoFive);
    };
  }, [unlockSecret]);

  const navigate = useCallback((nextRoute: PageRoute, param?: string) => {
    setRoute(nextRoute);
    setRouteParam(param);
    setZenMode3D(false);
    if (nextRoute === 'home') setActiveExhibit('core');
    else if (nextRoute === 'marketplace' || nextRoute === 'software-detail' || nextRoute === 'upload') setActiveExhibit('marketplace');
    else if (nextRoute === 'services') setActiveExhibit('services');
    else if (nextRoute === 'games') setActiveExhibit('games');
    else if (nextRoute === 'community' || nextRoute === 'discussion-detail' || nextRoute === 'developers' || nextRoute === 'developer-profile') setActiveExhibit('gallery');
    else if (nextRoute === 'wallet' || nextRoute === 'seller' || nextRoute === 'cart' || nextRoute === 'checkout' || nextRoute === 'purchases' || nextRoute === 'admin') setActiveExhibit('vault');
    window.location.hash = param ? `${nextRoute}/${encodeURIComponent(param)}` : nextRoute;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore
    }
  };

  const handleIntroComplete = () => {
    setShowIntro(false);
    setIntroShort(true);
    try {
      localStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore
    }
  };

  // Fetch honest server config status (payments / antivirus) when backed by Node server
  useEffect(() => {
    if (import.meta.env.VITE_STATIC_HOST === 'true') {
      setPaymentsConfigured(false);
      return;
    }
    fetch('/api/config/status')
      .then((r) => {
        if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) {
          return null;
        }
        return r.json();
      })
      .then((data) => setPaymentsConfigured(Boolean(data?.payments?.configured)))
      .catch(() => setPaymentsConfigured(false));
  }, []);

  // Keyboard shortcut Cmd/Ctrl+K for global search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Sync browser hash navigation
  useEffect(() => {
    const onHash = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      setRouteParam(parsed.param);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Ensure user profile & private doc exist
  const ensureUserProfile = useCallback(
    async (
      firebaseUser: User,
      extra?: { username?: string; acceptedTerms?: boolean; acceptedPrivacy?: boolean; ageConfirmed?: boolean }
    ) => {
      const pubRef = doc(db, 'publicProfiles', firebaseUser.uid);
      const privRef = doc(db, 'users', firebaseUser.uid);
      try {
        const pubSnap = await getDoc(pubRef);
        const safeBase = (extra?.username || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'member')
          .replace(/[^a-zA-Z0-9_-]/g, '')
          .slice(0, 28);
        const validHandle = isValidUsername(safeBase) ? safeBase : `user_${firebaseUser.uid.slice(0, 8)}`;

        if (!pubSnap.exists()) {
          const initialRefCode = generateReferralCode(firebaseUser.uid, validHandle);
          let pendingRef = '';
          try {
            pendingRef = normalizePromoCode(localStorage.getItem('voidcore_pending_ref_v1') || '');
          } catch {
            pendingRef = '';
          }
          if (pendingRef === initialRefCode) pendingRef = '';
          await setDoc(pubRef, {
            uid: firebaseUser.uid,
            username: validHandle,
            displayName: (firebaseUser.displayName || validHandle).slice(0, 64),
            bio: '',
            avatarUrl: '',
            country: '',
            website: '',
            role: 'member',
            reputation: 0,
            followersCount: 0,
            softwareCount: 0,
            publicationsCount: 0,
            isBanned: false,
            warningsCount: 0,
            banReason: '',
            referralCode: initialRefCode,
            referredBy: pendingRef,
            showroomLighting: 'crimson',
            showroomPodium: 'obsidian',
            showroomMood: 'vault',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        const privSnap = await getDoc(privRef);
        if (!privSnap.exists()) {
          await setDoc(privRef, {
            uid: firebaseUser.uid,
            email: (firebaseUser.email || 'user@voidcore.local').slice(0, 200),
            username: validHandle,
            acceptedTerms: extra?.acceptedTerms ?? true,
            acceptedPrivacy: extra?.acceptedPrivacy ?? true,
            ageConfirmed: extra?.ageConfirmed ?? true,
            showCountry: false,
            allowDirectMessages: true,
            blockedUserIds: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const freshPub = await getDoc(pubRef);
        if (freshPub.exists()) {
          const d = freshPub.data();
          const loaded: PublicProfile = {
            uid: String(d.uid),
            username: String(d.username),
            displayName: String(d.displayName),
            bio: String(d.bio || ''),
            avatarUrl: String(d.avatarUrl || ''),
            country: String(d.country || ''),
            website: String(d.website || ''),
            role: d.role,
            reputation: Number(d.reputation || 0),
            followersCount: Number(d.followersCount || 0),
            softwareCount: Number(d.softwareCount || 0),
            publicationsCount: Number(d.publicationsCount || 0),
            isBanned: Boolean(d.isBanned),
            warningsCount: Number(d.warningsCount || 0),
            banReason: String(d.banReason || ''),
            shelfNftIds: Array.isArray(d.shelfNftIds)
              ? d.shelfNftIds.filter((x: unknown): x is string => typeof x === 'string').slice(0, 12)
              : [],
            avatarFrame: String(d.avatarFrame || 'obsidian'),
            bannerTheme: String(d.bannerTheme || 'void'),
            statusText: String(d.statusText || ''),
            referralCode: String(d.referralCode || generateReferralCode(String(d.uid), String(d.username || ''))),
            referredBy: String(d.referredBy || ''),
            showroomLighting: String(d.showroomLighting || 'crimson'),
            showroomPodium: String(d.showroomPodium || 'obsidian'),
            showroomMood: String(d.showroomMood || 'vault'),
            createdAt: d.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: d.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
          setProfile(loaded);
          setDevelopers((prev) => (prev.some((x) => x.uid === loaded.uid) ? prev : [loaded, ...prev]));
        }
      } catch (err) {
        console.error('Profile sync warning:', err);
      }
    },
    []
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        const emailAdmin = Boolean(u.emailVerified && u.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase());
        if (emailAdmin) {
          setAdminScopes(['full']);
        } else {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', u.uid));
            if (adminDoc.exists()) {
              setAdminScopes(normalizeAdminScopes(adminDoc.data().scopes));
            } else {
              setAdminScopes([]);
            }
          } catch {
            setAdminScopes([]);
          }
        }
        await ensureUserProfile(u);
      } else {
        setProfile(null);
        setAdminScopes([]);
        setWarnings([]);
        setModTarget(null);
        setCart([]);
        setOrders([]);
        setPaymentMethods([]);
        setSellerSales([]);
        setFavoriteIds(new Set());
        setFollowingIds(new Set());
        setMessages([]);
        setNotifications([]);
        setServiceOrders([]);
        setCustomNfts((prev) => prev.filter((item) => item.status === 'approved'));
        setServices((prev) => prev.filter((item) => item.status === 'active'));
        setSoftware((prev) => prev.filter((item) => item.status === 'published'));
      }
    });
    return unsub;
  }, [ensureUserProfile]);

  // Load public Firestore content merged gracefully with seed data
  useEffect(() => {
    const loadPublicCatalog = async () => {
      try {
        const [swSnap, pubSnap, discSnap, devSnap, payoutSnap, giftSnap, customNftSnap, jokeSnap, serviceSnap, gameSnap] =
          await Promise.all([
            getDocs(query(collection(db, 'software'), where('status', '==', 'published'), limit(40))),
            getDocs(query(collection(db, 'publications'), where('status', '==', 'published'), limit(30))),
            getDocs(query(collection(db, 'discussions'), orderBy('createdAt', 'desc'), limit(40))),
            getDocs(query(collection(db, 'publicProfiles'), limit(40))),
            getDocs(query(collection(db, 'sellerPayouts'), limit(60))),
            getDocs(query(collection(db, 'nftGifts'), orderBy('createdAt', 'desc'), limit(120))),
            getDocs(query(collection(db, 'customNfts'), where('status', '==', 'approved'), limit(80))),
            getDocs(query(collection(db, 'jokes'), orderBy('createdAt', 'desc'), limit(60))),
            getDocs(query(collection(db, 'services'), where('status', '==', 'active'), limit(60))),
            getDocs(query(collection(db, 'games'), orderBy('playsCount', 'desc'), limit(60))),
          ]);

        const mergeById = <T extends { id?: string; uid?: string }>(seed: T[], live: T[], key: 'id' | 'uid'): T[] => {
          const map = new Map<string, T>();
          for (const s of seed) map.set(String(s[key]), s);
          for (const l of live) map.set(String(l[key]), l);
          return Array.from(map.values());
        };

        const liveSw: SoftwareProduct[] = swSnap.docs.map((d) => {
          const x = d.data();
          return {
            ...(x as Omit<SoftwareProduct, 'id' | 'createdAt' | 'updatedAt'>),
            id: d.id,
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        setSoftware(mergeById(SEED_SOFTWARE, liveSw, 'id'));

        const livePubs: Publication[] = pubSnap.docs.map((d) => {
          const x = d.data();
          return {
            ...(x as Omit<Publication, 'id' | 'createdAt' | 'updatedAt'>),
            id: d.id,
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        setPublications(mergeById(SEED_PUBLICATIONS, livePubs, 'id'));

        const liveDisc: Discussion[] = discSnap.docs.map((d) => {
          const x = d.data();
          return {
            ...(x as Omit<Discussion, 'id' | 'createdAt' | 'updatedAt'>),
            id: d.id,
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        setDiscussions(mergeById(SEED_DISCUSSIONS, liveDisc, 'id'));

        const liveDevs: PublicProfile[] = devSnap.docs.map((d) => {
          const x = d.data();
          return {
            ...(x as Omit<PublicProfile, 'createdAt' | 'updatedAt'>),
            uid: d.id,
            warningsCount: Number(x.warningsCount || 0),
            banReason: String(x.banReason || ''),
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        setDevelopers(mergeById(SEED_DEVELOPERS, liveDevs, 'uid'));

        const payoutMap: Record<string, SellerPublicPayout> = {};
        for (const d of payoutSnap.docs) {
          const x = d.data();
          payoutMap[d.id] = {
            sellerId: String(x.sellerId || d.id),
            cryptoNetwork: x.cryptoNetwork,
            walletAddress: String(x.walletAddress || ''),
            label: String(x.label || ''),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        }
        setSellerPayouts(payoutMap);

        const liveGifts: NftGiftRecord[] = giftSnap.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            giftId: String(x.giftId || ''),
            giftName: String(x.giftName || ''),
            rarity: x.rarity,
            editionNumber: Number(x.editionNumber || 1),
            senderId: String(x.senderId || ''),
            senderName: String(x.senderName || 'Member'),
            recipientId: String(x.recipientId || ''),
            recipientName: String(x.recipientName || 'Member'),
            discussionId: String(x.discussionId || ''),
            replyId: String(x.replyId || ''),
            message: String(x.message || ''),
            isFreePromo: Boolean(x.isFreePromo),
            pricePaid: Number(x.pricePaid || 0),
            currency: 'USD',
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        setNftGifts(liveGifts);

        const liveCustomNfts: CustomNftSubmission[] = customNftSnap.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            name: String(x.name || ''),
            description: String(x.description || ''),
            theme: x.theme,
            rarity: x.rarity,
            iconKey: String(x.iconKey || 'Hexagon'),
            accentHex: String(x.accentHex || '#7DD3FC'),
            maxSupply: Number(x.maxSupply || 50),
            price: Number(x.price || 0),
            creatorId: String(x.creatorId || ''),
            creatorName: String(x.creatorName || 'Member'),
            status: x.status,
            adminNote: String(x.adminNote || ''),
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        setCustomNfts(liveCustomNfts);

        const liveJokes: JokeRecord[] = jokeSnap.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            category: x.category,
            text: String(x.text || ''),
            authorId: String(x.authorId || ''),
            authorName: String(x.authorName || 'Member'),
            likesCount: Number(x.likesCount || 0),
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        setJokes(liveJokes);

        const liveServices: ServiceListing[] = serviceSnap.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            title: String(x.title || ''),
            category: x.category,
            description: String(x.description || ''),
            priceType: x.priceType,
            price: Number(x.price || 0),
            currency: 'USD',
            deliveryDays: Number(x.deliveryDays || 1),
            contactNote: String(x.contactNote || ''),
            sellerId: String(x.sellerId || ''),
            sellerName: String(x.sellerName || 'Developer'),
            status: x.status,
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        setServices(liveServices);

        const liveGames: GameListing[] = gameSnap.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            title: String(x.title || ''),
            genre: x.genre,
            description: String(x.description || ''),
            gameUrl: String(x.gameUrl || ''),
            controlsHint: String(x.controlsHint || ''),
            accentHex: String(x.accentHex || '#7DD3FC'),
            creatorId: String(x.creatorId || ''),
            creatorName: String(x.creatorName || 'Developer'),
            playsCount: Number(x.playsCount || 0),
            likesCount: Number(x.likesCount || 0),
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        setGames(liveGames);

        // Non-blocking load for new public collections (leaderboard, NFT market, reviews, growth features)
        const [
          scoresRes,
          marketRes,
          reviewsRes,
          colRes,
          promoRes,
          bundleRes,
          teamRes,
          roadmapRes,
          craftRes,
          hackRes,
          bountyRes,
          changelogRes,
          snippetRes,
        ] = await Promise.allSettled([
          getDocs(query(collection(db, 'gameScores'), orderBy('score', 'desc'), limit(120))),
          getDocs(query(collection(db, 'nftMarketListings'), orderBy('createdAt', 'desc'), limit(100))),
          getDocs(query(collection(db, 'serviceReviews'), orderBy('createdAt', 'desc'), limit(100))),
          getDocs(query(collection(db, 'softwareCollections'), orderBy('createdAt', 'desc'), limit(80))),
          getDocs(query(collection(db, 'promoCodes'), orderBy('createdAt', 'desc'), limit(80))),
          getDocs(query(collection(db, 'softwareBundles'), orderBy('createdAt', 'desc'), limit(60))),
          getDocs(query(collection(db, 'teams'), orderBy('createdAt', 'desc'), limit(60))),
          getDocs(query(collection(db, 'roadmapIdeas'), orderBy('createdAt', 'desc'), limit(100))),
          getDocs(query(collection(db, 'nftCraftLogs'), orderBy('createdAt', 'desc'), limit(80))),
          getDocs(query(collection(db, 'hackathons'), orderBy('createdAt', 'desc'), limit(40))),
          getDocs(query(collection(db, 'bounties'), orderBy('createdAt', 'desc'), limit(80))),
          getDocs(query(collection(db, 'softwareChangelogs'), orderBy('createdAt', 'desc'), limit(120))),
          getDocs(query(collection(db, 'codeSnippets'), orderBy('createdAt', 'desc'), limit(100))),
        ]);
        if (scoresRes.status === 'fulfilled' && scoresRes.value.docs.length > 0) {
          setGameScores(
            scoresRes.value.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                gameId: String(x.gameId || 'snake') as MiniGameId,
                userId: String(x.userId || ''),
                userName: String(x.userName || 'Player'),
                score: Number(x.score || 0),
                seasonKey: String(x.seasonKey || getCurrentSeasonKey()),
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            })
          );
        }
        if (marketRes.status === 'fulfilled' && marketRes.value.docs.length > 0) {
          setNftMarketListings(
            marketRes.value.docs.map((d) => {
              const x = d.data();
              const ts = x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString();
              return {
                id: d.id,
                giftTxId: String(x.giftTxId || ''),
                giftId: String(x.giftId || ''),
                giftName: String(x.giftName || ''),
                rarity: (x.rarity || 'Common') as NftGiftRarity,
                editionNumber: Number(x.editionNumber || 1),
                sellerId: String(x.sellerId || ''),
                sellerName: String(x.sellerName || 'Member'),
                saleType: (x.saleType === 'auction' ? 'auction' : 'fixed') as NftMarketSaleType,
                price: Number(x.price || 0),
                highestBid: Number(x.highestBid || 0),
                highestBidderId: String(x.highestBidderId || ''),
                highestBidderName: String(x.highestBidderName || ''),
                bidCount: Number(x.bidCount || 0),
                status: (x.status || 'active') as NftMarketListing['status'],
                endsAt: String(x.endsAt || ''),
                createdAt: ts,
                updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || ts,
              };
            })
          );
        }
        if (reviewsRes.status === 'fulfilled' && reviewsRes.value.docs.length > 0) {
          setServiceReviews(
            reviewsRes.value.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                orderId: String(x.orderId || ''),
                serviceId: String(x.serviceId || ''),
                sellerId: String(x.sellerId || ''),
                authorId: String(x.authorId || ''),
                authorName: String(x.authorName || 'Client'),
                rating: Number(x.rating || 5),
                comment: String(x.comment || ''),
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            })
          );
        }
        if (colRes.status === 'fulfilled' && colRes.value.docs.length > 0) {
          setSoftwareCollections(
            colRes.value.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                userId: String(x.userId || x.ownerId || ''),
                authorName: String(x.authorName || x.ownerName || 'Member'),
                title: String(x.title || ''),
                description: String(x.description || ''),
                softwareIds: Array.isArray(x.softwareIds) ? x.softwareIds.filter((s: unknown): s is string => typeof s === 'string') : [],
                isPublic: Boolean(x.isPublic),
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
                updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            })
          );
        }
        if (promoRes.status === 'fulfilled' && promoRes.value.docs.length > 0) {
          setPromoCodes(
            promoRes.value.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                code: String(x.code || ''),
                sellerId: String(x.sellerId || 'PLATFORM'),
                sellerName: String(x.sellerName || 'VOIDCORE'),
                discountPercent: Number(x.discountPercent || 10),
                maxUses: Number(x.maxUses || 0),
                usedCount: Number(x.usedCount || 0),
                active: Boolean(x.active),
                expiresAt: String(x.expiresAt || ''),
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            })
          );
        }
        if (bundleRes.status === 'fulfilled' && bundleRes.value.docs.length > 0) {
          setSoftwareBundles(
            bundleRes.value.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                sellerId: String(x.sellerId || ''),
                sellerName: String(x.sellerName || 'Seller'),
                title: String(x.title || ''),
                description: String(x.description || ''),
                softwareIds: Array.isArray(x.softwareIds) ? x.softwareIds.filter((s: unknown): s is string => typeof s === 'string') : [],
                discountPercent: Number(x.discountPercent || 15),
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            })
          );
        }
        if (teamRes.status === 'fulfilled' && teamRes.value.docs.length > 0) {
          setTeams(
            teamRes.value.docs.map((d) => {
              const x = d.data();
              const ts = x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString();
              return {
                id: d.id,
                name: String(x.name || ''),
                tag: String(x.tag || ''),
                description: String(x.description || ''),
                accentHex: String(x.accentHex || '#7DD3FC'),
                ownerId: String(x.ownerId || ''),
                ownerName: String(x.ownerName || 'Founder'),
                memberIds: Array.isArray(x.memberIds) ? x.memberIds.filter((s: unknown): s is string => typeof s === 'string') : [],
                createdAt: ts,
                updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || ts,
              };
            })
          );
        }
        if (roadmapRes.status === 'fulfilled' && roadmapRes.value.docs.length > 0) {
          const validCats: RoadmapIdea['category'][] = ['core', 'marketplace', 'services', 'games', 'nft', 'ui'];
          setRoadmapIdeas(
            roadmapRes.value.docs.map((d) => {
              const x = d.data();
              const statusRaw = String(x.status || 'planned');
              const status: RoadmapStatus =
                statusRaw === 'in_progress' || statusRaw === 'done' ? statusRaw : 'planned';
              const catRaw = String(x.category || 'marketplace') as RoadmapIdea['category'];
              const category: RoadmapIdea['category'] = validCats.includes(catRaw) ? catRaw : 'marketplace';
              return {
                id: d.id,
                authorId: String(x.authorId || ''),
                authorName: String(x.authorName || 'Member'),
                title: String(x.title || ''),
                description: String(x.description || ''),
                category,
                status,
                votesCount: Number(x.votesCount || 0),
                voterIds: Array.isArray(x.voterIds)
                  ? x.voterIds.filter((s: unknown): s is string => typeof s === 'string')
                  : [],
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
                updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            })
          );
        }
        if (craftRes.status === 'fulfilled' && craftRes.value.docs.length > 0) {
          setCraftLogs(
            craftRes.value.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                userId: String(x.userId || ''),
                userName: String(x.userName || 'Member'),
                sourceGiftIds: Array.isArray(x.sourceGiftIds) ? x.sourceGiftIds.map(String) : [],
                sourceRarity: (x.sourceRarity || 'Common') as NftCraftLog['sourceRarity'],
                resultGiftId: String(x.resultGiftId || ''),
                resultGiftName: String(x.resultGiftName || ''),
                resultRarity: (x.resultRarity || 'Rare') as NftCraftLog['resultRarity'],
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            })
          );
        }
        if (hackRes.status === 'fulfilled' && hackRes.value.docs.length > 0) {
          setHackathons(
            hackRes.value.docs.map((d) => {
              const x = d.data();
              const ts = x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString();
              return {
                id: d.id,
                title: String(x.title || ''),
                description: String(x.description || ''),
                theme: String(x.theme || ''),
                prizeBadge: String(x.prizeBadge || ''),
                rewardXp: Number(x.rewardXp || 0),
                endsAt: String(x.endsAt || ''),
                status: (x.status || 'active') as HackathonEvent['status'],
                creatorId: String(x.creatorId || ''),
                creatorName: String(x.creatorName || 'Member'),
                submissions: Array.isArray(x.submissions) ? (x.submissions as HackathonSubmission[]) : [],
                createdAt: ts,
                updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || ts,
              };
            })
          );
        }
        if (bountyRes.status === 'fulfilled' && bountyRes.value.docs.length > 0) {
          setBounties(
            bountyRes.value.docs.map((d) => {
              const x = d.data();
              const ts = x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString();
              return {
                id: d.id,
                title: String(x.title || ''),
                description: String(x.description || ''),
                category: (x.category || 'feature') as BountyTask['category'],
                rewardUsd: Number(x.rewardUsd || 0),
                rewardXp: Number(x.rewardXp || 0),
                status: (x.status || 'open') as BountyTask['status'],
                authorId: String(x.authorId || ''),
                authorName: String(x.authorName || 'Member'),
                assigneeId: String(x.assigneeId || ''),
                assigneeName: String(x.assigneeName || ''),
                applications: Array.isArray(x.applications) ? (x.applications as BountyApplication[]) : [],
                createdAt: ts,
                updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || ts,
              };
            })
          );
        }
        if (changelogRes.status === 'fulfilled' && changelogRes.value.docs.length > 0) {
          setChangelogEntries(
            changelogRes.value.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                softwareId: String(x.softwareId || ''),
                version: String(x.version || '1.0.0'),
                title: String(x.title || ''),
                notes: String(x.notes || ''),
                changeType: (x.changeType || 'feature') as SoftwareChangelogEntry['changeType'],
                authorId: String(x.authorId || ''),
                authorName: String(x.authorName || 'Developer'),
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            })
          );
        }
        if (snippetRes.status === 'fulfilled' && snippetRes.value.docs.length > 0) {
          setCodeSnippets(
            snippetRes.value.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                title: String(x.title || ''),
                description: String(x.description || ''),
                language: (x.language || 'javascript') as SnippetLanguage,
                code: String(x.code || ''),
                tags: Array.isArray(x.tags) ? x.tags.map(String) : [],
                authorId: String(x.authorId || ''),
                authorName: String(x.authorName || 'Developer'),
                likesCount: Number(x.likesCount || 0),
                likedBy: Array.isArray(x.likedBy) ? x.likedBy.map(String) : [],
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            })
          );
        }
      } catch {
        // Keep seed showcase intact if offline or empty
      }
    };
    void loadPublicCatalog();
  }, []);

  // Load authenticated user collections + own/admin software submissions
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    const loadPrivate = async () => {
      try {
        const queries = [
          getDocs(query(collection(db, 'cartItems'), where('userId', '==', uid), limit(30))),
          getDocs(query(collection(db, 'orders'), where('buyerId', '==', uid), limit(30))),
          getDocs(query(collection(db, 'favorites'), where('userId', '==', uid), limit(60))),
          getDocs(query(collection(db, 'follows'), where('followerId', '==', uid), limit(60))),
          getDocs(query(collection(db, 'messages'), where('participants', 'array-contains', uid), limit(60))),
          getDocs(query(collection(db, 'notifications'), where('userId', '==', uid), limit(40))),
          getDocs(query(collection(db, 'software'), where('sellerId', '==', uid), limit(40))),
          getDocs(query(collection(db, 'paymentMethods'), where('userId', '==', uid), limit(30))),
          getDocs(query(collection(db, 'sellerSales'), where('sellerId', '==', uid), limit(40))),
          getDocs(query(collection(db, 'customNfts'), where('creatorId', '==', uid), limit(50))),
          getDocs(query(collection(db, 'services'), where('sellerId', '==', uid), limit(50))),
          getDocs(query(collection(db, 'serviceOrders'), where('buyerId', '==', uid), limit(50))),
          getDocs(query(collection(db, 'serviceOrders'), where('sellerId', '==', uid), limit(50))),
        ];
        const results = await Promise.all(queries);
        const [
          cartSnap,
          ordSnap,
          favSnap,
          folSnap,
          msgSnap,
          notSnap,
          mySwSnap,
          pmSnap,
          saleSnap,
          myCustomNftSnap,
          myServiceSnap,
          buyerOrdersSnap,
          sellerOrdersSnap,
        ] = results;
        setCart(cartSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CartItem, 'id' | 'createdAt'>), createdAt: d.data().createdAt?.toDate?.()?.toISOString?.() || '' })));
        setOrders(ordSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>), createdAt: d.data().createdAt?.toDate?.()?.toISOString?.() || '', updatedAt: d.data().updatedAt?.toDate?.()?.toISOString?.() || '' })));
        setFavoriteIds(new Set(favSnap.docs.map((d) => String(d.data().softwareId))));
        setFollowingIds(new Set(folSnap.docs.map((d) => String(d.data().targetId))));
        setMessages(msgSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DirectMessage, 'id' | 'createdAt'>), createdAt: d.data().createdAt?.toDate?.()?.toISOString?.() || '' })).sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
        setNotifications(notSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id' | 'createdAt'>), createdAt: d.data().createdAt?.toDate?.()?.toISOString?.() || '' })));
        setPaymentMethods(
          pmSnap.docs.map((d) => {
            const x = d.data();
            return {
              ...(x as Omit<PaymentMethodRecord, 'id' | 'createdAt' | 'updatedAt'>),
              id: d.id,
              createdAt: x.createdAt?.toDate?.()?.toISOString?.() || '',
              updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || '',
            };
          })
        );
        setSellerSales(
          saleSnap.docs
            .map((d) => {
              const x = d.data();
              return {
                ...(x as Omit<SellerSaleRecord, 'id' | 'createdAt'>),
                id: d.id,
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || '',
              };
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );

        const ownSw: SoftwareProduct[] = mySwSnap.docs.map((d) => {
          const x = d.data();
          return {
            ...(x as Omit<SoftwareProduct, 'id' | 'createdAt' | 'updatedAt'>),
            id: d.id,
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        let pendingSw: SoftwareProduct[] = [];
        if (canModerateSales) {
          try {
            const pendSnap = await getDocs(query(collection(db, 'software'), where('status', '==', 'pending'), limit(40)));
            pendingSw = pendSnap.docs.map((d) => {
              const x = d.data();
              return {
                ...(x as Omit<SoftwareProduct, 'id' | 'createdAt' | 'updatedAt'>),
                id: d.id,
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
                updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            });
          } catch {
            // Sales admin queue fallback
          }
        }
        if (ownSw.length > 0 || pendingSw.length > 0) {
          setSoftware((prev) => {
            const map = new Map<string, SoftwareProduct>();
            for (const s of prev) map.set(s.id, s);
            for (const s of ownSw) map.set(s.id, s);
            for (const s of pendingSw) map.set(s.id, s);
            return Array.from(map.values());
          });
        }

        const mapCustomNft = (d: typeof myCustomNftSnap.docs[number]): CustomNftSubmission => {
          const x = d.data();
          return {
            id: d.id,
            name: String(x.name || ''),
            description: String(x.description || ''),
            theme: x.theme,
            rarity: x.rarity,
            iconKey: String(x.iconKey || 'Hexagon'),
            accentHex: String(x.accentHex || '#7DD3FC'),
            maxSupply: Number(x.maxSupply || 50),
            price: Number(x.price || 0),
            creatorId: String(x.creatorId || ''),
            creatorName: String(x.creatorName || 'Member'),
            status: x.status,
            adminNote: String(x.adminNote || ''),
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        };
        const ownCustomNfts = myCustomNftSnap.docs.map(mapCustomNft);
        let adminCustomNfts: CustomNftSubmission[] = [];
        if (isFullAdmin) {
          try {
            const allNftSnap = await getDocs(query(collection(db, 'customNfts'), limit(100)));
            adminCustomNfts = allNftSnap.docs.map(mapCustomNft);
          } catch {
            // Admin queue fallback
          }
        }
        if (ownCustomNfts.length > 0 || adminCustomNfts.length > 0) {
          setCustomNfts((prev) => {
            const map = new Map<string, CustomNftSubmission>();
            for (const c of prev) map.set(c.id, c);
            for (const c of ownCustomNfts) map.set(c.id, c);
            for (const c of adminCustomNfts) map.set(c.id, c);
            return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          });
        }

        const mapService = (d: typeof myServiceSnap.docs[number]): ServiceListing => {
          const x = d.data();
          return {
            id: d.id,
            title: String(x.title || ''),
            category: x.category,
            description: String(x.description || ''),
            priceType: x.priceType,
            price: Number(x.price || 0),
            currency: 'USD',
            deliveryDays: Number(x.deliveryDays || 1),
            contactNote: String(x.contactNote || ''),
            sellerId: String(x.sellerId || ''),
            sellerName: String(x.sellerName || 'Developer'),
            status: x.status,
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        };
        const ownServices = myServiceSnap.docs.map(mapService);
        let adminServices: ServiceListing[] = [];
        if (canModerateServices) {
          try {
            const allSvcSnap = await getDocs(query(collection(db, 'services'), limit(100)));
            adminServices = allSvcSnap.docs.map(mapService);
          } catch {
            // Services admin fallback
          }
        }
        if (ownServices.length > 0 || adminServices.length > 0) {
          setServices((prev) => {
            const map = new Map<string, ServiceListing>();
            for (const s of prev) map.set(s.id, s);
            for (const s of ownServices) map.set(s.id, s);
            for (const s of adminServices) map.set(s.id, s);
            return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          });
        }

        const mapSvcOrder = (d: typeof buyerOrdersSnap.docs[number]): ServiceOrderRecord => {
          const x = d.data();
          return {
            id: d.id,
            serviceId: String(x.serviceId || ''),
            serviceTitle: String(x.serviceTitle || ''),
            buyerId: String(x.buyerId || ''),
            buyerName: String(x.buyerName || 'Member'),
            sellerId: String(x.sellerId || ''),
            sellerName: String(x.sellerName || 'Developer'),
            price: Number(x.price || 0),
            currency: 'USD',
            requirements: String(x.requirements || ''),
            status: x.status,
            disputeReason: String(x.disputeReason || ''),
            createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: x.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        };
        const orderMap = new Map<string, ServiceOrderRecord>();
        for (const d of buyerOrdersSnap.docs) orderMap.set(d.id, mapSvcOrder(d));
        for (const d of sellerOrdersSnap.docs) orderMap.set(d.id, mapSvcOrder(d));
        if (canModerateServices) {
          try {
            const dispSnap = await getDocs(
              query(collection(db, 'serviceOrders'), where('status', '==', 'disputed'), limit(60))
            );
            for (const d of dispSnap.docs) orderMap.set(d.id, mapSvcOrder(d));
          } catch {
            // Non-blocking dispute queue load
          }
        }
        setServiceOrders(Array.from(orderMap.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));

        if (isAdmin) {
          try {
            const warnSnap = await getDocs(
              query(collection(db, 'moderationWarnings'), orderBy('createdAt', 'desc'), limit(100))
            );
            setWarnings(
              warnSnap.docs.map((d) => {
                const x = d.data();
                return {
                  id: d.id,
                  targetUid: String(x.targetUid || ''),
                  targetName: String(x.targetName || 'Member'),
                  scope: x.scope,
                  reason: String(x.reason || ''),
                  contentType: x.contentType,
                  contentId: String(x.contentId || ''),
                  contentExcerpt: String(x.contentExcerpt || ''),
                  contentDeleted: Boolean(x.contentDeleted),
                  strikeNumber: Number(x.strikeNumber || 1),
                  triggeredBan: Boolean(x.triggeredBan),
                  issuedBy: String(x.issuedBy || ''),
                  issuedByEmail: String(x.issuedByEmail || ''),
                  createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
                };
              })
            );
          } catch {
            // Warnings fallback
          }
        } else {
          setWarnings([]);
        }
      } catch (err) {
        console.error('Private load warning:', err);
      }
    };
    void loadPrivate();
  }, [authReady, user, isAdmin, isFullAdmin, canModerateSales, canModerateServices]);

  // Actions
  const handleAddToCart = async (item: SoftwareProduct) => {
    if (cart.some((c) => c.softwareId === item.id)) {
      navigate('cart');
      return;
    }
    if (!user) {
      // Guest in-memory cart so browsing flow works before sign-in
      setCart((prev) => [
        ...prev,
        {
          id: `guest_${item.id}`,
          userId: 'guest',
          softwareId: item.id,
          title: item.title,
          price: item.price,
          license: item.license,
          sellerId: item.sellerId,
          sellerName: item.sellerName,
          createdAt: new Date().toISOString(),
        },
      ]);
      notify(`${item.title} added to cart.`);
      return;
    }
    const cartId = `${user.uid}_${item.id}`;
    try {
      await setDoc(doc(db, 'cartItems', cartId), {
        userId: user.uid,
        softwareId: item.id,
        title: item.title.slice(0, 100),
        price: item.price,
        license: item.license.slice(0, 64),
        sellerId: item.sellerId,
        sellerName: item.sellerName.slice(0, 64),
        createdAt: serverTimestamp(),
      });
      setCart((prev) => [
        ...prev,
        {
          id: cartId,
          userId: user.uid,
          softwareId: item.id,
          title: item.title,
          price: item.price,
          license: item.license,
          sellerId: item.sellerId,
          sellerName: item.sellerName,
          createdAt: new Date().toISOString(),
        },
      ]);
      notify(`${item.title} added to cart.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cartItems/${cartId}`);
    }
  };

  const handleRemoveCart = async (itemId: string) => {
    setCart((prev) => prev.filter((c) => c.id !== itemId));
    if (user && !itemId.startsWith('guest_')) {
      try {
        await deleteDoc(doc(db, 'cartItems', itemId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cartItems/${itemId}`);
      }
    }
  };

  const handlePlaceOrder = async (
    selectedMethod?: PaymentMethodRecord | null,
    promo?: { code: string; discountAmount: number; promoId?: string }
  ) => {
    if (!user || cart.length === 0) return;
    const rawBreakdown = calculateOrderBreakdown(cart.map((c) => c.price));
    const discountAmount = Math.max(0, Math.min(rawBreakdown.subtotal, promo?.discountAmount || 0));
    const adjSubtotal = Number(Math.max(0, rawBreakdown.subtotal - discountAmount).toFixed(2));
    const breakdown = calculateOrderBreakdown([adjSubtotal]);
    const paymentMode = breakdown.isFree ? 'free_license' : 'test_unconfigured';
    const orderStatus = breakdown.isFree ? 'completed_free' : 'pending_payment_provider';
    const paymentMethodType: 'card' | 'crypto' | 'none' = breakdown.isFree
      ? 'none'
      : selectedMethod?.type || 'none';
    const paymentMethodLabel = breakdown.isFree
      ? ''
      : selectedMethod
      ? formatPaymentMethodLabel(selectedMethod).slice(0, 120)
      : '';
    try {
      const ref = await addDoc(collection(db, 'orders'), {
        buyerId: user.uid,
        buyerEmail: user.email || 'user@voidcore.local',
        itemIds: cart.map((c) => c.softwareId),
        itemTitles: cart.map((c) => c.title),
        subtotal: breakdown.subtotal,
        platformFee: breakdown.platformFee,
        total: breakdown.total,
        currency: 'USD',
        paymentMode,
        paymentMethodType,
        paymentMethodLabel,
        status: orderStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (promo?.promoId) {
        setPromoCodes((prev) => {
          const next = prev.map((p) => (p.id === promo.promoId ? { ...p, usedCount: p.usedCount + 1 } : p));
          try { localStorage.setItem('voidcore_promos_v1', JSON.stringify(next)); } catch { /* ignore */ }
          return next;
        });
        void updateDoc(doc(db, 'promoCodes', promo.promoId), { usedCount: increment(1) }).catch(() => {
          // Local state already updated
        });
      }

      const createdOwnSales: SellerSaleRecord[] = [];
      for (const ci of cart) {
        const split = calculateSellerPayout(ci.price);
        const sellerPayout = sellerPayouts[ci.sellerId];
        const payoutTargetType: 'card' | 'crypto' | 'unassigned' = sellerPayout
          ? 'crypto'
          : 'unassigned';
        const payoutTargetLabel = sellerPayout
          ? formatPaymentMethodLabel({
              type: 'crypto',
              cryptoNetwork: sellerPayout.cryptoNetwork,
              walletAddress: sellerPayout.walletAddress,
            }).slice(0, 120)
          : '';
        try {
          const saleRef = await addDoc(collection(db, 'sellerSales'), {
            orderId: ref.id,
            buyerId: user.uid,
            sellerId: ci.sellerId,
            softwareId: ci.softwareId,
            softwareTitle: ci.title.slice(0, 120),
            grossAmount: split.grossAmount,
            platformFee: split.platformFee,
            sellerNet: split.sellerNet,
            currency: 'USD',
            payoutTargetType,
            payoutTargetLabel,
            status: orderStatus,
            createdAt: serverTimestamp(),
          });
          if (ci.sellerId === user.uid) {
            createdOwnSales.push({
              id: saleRef.id,
              orderId: ref.id,
              buyerId: user.uid,
              sellerId: ci.sellerId,
              softwareId: ci.softwareId,
              softwareTitle: ci.title.slice(0, 120),
              grossAmount: split.grossAmount,
              platformFee: split.platformFee,
              sellerNet: split.sellerNet,
              currency: 'USD',
              payoutTargetType,
              payoutTargetLabel,
              status: orderStatus,
              createdAt: new Date().toISOString(),
            });
          }
        } catch (saleErr) {
          console.error('Seller sale ledger warning:', saleErr);
        }
      }
      if (createdOwnSales.length > 0) {
        setSellerSales((prev) => [...createdOwnSales, ...prev]);
      }

      await addDoc(collection(db, 'notifications'), {
        userId: user.uid,
        type: 'order',
        title: breakdown.isFree ? 'Free license claimed' : 'Test order recorded',
        message: breakdown.isFree
          ? `Recorded free license for ${cart.map((c) => c.title).join(', ')}.`
          : `Pending payment provider setup for ${cart.map((c) => c.title).join(', ')}. No card was charged.`,
        linkPage: 'purchases',
        read: false,
        createdAt: serverTimestamp(),
      });
      for (const ci of cart) {
        if (!ci.id.startsWith('guest_')) {
          await deleteDoc(doc(db, 'cartItems', ci.id));
        }
      }
      setOrders((prev) => [
        {
          id: ref.id,
          buyerId: user.uid,
          buyerEmail: user.email || '',
          itemIds: cart.map((c) => c.softwareId),
          itemTitles: cart.map((c) => c.title),
          subtotal: breakdown.subtotal,
          platformFee: breakdown.platformFee,
          total: breakdown.total,
          currency: 'USD',
          paymentMode,
          paymentMethodType,
          paymentMethodLabel,
          status: orderStatus,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setCart([]);
      notify(breakdown.isFree ? 'Free license recorded.' : 'Test order saved as pending payment provider.');
      navigate('purchases');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    }
  };

  const handleRequestRefund = async (orderId: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: 'refund_requested', updatedAt: serverTimestamp() });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'refund_requested' } : o)));
      notify('Refund request logged.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleToggleFavorite = async (softwareId: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    const favId = `${user.uid}_${softwareId}`;
    const next = new Set(favoriteIds);
    try {
      if (next.has(softwareId)) {
        next.delete(softwareId);
        await deleteDoc(doc(db, 'favorites', favId));
      } else {
        next.add(softwareId);
        await setDoc(doc(db, 'favorites', favId), { userId: user.uid, softwareId, createdAt: serverTimestamp() });
      }
      setFavoriteIds(next);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `favorites/${favId}`);
    }
  };

  const handleToggleFollow = async (targetUid: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    if (user.uid === targetUid) return;
    const followId = `${user.uid}_${targetUid}`;
    const next = new Set(followingIds);
    try {
      if (next.has(targetUid)) {
        next.delete(targetUid);
        await deleteDoc(doc(db, 'follows', followId));
      } else {
        next.add(targetUid);
        await setDoc(doc(db, 'follows', followId), { followerId: user.uid, targetId: targetUid, createdAt: serverTimestamp() });
      }
      setFollowingIds(next);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `follows/${followId}`);
    }
  };

  const handleSendMessage = async (target: PublicProfile, body: string) => {
    if (!user) return;
    const threadId = buildThreadId(user.uid, target.uid);
    try {
      const ref = await addDoc(collection(db, 'messages'), {
        threadId,
        senderId: user.uid,
        senderName: (profile?.displayName || 'Member').slice(0, 64),
        recipientId: target.uid,
        recipientName: target.displayName.slice(0, 64),
        participants: [user.uid, target.uid],
        body: body.slice(0, 2000),
        createdAt: serverTimestamp(),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: ref.id,
          threadId,
          senderId: user.uid,
          senderName: profile?.displayName || 'Member',
          recipientId: target.uid,
          recipientName: target.displayName,
          participants: [user.uid, target.uid],
          body,
          createdAt: new Date().toISOString(),
        },
      ]);
      notify('Message sent.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'messages');
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    try {
      for (const n of unread) {
        await updateDoc(doc(db, 'notifications', n.id), { read: true });
      }
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  };

  const handleClaimNftGift = async (gift: NftGiftDefinition) => {
    if (!user) {
      navigate('login');
      return;
    }
    if (getNftCheckoutPrice(gift) > 0) {
      notify(
        language === 'ru'
          ? 'Этот NFT платный — оформите покупку кнопкой «Купить».'
          : language === 'ka'
            ? 'ეს NFT ფასიანია.'
            : 'This NFT is a paid collectible.'
      );
      return;
    }
    if (gift.isLaunchFree && !isNftPromoActive()) {
      notify(t.nft.promoExpiredNotice);
      return;
    }
    const claimId = `claim_${user.uid}_${gift.id}`;
    if (nftGifts.some((g) => g.id === claimId)) {
      notify(t.nft.claimed);
      return;
    }
    const editionNumber = Math.min(
      gift.maxSupply,
      nftGifts.filter((g) => g.giftId === gift.id).length + 1
    );
    const senderName = (profile?.displayName || user.email?.split('@')[0] || 'Member').slice(0, 64);
    try {
      await setDoc(doc(db, 'nftGifts', claimId), {
        giftId: gift.id,
        giftName: gift.name.slice(0, 80),
        rarity: gift.rarity,
        editionNumber,
        senderId: user.uid,
        senderName,
        recipientId: user.uid,
        recipientName: senderName,
        discussionId: '',
        replyId: '',
        message: '',
        isFreePromo: true,
        pricePaid: 0,
        currency: 'USD',
        createdAt: serverTimestamp(),
      });
      setNftGifts((prev) => [
        {
          id: claimId,
          giftId: gift.id,
          giftName: gift.name,
          rarity: gift.rarity,
          editionNumber,
          senderId: user.uid,
          senderName,
          recipientId: user.uid,
          recipientName: senderName,
          discussionId: '',
          replyId: '',
          message: '',
          isFreePromo: true,
          pricePaid: 0,
          currency: 'USD',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      notify(`${gift.name} (#${String(editionNumber).padStart(3, '0')}) — ${t.nft.claimed}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `nftGifts/${claimId}`);
    }
  };

  const handleSendNftGift = async (args: {
    gift: NftGiftDefinition;
    recipientId: string;
    recipientName: string;
    discussionId: string;
    replyId: string;
    message: string;
  }) => {
    if (!user) {
      navigate('login');
      return;
    }
    if (getNftCheckoutPrice(args.gift) > 0) {
      notify(
        language === 'ru'
          ? 'Этот NFT платный — выберите один из 15 бесплатных подарков или оформите покупку.'
          : language === 'ka'
            ? 'ეს NFT ფასიანია.'
            : 'This NFT is a paid collectible. Choose a free launch gift or purchase it.'
      );
      return;
    }
    if (args.gift.isLaunchFree && !isNftPromoActive()) {
      notify(t.nft.promoExpiredNotice);
      return;
    }
    if (args.recipientId === user.uid) {
      await handleClaimNftGift(args.gift);
      return;
    }
    const editionNumber = Math.min(
      args.gift.maxSupply,
      nftGifts.filter((g) => g.giftId === args.gift.id).length + 1
    );
    const senderName = (profile?.displayName || user.email?.split('@')[0] || 'Member').slice(0, 64);
    const recipientName = args.recipientName.slice(0, 64) || 'Member';
    const note = args.message.trim().slice(0, 160);
    try {
      const ref = await addDoc(collection(db, 'nftGifts'), {
        giftId: args.gift.id,
        giftName: args.gift.name.slice(0, 80),
        rarity: args.gift.rarity,
        editionNumber,
        senderId: user.uid,
        senderName,
        recipientId: args.recipientId,
        recipientName,
        discussionId: args.discussionId.slice(0, 128),
        replyId: args.replyId.slice(0, 128),
        message: note,
        isFreePromo: true,
        pricePaid: 0,
        currency: 'USD',
        createdAt: serverTimestamp(),
      });
      setNftGifts((prev) => [
        {
          id: ref.id,
          giftId: args.gift.id,
          giftName: args.gift.name,
          rarity: args.gift.rarity,
          editionNumber,
          senderId: user.uid,
          senderName,
          recipientId: args.recipientId,
          recipientName,
          discussionId: args.discussionId,
          replyId: args.replyId,
          message: note,
          isFreePromo: true,
          pricePaid: 0,
          currency: 'USD',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      notify(`${args.gift.name} → ${recipientName}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'nftGifts');
    }
  };

  const handleSaveShelf = async (nextIds: string[]) => {
    if (!user || !profile) {
      navigate('login');
      return;
    }
    const clean = Array.from(new Set(nextIds.filter((id) => typeof id === 'string' && id.trim().length > 0))).slice(0, 12);
    try {
      await updateDoc(doc(db, 'publicProfiles', user.uid), {
        shelfNftIds: clean,
        updatedAt: serverTimestamp(),
      });
      const updated = { ...profile, shelfNftIds: clean, updatedAt: new Date().toISOString() };
      setProfile(updated);
      setDevelopers((prev) => prev.map((d) => (d.uid === user.uid ? updated : d)));
      notify(t.nft.shelfSaved);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${user.uid}`);
    }
  };

  const handleCreateCustomNft = async (data: {
    name: string;
    description: string;
    theme: NftTheme;
    rarity: NftGiftRarity;
    iconKey: NftGiftIconKey;
    accentHex: string;
    maxSupply: number;
    price: number;
  }) => {
    if (!user) {
      navigate('login');
      return;
    }
    const creatorName = (profile?.displayName || user.email?.split('@')[0] || 'Member').slice(0, 64);
    const payload = {
      name: data.name.trim().slice(0, 64),
      description: data.description.trim().slice(0, 400),
      theme: data.theme,
      rarity: data.rarity,
      iconKey: data.iconKey,
      accentHex: data.accentHex,
      maxSupply: Math.max(1, Math.min(1000, Math.round(data.maxSupply))),
      price: Math.max(0, Math.min(500, Math.round(data.price))),
      creatorId: user.uid,
      creatorName,
      status: 'pending' as const,
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      const ref = await addDoc(collection(db, 'customNfts'), payload);
      const nowIso = new Date().toISOString();
      setCustomNfts((prev) => [
        {
          id: ref.id,
          name: payload.name,
          description: payload.description,
          theme: payload.theme,
          rarity: payload.rarity,
          iconKey: payload.iconKey,
          accentHex: payload.accentHex,
          maxSupply: payload.maxSupply,
          price: payload.price,
          creatorId: payload.creatorId,
          creatorName: payload.creatorName,
          status: 'pending',
          adminNote: '',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...prev,
      ]);
      notify(
        language === 'ru'
          ? 'NFT отправлен на проверку администратору.'
          : language === 'ka'
            ? 'NFT გაიგზავნა ადმინისტრატორის შესამოწმებლად.'
            : 'Custom NFT submitted for administrator review.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'customNfts');
    }
  };

  const handleAddJoke = async (category: JokeCategory, text: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    const cleanText = text.trim().slice(0, 600);
    if (cleanText.length < 8) return;
    const authorName = (profile?.displayName || user.email?.split('@')[0] || 'Member').slice(0, 64);
    try {
      const ref = await addDoc(collection(db, 'jokes'), {
        category,
        text: cleanText,
        authorId: user.uid,
        authorName,
        likesCount: 0,
        createdAt: serverTimestamp(),
      });
      setJokes((prev) => [
        {
          id: ref.id,
          category,
          text: cleanText,
          authorId: user.uid,
          authorName,
          likesCount: 0,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      notify(
        language === 'ru'
          ? 'Шутка опубликована.'
          : language === 'ka'
            ? 'ხუმრობა გამოქვეყნდა.'
            : 'Joke published.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'jokes');
    }
  };

  const handleLikeJoke = async (joke: JokeRecord) => {
    if (joke.id.startsWith('seed_')) return;
    if (!user) {
      navigate('login');
      return;
    }
    try {
      await updateDoc(doc(db, 'jokes', joke.id), { likesCount: increment(1) });
      setJokes((prev) =>
        prev.map((j) => (j.id === joke.id ? { ...j, likesCount: j.likesCount + 1 } : j))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `jokes/${joke.id}`);
    }
  };

  const handleCreateService = async (data: {
    title: string;
    category: ServiceCategory;
    description: string;
    priceType: 'fixed' | 'hourly' | 'starting';
    price: number;
    deliveryDays: number;
    contactNote: string;
  }) => {
    if (!user) {
      navigate('login');
      return;
    }
    if (profile?.isBanned) {
      notify(
        language === 'ru'
          ? 'Ваш аккаунт заблокирован после 3 предупреждений.'
          : language === 'ka'
            ? 'თქვენი ანგარიში დაბლოკილია.'
            : 'Your account is banned after 3 warnings.'
      );
      return;
    }
    const sellerName = (profile?.displayName || user.email?.split('@')[0] || 'Developer').slice(0, 64);
    const cleanTitle = data.title.trim().slice(0, 100);
    const cleanDesc = data.description.trim().slice(0, 2000);
    const cleanPrice = Math.max(0, Math.min(50000, Number(data.price) || 0));
    const cleanDays = Math.max(1, Math.min(180, Math.round(Number(data.deliveryDays) || 1)));
    const cleanContact = data.contactNote.trim().slice(0, 240);
    try {
      const ref = await addDoc(collection(db, 'services'), {
        title: cleanTitle,
        category: data.category,
        description: cleanDesc,
        priceType: data.priceType,
        price: cleanPrice,
        currency: 'USD',
        deliveryDays: cleanDays,
        contactNote: cleanContact,
        sellerId: user.uid,
        sellerName,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const nowIso = new Date().toISOString();
      setServices((prev) => [
        {
          id: ref.id,
          title: cleanTitle,
          category: data.category,
          description: cleanDesc,
          priceType: data.priceType,
          price: cleanPrice,
          currency: 'USD',
          deliveryDays: cleanDays,
          contactNote: cleanContact,
          sellerId: user.uid,
          sellerName,
          status: 'active',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...prev,
      ]);
      notify(
        language === 'ru'
          ? 'Услуга опубликована.'
          : language === 'ka'
            ? 'სერვისი გამოქვეყნდა.'
            : 'Service published.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'services');
    }
  };

  const handleToggleServiceStatus = async (service: ServiceListing) => {
    if (!user) return;
    const nextStatus: 'active' | 'paused' = service.status === 'active' ? 'paused' : 'active';
    try {
      await updateDoc(doc(db, 'services', service.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, status: nextStatus, updatedAt: new Date().toISOString() } : s))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `services/${service.id}`);
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'services', serviceId));
      setServices((prev) => prev.filter((s) => s.id !== serviceId));
      notify(
        language === 'ru'
          ? 'Услуга удалена.'
          : language === 'ka'
            ? 'სერვისი წაიშალა.'
            : 'Service removed.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `services/${serviceId}`);
    }
  };

  const handleCreateServiceOrder = async (service: ServiceListing, requirements: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    const cleanReq = requirements.trim().slice(0, 1200);
    if (cleanReq.length < 4) return;
    const buyerName = (profile?.displayName || user.email?.split('@')[0] || 'Member').slice(0, 64);
    try {
      const ref = await addDoc(collection(db, 'serviceOrders'), {
        serviceId: service.id,
        serviceTitle: service.title.slice(0, 100),
        buyerId: user.uid,
        buyerName,
        sellerId: service.sellerId,
        sellerName: service.sellerName.slice(0, 64),
        price: service.price,
        currency: 'USD',
        requirements: cleanReq,
        status: 'requested',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const nowIso = new Date().toISOString();
      setServiceOrders((prev) => [
        {
          id: ref.id,
          serviceId: service.id,
          serviceTitle: service.title.slice(0, 100),
          buyerId: user.uid,
          buyerName,
          sellerId: service.sellerId,
          sellerName: service.sellerName.slice(0, 64),
          price: service.price,
          currency: 'USD',
          requirements: cleanReq,
          status: 'requested',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...prev,
      ]);
      notify(
        language === 'ru'
          ? 'Заявка отправлена исполнителю.'
          : language === 'ka'
            ? 'მოთხოვნა გაიგზავნა.'
            : 'Service request sent.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'serviceOrders');
    }
  };

  const handleUpdateServiceOrderStatus = async (
    orderId: string,
    status: ServiceOrderStatus,
    disputeReason?: string
  ) => {
    if (!user) return;
    const cleanReason = (disputeReason || '').trim().slice(0, 400);
    try {
      const payload: Record<string, unknown> = { status, updatedAt: serverTimestamp() };
      if (status === 'disputed' && cleanReason) payload.disputeReason = cleanReason;
      await updateDoc(doc(db, 'serviceOrders', orderId), payload);
      setServiceOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status,
                disputeReason: status === 'disputed' ? cleanReason : o.disputeReason,
                updatedAt: new Date().toISOString(),
              }
            : o
        )
      );
      notify(PLATFORM_COPY[language].escrowStatus[status]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `serviceOrders/${orderId}`);
    }
  };

  const handleSubmitServiceReview = async (order: ServiceOrderRecord, rating: number, comment: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    const safeRating = Math.max(1, Math.min(5, Math.round(rating)));
    const record: ServiceReviewRecord = {
      id: `rev_${order.id}_${Date.now()}`,
      orderId: order.id,
      serviceId: order.serviceId,
      sellerId: order.sellerId,
      authorId: user.uid,
      authorName: (profile?.displayName || user.email?.split('@')[0] || 'Client').slice(0, 64),
      rating: safeRating,
      comment: comment.trim().slice(0, 320),
      createdAt: new Date().toISOString(),
    };
    setServiceReviews((prev) => {
      const next = [record, ...prev.filter((r) => r.orderId !== order.id)];
      try { localStorage.setItem('voidcore_service_reviews_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    notify(PLATFORM_COPY[language].submitReviewBtn);
    try {
      await addDoc(collection(db, 'serviceReviews'), {
        orderId: record.orderId,
        serviceId: record.serviceId,
        sellerId: record.sellerId,
        authorId: record.authorId,
        authorName: record.authorName,
        rating: record.rating,
        comment: record.comment,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Saved locally
    }
  };

  const handleSubmitGameScore = async (gameId: MiniGameId, score: number) => {
    if (!Number.isFinite(score) || score <= 0) return;
    const seasonKey = getCurrentSeasonKey();
    const uid = user?.uid || 'guest_player';
    const dName = (profile?.displayName || user?.email?.split('@')[0] || 'Guest').slice(0, 64);
    const localRec: GameScoreRecord = {
      id: `score_${gameId}_${uid}_${Date.now()}`,
      gameId,
      userId: uid,
      userName: dName,
      score: Math.round(score),
      seasonKey,
      createdAt: new Date().toISOString(),
    };
    setGameScores((prev) => {
      const next = [localRec, ...prev].slice(0, 200);
      try { localStorage.setItem('voidcore_game_scores_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!user) return;
    try {
      const ref = await addDoc(collection(db, 'gameScores'), {
        gameId,
        userId: user.uid,
        userName: dName,
        score: Math.round(score),
        seasonKey,
        createdAt: serverTimestamp(),
      });
      setGameScores((prev) => prev.map((s) => (s.id === localRec.id ? { ...s, id: ref.id } : s)));
    } catch {
      // Already saved locally
    }
  };

  const handleCreateMarketListing = async (args: {
    giftRecord: NftGiftRecord;
    saleType: NftMarketSaleType;
    price: number;
    durationHours: number;
  }) => {
    if (!user) {
      navigate('login');
      return;
    }
    const def = getNftGiftById(args.giftRecord.giftId, communityDefs);
    const endsAt =
      args.saleType === 'auction'
        ? new Date(Date.now() + args.durationHours * 3600 * 1000).toISOString()
        : '';
    const dName = (profile?.displayName || user.email?.split('@')[0] || 'Member').slice(0, 64);
    const nowIso = new Date().toISOString();
    const rec: NftMarketListing = {
      id: `mkt_${Date.now()}`,
      giftTxId: args.giftRecord.id,
      giftId: args.giftRecord.giftId,
      giftName: (def?.name || args.giftRecord.giftId).slice(0, 100),
      rarity: def?.rarity || 'Common',
      editionNumber: args.giftRecord.editionNumber,
      sellerId: user.uid,
      sellerName: dName,
      saleType: args.saleType,
      price: args.price,
      highestBid: 0,
      highestBidderId: '',
      highestBidderName: '',
      bidCount: 0,
      status: 'active',
      endsAt,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setNftMarketListings((prev) => {
      const next = [rec, ...prev];
      try { localStorage.setItem('voidcore_nft_market_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    notify(PLATFORM_COPY[language].listingCreated);
    try {
      const ref = await addDoc(collection(db, 'nftMarketListings'), {
        giftTxId: rec.giftTxId,
        giftId: rec.giftId,
        giftName: rec.giftName,
        rarity: rec.rarity,
        editionNumber: rec.editionNumber,
        sellerId: rec.sellerId,
        sellerName: rec.sellerName,
        saleType: rec.saleType,
        price: rec.price,
        highestBid: 0,
        highestBidderId: '',
        highestBidderName: '',
        bidCount: 0,
        status: 'active',
        endsAt: rec.endsAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNftMarketListings((prev) => prev.map((m) => (m.id === rec.id ? { ...m, id: ref.id } : m)));
    } catch {
      // Saved locally
    }
  };

  const handleBidMarketListing = async (listing: NftMarketListing, amount: number) => {
    if (!user) {
      navigate('login');
      return;
    }
    const check = validateNftBid(listing, amount, user.uid);
    if (!check.valid) {
      notify(PLATFORM_COPY[language].bidTooLow);
      return;
    }
    const dName = (profile?.displayName || user.email?.split('@')[0] || 'Member').slice(0, 64);
    const nextBids = listing.bidCount + 1;
    const nowIso = new Date().toISOString();
    setNftMarketListings((prev) => {
      const next = prev.map((m) =>
        m.id === listing.id
          ? {
              ...m,
              highestBid: amount,
              highestBidderId: user.uid,
              highestBidderName: dName,
              bidCount: nextBids,
              updatedAt: nowIso,
            }
          : m
      );
      try { localStorage.setItem('voidcore_nft_market_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    notify(PLATFORM_COPY[language].bidPlaced);
    try {
      await updateDoc(doc(db, 'nftMarketListings', listing.id), {
        highestBid: amount,
        highestBidderId: user.uid,
        highestBidderName: dName,
        bidCount: nextBids,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Local state already updated
    }
  };

  const handleBuyMarketListing = async (listing: NftMarketListing) => {
    if (!user) {
      navigate('login');
      return;
    }
    setNftMarketListings((prev) => {
      const next = prev.map((m) => (m.id === listing.id ? { ...m, status: 'sold' as const } : m));
      try { localStorage.setItem('voidcore_nft_market_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    notify(PLATFORM_COPY[language].fixedOrderCreated);
    try {
      await updateDoc(doc(db, 'nftMarketListings', listing.id), { status: 'sold' });
    } catch {
      // Local state updated
    }
  };

  const handleCancelMarketListing = async (listingId: string) => {
    if (!user) return;
    setNftMarketListings((prev) => {
      const next = prev.map((m) => (m.id === listingId ? { ...m, status: 'cancelled' as const } : m));
      try { localStorage.setItem('voidcore_nft_market_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    notify(PLATFORM_COPY[language].listingCancelled);
    try {
      await updateDoc(doc(db, 'nftMarketListings', listingId), { status: 'cancelled' });
    } catch {
      // Local state updated
    }
  };

  // --- Growth features handlers (Collections, Promos, Bundles, Teams, Referrals, Showroom, Roadmap) ---
  const handleCreateCollection = async (args: {
    title: string;
    description: string;
    softwareIds: string[];
    isPublic: boolean;
  }) => {
    if (!user) {
      navigate('login');
      return;
    }
    const now = new Date().toISOString();
    const rec: SoftwareCollection = {
      id: `local_col_${Date.now()}`,
      userId: user.uid,
      authorName: profile?.displayName || user.email?.split('@')[0] || 'Member',
      title: args.title.slice(0, 80),
      description: args.description.slice(0, 280),
      softwareIds: Array.from(new Set(args.softwareIds)).slice(0, 30),
      isPublic: args.isPublic,
      createdAt: now,
      updatedAt: now,
    };
    setSoftwareCollections((prev) => {
      const next = [rec, ...prev];
      try { localStorage.setItem('voidcore_collections_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      const ref = await addDoc(collection(db, 'softwareCollections'), {
        userId: rec.userId,
        authorName: rec.authorName,
        title: rec.title,
        description: rec.description,
        softwareIds: rec.softwareIds,
        isPublic: rec.isPublic,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSoftwareCollections((prev) => {
        const next = prev.map((c) => (c.id === rec.id ? { ...c, id: ref.id } : c));
        try { localStorage.setItem('voidcore_collections_v1', JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
    } catch {
      // local fallback preserved
    }
    notify(GROWTH_COPY[language].savedInCollection);
  };

  const handleDeleteCollection = async (id: string) => {
    setSoftwareCollections((prev) => {
      const next = prev.filter((c) => c.id !== id);
      try { localStorage.setItem('voidcore_collections_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!id.startsWith('local_col_')) {
      void deleteDoc(doc(db, 'softwareCollections', id)).catch(() => { /* ignore */ });
    }
  };

  const handleToggleSoftwareInCollection = async (collectionId: string, softwareId: string) => {
    const target = softwareCollections.find((c) => c.id === collectionId);
    if (!target) return;
    const nextIds = target.softwareIds.includes(softwareId)
      ? target.softwareIds.filter((s) => s !== softwareId)
      : [...target.softwareIds, softwareId].slice(0, 30);
    setSoftwareCollections((prev) => {
      const next = prev.map((c) =>
        c.id === collectionId ? { ...c, softwareIds: nextIds, updatedAt: new Date().toISOString() } : c
      );
      try { localStorage.setItem('voidcore_collections_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!collectionId.startsWith('local_col_')) {
      void updateDoc(doc(db, 'softwareCollections', collectionId), {
        softwareIds: nextIds,
        updatedAt: serverTimestamp(),
      }).catch(() => { /* ignore */ });
    }
  };

  const handleAddBundleToCart = (bundle: SoftwareBundle) => {
    const factor = 1 - Math.min(60, Math.max(5, bundle.discountPercent)) / 100;
    const matched = bundle.softwareIds
      .map((id) => software.find((s) => s.id === id))
      .filter((s): s is SoftwareProduct => Boolean(s));
    let added = 0;
    for (const item of matched) {
      if (cartSoftwareIds.has(item.id)) continue;
      added += 1;
      void handleAddToCart({ ...item, price: Number((item.price * factor).toFixed(2)) });
    }
    if (added > 0) navigate('cart');
  };

  const handleCreatePromo = async (args: {
    code: string;
    discountPercent: number;
    maxUses: number;
    expiresAt: string;
  }) => {
    if (!user) return;
    const cleanCode = normalizePromoCode(args.code);
    if (!cleanCode) return;
    const rec: PromoCodeRecord = {
      id: `local_promo_${Date.now()}`,
      code: cleanCode,
      sellerId: isFullAdmin ? 'PLATFORM' : user.uid,
      sellerName: profile?.displayName || user.email?.split('@')[0] || 'Seller',
      discountPercent: Math.min(80, Math.max(1, Math.round(args.discountPercent))),
      maxUses: Math.max(0, Math.round(args.maxUses)),
      usedCount: 0,
      active: true,
      expiresAt: args.expiresAt || '',
      createdAt: new Date().toISOString(),
    };
    setPromoCodes((prev) => {
      const next = [rec, ...prev];
      try { localStorage.setItem('voidcore_promos_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      const ref = await addDoc(collection(db, 'promoCodes'), {
        code: rec.code,
        sellerId: rec.sellerId,
        sellerName: rec.sellerName,
        discountPercent: rec.discountPercent,
        maxUses: rec.maxUses,
        usedCount: 0,
        active: true,
        expiresAt: rec.expiresAt,
        createdAt: serverTimestamp(),
      });
      setPromoCodes((prev) => {
        const next = prev.map((p) => (p.id === rec.id ? { ...p, id: ref.id } : p));
        try { localStorage.setItem('voidcore_promos_v1', JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
    } catch {
      // local fallback preserved
    }
    notify(`${GROWTH_COPY[language].promoTitle}: ${cleanCode}`);
  };

  const handleDeletePromo = async (id: string) => {
    setPromoCodes((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try { localStorage.setItem('voidcore_promos_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!id.startsWith('local_promo_')) {
      void deleteDoc(doc(db, 'promoCodes', id)).catch(() => { /* ignore */ });
    }
  };

  const handleCreateBundle = async (args: {
    title: string;
    description: string;
    softwareIds: string[];
    discountPercent: number;
  }) => {
    if (!user || args.softwareIds.length < 2) return;
    const rec: SoftwareBundle = {
      id: `local_bundle_${Date.now()}`,
      sellerId: user.uid,
      sellerName: profile?.displayName || user.email?.split('@')[0] || 'Seller',
      title: args.title.slice(0, 80),
      description: args.description.slice(0, 280),
      softwareIds: Array.from(new Set(args.softwareIds)).slice(0, 10),
      discountPercent: Math.min(60, Math.max(5, Math.round(args.discountPercent))),
      createdAt: new Date().toISOString(),
    };
    setSoftwareBundles((prev) => {
      const next = [rec, ...prev];
      try { localStorage.setItem('voidcore_bundles_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      const ref = await addDoc(collection(db, 'softwareBundles'), {
        sellerId: rec.sellerId,
        sellerName: rec.sellerName,
        title: rec.title,
        description: rec.description,
        softwareIds: rec.softwareIds,
        discountPercent: rec.discountPercent,
        createdAt: serverTimestamp(),
      });
      setSoftwareBundles((prev) => {
        const next = prev.map((b) => (b.id === rec.id ? { ...b, id: ref.id } : b));
        try { localStorage.setItem('voidcore_bundles_v1', JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
    } catch {
      // local fallback preserved
    }
    notify(`${GROWTH_COPY[language].createBundle}: ${rec.title}`);
  };

  const handleDeleteBundle = async (id: string) => {
    setSoftwareBundles((prev) => {
      const next = prev.filter((b) => b.id !== id);
      try { localStorage.setItem('voidcore_bundles_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!id.startsWith('local_bundle_')) {
      void deleteDoc(doc(db, 'softwareBundles', id)).catch(() => { /* ignore */ });
    }
  };

  const handleCreateTeam = async (args: {
    name: string;
    tag: string;
    description: string;
    accentHex: string;
  }) => {
    if (!user) {
      navigate('login');
      return;
    }
    const now = new Date().toISOString();
    const rec: DeveloperTeam = {
      id: `local_team_${Date.now()}`,
      name: args.name.slice(0, 48),
      tag: args.tag.slice(0, 6).toUpperCase(),
      description: args.description.slice(0, 280),
      accentHex: args.accentHex || '#7DD3FC',
      ownerId: user.uid,
      ownerName: profile?.displayName || user.email?.split('@')[0] || 'Founder',
      memberIds: [user.uid],
      createdAt: now,
      updatedAt: now,
    };
    setTeams((prev) => {
      const next = [rec, ...prev];
      try { localStorage.setItem('voidcore_teams_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      const ref = await addDoc(collection(db, 'teams'), {
        name: rec.name,
        tag: rec.tag,
        description: rec.description,
        accentHex: rec.accentHex,
        ownerId: rec.ownerId,
        ownerName: rec.ownerName,
        memberIds: rec.memberIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTeams((prev) => {
        const next = prev.map((tm) => (tm.id === rec.id ? { ...tm, id: ref.id } : tm));
        try { localStorage.setItem('voidcore_teams_v1', JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
    } catch {
      // local fallback preserved
    }
    notify(`${rec.name} [${rec.tag}]`);
  };

  const handleJoinTeam = async (teamId: string) => {
    if (!user) return;
    const team = teams.find((tm) => tm.id === teamId);
    if (!team || team.memberIds.includes(user.uid)) return;
    const nextMembers = [...team.memberIds, user.uid].slice(0, 50);
    setTeams((prev) => {
      const next = prev.map((tm) => (tm.id === teamId ? { ...tm, memberIds: nextMembers } : tm));
      try { localStorage.setItem('voidcore_teams_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!teamId.startsWith('local_team_')) {
      void updateDoc(doc(db, 'teams', teamId), { memberIds: nextMembers }).catch(() => { /* ignore */ });
    }
  };

  const handleLeaveTeam = async (teamId: string) => {
    if (!user) return;
    const team = teams.find((tm) => tm.id === teamId);
    if (!team) return;
    const nextMembers = team.memberIds.filter((uid) => uid !== user.uid);
    setTeams((prev) => {
      const next = prev.map((tm) => (tm.id === teamId ? { ...tm, memberIds: nextMembers } : tm));
      try { localStorage.setItem('voidcore_teams_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!teamId.startsWith('local_team_')) {
      void updateDoc(doc(db, 'teams', teamId), { memberIds: nextMembers }).catch(() => { /* ignore */ });
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    setTeams((prev) => {
      const next = prev.filter((tm) => tm.id !== teamId);
      try { localStorage.setItem('voidcore_teams_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!teamId.startsWith('local_team_')) {
      void deleteDoc(doc(db, 'teams', teamId)).catch(() => { /* ignore */ });
    }
  };

  const handleApplyReferralCode = async (code: string) => {
    if (!user || !profile) return;
    const clean = normalizePromoCode(code);
    if (!clean || clean === (profile.referralCode || generateReferralCode(user.uid, profile.username))) return;
    const updated: PublicProfile = { ...profile, referredBy: clean, updatedAt: new Date().toISOString() };
    setProfile(updated);
    setDevelopers((prev) => prev.map((d) => (d.uid === user.uid ? updated : d)));
    try {
      await updateDoc(doc(db, 'publicProfiles', user.uid), {
        referredBy: clean,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // local state updated
    }
    notify(`${GROWTH_COPY[language].refCodeLabel}: ${clean}`);
  };

  const handleSaveShowroom = async (args: {
    shelfNftIds: string[];
    lighting: string;
    podium: string;
    mood: string;
  }) => {
    if (!user || !profile) {
      navigate('login');
      return;
    }
    const cleanIds = sanitizeShowroomIds(args.shelfNftIds, 6);
    const updated: PublicProfile = {
      ...profile,
      shelfNftIds: cleanIds,
      showroomLighting: args.lighting,
      showroomPodium: args.podium,
      showroomMood: args.mood,
      updatedAt: new Date().toISOString(),
    };
    setProfile(updated);
    setDevelopers((prev) => prev.map((d) => (d.uid === user.uid ? updated : d)));
    try {
      await updateDoc(doc(db, 'publicProfiles', user.uid), {
        shelfNftIds: cleanIds,
        showroomLighting: args.lighting,
        showroomPodium: args.podium,
        showroomMood: args.mood,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // local state updated
    }
  };

  const handleCreateRoadmapIdea = async (args: {
    title: string;
    description: string;
    category: string;
  }) => {
    if (!user) {
      navigate('login');
      return;
    }
    const now = new Date().toISOString();
    const validCats: RoadmapIdea['category'][] = ['core', 'marketplace', 'services', 'games', 'nft', 'ui'];
    const safeCategory: RoadmapIdea['category'] = validCats.includes(args.category as RoadmapIdea['category'])
      ? (args.category as RoadmapIdea['category'])
      : 'marketplace';
    const rec: RoadmapIdea = {
      id: `local_idea_${Date.now()}`,
      authorId: user.uid,
      authorName: profile?.displayName || user.email?.split('@')[0] || 'Member',
      title: args.title.slice(0, 90),
      description: args.description.slice(0, 500),
      category: safeCategory,
      status: 'planned',
      votesCount: 1,
      voterIds: [user.uid],
      createdAt: now,
      updatedAt: now,
    };
    setRoadmapIdeas((prev) => {
      const next = [rec, ...prev];
      try { localStorage.setItem('voidcore_roadmap_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      const ref = await addDoc(collection(db, 'roadmapIdeas'), {
        authorId: rec.authorId,
        authorName: rec.authorName,
        title: rec.title,
        description: rec.description,
        category: rec.category,
        status: rec.status,
        votesCount: rec.votesCount,
        voterIds: rec.voterIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setRoadmapIdeas((prev) => {
        const next = prev.map((i) => (i.id === rec.id ? { ...i, id: ref.id } : i));
        try { localStorage.setItem('voidcore_roadmap_v1', JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
    } catch {
      // local fallback preserved
    }
  };

  const handleToggleVoteRoadmapIdea = async (ideaId: string) => {
    if (!user) return;
    const target = roadmapIdeas.find((i) => i.id === ideaId);
    if (!target) return;
    const hasVoted = target.voterIds.includes(user.uid);
    const nextVoterIds = hasVoted
      ? target.voterIds.filter((uid) => uid !== user.uid)
      : [...target.voterIds, user.uid];
    const nextCount = nextVoterIds.length;
    setRoadmapIdeas((prev) => {
      const next = prev.map((i) =>
        i.id === ideaId ? { ...i, voterIds: nextVoterIds, votesCount: nextCount, updatedAt: new Date().toISOString() } : i
      );
      try { localStorage.setItem('voidcore_roadmap_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!ideaId.startsWith('local_idea_')) {
      void updateDoc(doc(db, 'roadmapIdeas', ideaId), {
        voterIds: nextVoterIds,
        votesCount: nextCount,
        updatedAt: serverTimestamp(),
      }).catch(() => { /* ignore */ });
    }
  };

  const handleUpdateRoadmapStatus = async (ideaId: string, status: RoadmapStatus) => {
    if (!isFullAdmin) return;
    setRoadmapIdeas((prev) => {
      const next = prev.map((i) => (i.id === ideaId ? { ...i, status, updatedAt: new Date().toISOString() } : i));
      try { localStorage.setItem('voidcore_roadmap_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!ideaId.startsWith('local_idea_')) {
      void updateDoc(doc(db, 'roadmapIdeas', ideaId), {
        status,
        updatedAt: serverTimestamp(),
      }).catch(() => { /* ignore */ });
    }
  };

  const handleDeleteRoadmapIdea = async (ideaId: string) => {
    setRoadmapIdeas((prev) => {
      const next = prev.filter((i) => i.id !== ideaId);
      try { localStorage.setItem('voidcore_roadmap_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!ideaId.startsWith('local_idea_')) {
      void deleteDoc(doc(db, 'roadmapIdeas', ideaId)).catch(() => { /* ignore */ });
    }
  };

  // --- Ecosystem handlers (Forge/Capsule, Hackathons, Bounties, Changelogs, Snippets) ---
  const handleClaimCapsuleGift = async (gift: NftGiftDefinition) => {
    if (!user) {
      navigate('login');
      return;
    }
    const actorName = profile?.displayName || user.email?.split('@')[0] || 'Member';
    const nextEdition = nftGifts.filter((g) => g.giftId === gift.id).length + 1;
    const nowIso = new Date().toISOString();
    const localRec: NftGiftRecord = {
      id: `local_capsule_${Date.now()}`,
      giftId: gift.id,
      giftName: gift.name,
      rarity: gift.rarity,
      editionNumber: nextEdition,
      senderId: user.uid,
      senderName: 'VOIDCORE Capsule',
      recipientId: user.uid,
      recipientName: actorName,
      discussionId: '',
      replyId: '',
      message: 'Daily free capsule drop',
      pricePaid: 0,
      isFreePromo: true,
      currency: 'USD',
      createdAt: nowIso,
    };
    try {
      const ref = await addDoc(collection(db, 'nftGifts'), {
        giftId: gift.id,
        giftName: gift.name.slice(0, 80),
        rarity: gift.rarity,
        editionNumber: nextEdition,
        senderId: user.uid,
        senderName: 'VOIDCORE Capsule',
        recipientId: user.uid,
        recipientName: actorName.slice(0, 64),
        discussionId: '',
        replyId: '',
        message: 'Daily free capsule drop',
        isFreePromo: true,
        pricePaid: 0,
        currency: 'USD',
        createdAt: serverTimestamp(),
      });
      setNftGifts((prev) => [{ ...localRec, id: ref.id }, ...prev]);
    } catch {
      setNftGifts((prev) => [localRec, ...prev]);
    }
  };

  const handleCraftNfts = async (sourceRecords: NftGiftRecord[], resultGift: NftGiftDefinition) => {
    if (!user || sourceRecords.length !== 3) return;
    const actorName = profile?.displayName || user.email?.split('@')[0] || 'Member';
    const consumedIds = new Set(sourceRecords.map((r) => r.id));
    const nextEdition = nftGifts.filter((g) => g.giftId === resultGift.id).length + 1;
    const nowIso = new Date().toISOString();
    const newRec: NftGiftRecord = {
      id: `local_forge_${Date.now()}`,
      giftId: resultGift.id,
      giftName: resultGift.name,
      rarity: resultGift.rarity,
      editionNumber: nextEdition,
      senderId: user.uid,
      senderName: 'VOIDCORE Forge',
      recipientId: user.uid,
      recipientName: actorName,
      discussionId: '',
      replyId: '',
      message: `Forged from 3× ${sourceRecords[0].rarity}`,
      isFreePromo: true,
      pricePaid: 0,
      currency: 'USD',
      createdAt: nowIso,
    };
    const logItem: NftCraftLog = {
      id: `local_craft_${Date.now()}`,
      userId: user.uid,
      userName: actorName,
      sourceGiftIds: sourceRecords.map((r) => r.giftId),
      sourceRarity: sourceRecords[0].rarity,
      resultGiftId: resultGift.id,
      resultGiftName: resultGift.name,
      resultRarity: resultGift.rarity,
      createdAt: nowIso,
    };
    setNftGifts((prev) => [newRec, ...prev.filter((g) => !consumedIds.has(g.id))]);
    setCraftLogs((prev) => {
      const next = [logItem, ...prev];
      try { localStorage.setItem('voidcore_craft_logs_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      await addDoc(collection(db, 'nftCraftLogs'), {
        userId: user.uid,
        userName: actorName.slice(0, 64),
        sourceGiftIds: logItem.sourceGiftIds,
        sourceRarity: logItem.sourceRarity,
        resultGiftId: logItem.resultGiftId,
        resultGiftName: logItem.resultGiftName.slice(0, 120),
        resultRarity: logItem.resultRarity,
        createdAt: serverTimestamp(),
      });
    } catch {
      // keep local craft log
    }
  };

  const handleCreateHackathon = async (args: {
    title: string;
    description: string;
    theme: string;
    prizeBadge: string;
    rewardXp: number;
    endsAt: string;
  }) => {
    if (!user) return;
    const actorName = profile?.displayName || user.email?.split('@')[0] || 'Member';
    const nowIso = new Date().toISOString();
    const localHack: HackathonEvent = {
      id: `local_hack_${Date.now()}`,
      title: args.title,
      description: args.description,
      theme: args.theme,
      prizeBadge: args.prizeBadge,
      rewardXp: args.rewardXp,
      endsAt: args.endsAt,
      status: 'active',
      creatorId: user.uid,
      creatorName: actorName,
      submissions: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setHackathons((prev) => {
      const next = [localHack, ...prev];
      try { localStorage.setItem('voidcore_hackathons_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      const ref = await addDoc(collection(db, 'hackathons'), {
        title: args.title.slice(0, 120),
        description: args.description.slice(0, 1000),
        theme: args.theme.slice(0, 80),
        prizeBadge: args.prizeBadge.slice(0, 80),
        rewardXp: args.rewardXp,
        endsAt: args.endsAt,
        status: 'active',
        creatorId: user.uid,
        creatorName: actorName.slice(0, 64),
        submissions: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setHackathons((prev) => prev.map((h) => (h.id === localHack.id ? { ...h, id: ref.id } : h)));
    } catch {
      // keep local hackathon
    }
  };

  const handleSubmitHackathonEntry = async (
    hackathonId: string,
    args: { title: string; description: string; projectUrl: string; teamTag?: string }
  ) => {
    if (!user) return;
    const actorName = profile?.displayName || user.email?.split('@')[0] || 'Member';
    const newSub: HackathonSubmission = {
      id: `sub_${Date.now()}`,
      title: args.title,
      description: args.description,
      projectUrl: args.projectUrl,
      authorId: user.uid,
      authorName: actorName,
      ...(args.teamTag ? { teamTag: args.teamTag } : {}),
      votesCount: 1,
      voterIds: [user.uid],
      createdAt: new Date().toISOString(),
    };
    let updatedSubs: HackathonSubmission[] = [];
    setHackathons((prev) => {
      const next = prev.map((h) => {
        if (h.id !== hackathonId) return h;
        updatedSubs = [newSub, ...h.submissions];
        return { ...h, submissions: updatedSubs, updatedAt: new Date().toISOString() };
      });
      try { localStorage.setItem('voidcore_hackathons_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!hackathonId.startsWith('local_') && !hackathonId.startsWith('hack-')) {
      void updateDoc(doc(db, 'hackathons', hackathonId), {
        submissions: updatedSubs,
        updatedAt: serverTimestamp(),
      }).catch(() => { /* ignore */ });
    }
  };

  const handleVoteHackathonEntry = async (hackathonId: string, submissionId: string) => {
    if (!user) return;
    let updatedSubs: HackathonSubmission[] = [];
    setHackathons((prev) => {
      const next = prev.map((h) => {
        if (h.id !== hackathonId) return h;
        updatedSubs = h.submissions.map((sub) => {
          if (sub.id !== submissionId) return sub;
          const voted = sub.voterIds.includes(user.uid);
          const voterIds = voted ? sub.voterIds.filter((id) => id !== user.uid) : [...sub.voterIds, user.uid];
          return { ...sub, voterIds, votesCount: Math.max(0, sub.votesCount + (voted ? -1 : 1)) };
        });
        return { ...h, submissions: updatedSubs, updatedAt: new Date().toISOString() };
      });
      try { localStorage.setItem('voidcore_hackathons_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!hackathonId.startsWith('local_') && !hackathonId.startsWith('hack-')) {
      void updateDoc(doc(db, 'hackathons', hackathonId), {
        submissions: updatedSubs,
        updatedAt: serverTimestamp(),
      }).catch(() => { /* ignore */ });
    }
  };

  const handleCreateBounty = async (args: {
    title: string;
    description: string;
    category: BountyTask['category'];
    rewardUsd: number;
    rewardXp: number;
  }) => {
    if (!user) return;
    const actorName = profile?.displayName || user.email?.split('@')[0] || 'Member';
    const nowIso = new Date().toISOString();
    const localBounty: BountyTask = {
      id: `local_bounty_${Date.now()}`,
      title: args.title,
      description: args.description,
      category: args.category,
      rewardUsd: args.rewardUsd,
      rewardXp: args.rewardXp,
      status: 'open',
      authorId: user.uid,
      authorName: actorName,
      assigneeId: '',
      assigneeName: '',
      applications: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setBounties((prev) => {
      const next = [localBounty, ...prev];
      try { localStorage.setItem('voidcore_bounties_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      const ref = await addDoc(collection(db, 'bounties'), {
        title: args.title.slice(0, 140),
        description: args.description.slice(0, 1200),
        category: args.category,
        rewardUsd: args.rewardUsd,
        rewardXp: args.rewardXp,
        status: 'open',
        authorId: user.uid,
        authorName: actorName.slice(0, 64),
        assigneeId: '',
        assigneeName: '',
        applications: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setBounties((prev) => prev.map((b) => (b.id === localBounty.id ? { ...b, id: ref.id } : b)));
    } catch {
      // keep local bounty
    }
  };

  const handleApplyBounty = async (bountyId: string, args: { pitch: string; estimatedDays: number }) => {
    if (!user) return;
    const actorName = profile?.displayName || user.email?.split('@')[0] || 'Member';
    const app: BountyApplication = {
      id: `app_${Date.now()}`,
      userId: user.uid,
      userName: actorName,
      pitch: args.pitch,
      estimatedDays: args.estimatedDays,
      createdAt: new Date().toISOString(),
    };
    let nextApps: BountyApplication[] = [];
    setBounties((prev) => {
      const next = prev.map((b) => {
        if (b.id !== bountyId) return b;
        nextApps = [...b.applications, app];
        return { ...b, applications: nextApps, updatedAt: new Date().toISOString() };
      });
      try { localStorage.setItem('voidcore_bounties_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!bountyId.startsWith('local_') && !bountyId.startsWith('bounty-seed-')) {
      void updateDoc(doc(db, 'bounties', bountyId), {
        applications: nextApps,
        updatedAt: serverTimestamp(),
      }).catch(() => { /* ignore */ });
    }
  };

  const handleAssignBounty = async (bountyId: string, applicantId: string, applicantName: string) => {
    setBounties((prev) => {
      const next = prev.map((b) =>
        b.id === bountyId
          ? { ...b, status: 'in_progress' as const, assigneeId: applicantId, assigneeName: applicantName, updatedAt: new Date().toISOString() }
          : b
      );
      try { localStorage.setItem('voidcore_bounties_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!bountyId.startsWith('local_') && !bountyId.startsWith('bounty-seed-')) {
      void updateDoc(doc(db, 'bounties', bountyId), {
        status: 'in_progress',
        assigneeId: applicantId,
        assigneeName: applicantName.slice(0, 64),
        updatedAt: serverTimestamp(),
      }).catch(() => { /* ignore */ });
    }
  };

  const handleCompleteBounty = async (bountyId: string) => {
    setBounties((prev) => {
      const next = prev.map((b) =>
        b.id === bountyId ? { ...b, status: 'completed' as const, updatedAt: new Date().toISOString() } : b
      );
      try { localStorage.setItem('voidcore_bounties_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!bountyId.startsWith('local_') && !bountyId.startsWith('bounty-seed-')) {
      void updateDoc(doc(db, 'bounties', bountyId), {
        status: 'completed',
        updatedAt: serverTimestamp(),
      }).catch(() => { /* ignore */ });
    }
  };

  const handleToggleReleaseSub = (softwareId: string) => {
    const key = `voidcore_release_subs_${user?.uid || 'guest'}`;
    setSubscribedSoftwareIds((prev) => {
      const next = prev.includes(softwareId) ? prev.filter((id) => id !== softwareId) : [...prev, softwareId];
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const handleAddChangelog = async (args: {
    softwareId: string;
    version: string;
    title: string;
    notes: string;
    changeType: SoftwareChangelogEntry['changeType'];
  }) => {
    if (!user) return;
    const actorName = profile?.displayName || user.email?.split('@')[0] || 'Developer';
    const localEntry: SoftwareChangelogEntry = {
      id: `local_cl_${Date.now()}`,
      softwareId: args.softwareId,
      version: args.version,
      title: args.title,
      notes: args.notes,
      changeType: args.changeType,
      authorId: user.uid,
      authorName: actorName,
      createdAt: new Date().toISOString(),
    };
    setChangelogEntries((prev) => {
      const next = [localEntry, ...prev];
      try { localStorage.setItem('voidcore_changelogs_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      const ref = await addDoc(collection(db, 'softwareChangelogs'), {
        softwareId: args.softwareId,
        version: args.version.slice(0, 32),
        title: args.title.slice(0, 120),
        notes: args.notes.slice(0, 1500),
        changeType: args.changeType,
        authorId: user.uid,
        authorName: actorName.slice(0, 64),
        createdAt: serverTimestamp(),
      });
      setChangelogEntries((prev) => prev.map((e) => (e.id === localEntry.id ? { ...e, id: ref.id } : e)));
    } catch {
      // keep local entry
    }
  };

  const handleCreateSnippet = async (args: {
    title: string;
    description: string;
    language: SnippetLanguage;
    code: string;
    tags: string[];
  }) => {
    if (!user) return;
    const actorName = profile?.displayName || user.email?.split('@')[0] || 'Developer';
    const localSnippet: CodeSnippetRecord = {
      id: `local_snip_${Date.now()}`,
      title: args.title,
      description: args.description,
      language: args.language,
      code: args.code,
      tags: args.tags,
      authorId: user.uid,
      authorName: actorName,
      likesCount: 0,
      likedBy: [],
      createdAt: new Date().toISOString(),
    };
    setCodeSnippets((prev) => {
      const next = [localSnippet, ...prev];
      try { localStorage.setItem('voidcore_snippets_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      const ref = await addDoc(collection(db, 'codeSnippets'), {
        title: args.title.slice(0, 120),
        description: args.description.slice(0, 400),
        language: args.language,
        code: args.code.slice(0, 8000),
        tags: args.tags.slice(0, 10),
        authorId: user.uid,
        authorName: actorName.slice(0, 64),
        likesCount: 0,
        likedBy: [],
        createdAt: serverTimestamp(),
      });
      setCodeSnippets((prev) => prev.map((s) => (s.id === localSnippet.id ? { ...s, id: ref.id } : s)));
    } catch {
      // keep local snippet
    }
  };

  const handleToggleLikeSnippet = async (snippetId: string) => {
    if (!user) return;
    let nextCount = 0;
    let nextLikedBy: string[] = [];
    setCodeSnippets((prev) => {
      const next = prev.map((s) => {
        if (s.id !== snippetId) return s;
        const liked = s.likedBy.includes(user.uid);
        nextLikedBy = liked ? s.likedBy.filter((id) => id !== user.uid) : [...s.likedBy, user.uid];
        nextCount = Math.max(0, s.likesCount + (liked ? -1 : 1));
        return { ...s, likedBy: nextLikedBy, likesCount: nextCount };
      });
      try { localStorage.setItem('voidcore_snippets_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!snippetId.startsWith('local_') && !snippetId.startsWith('snip-seed-')) {
      void updateDoc(doc(db, 'codeSnippets', snippetId), {
        likesCount: nextCount,
        likedBy: nextLikedBy,
      }).catch(() => { /* ignore */ });
    }
  };

  const handleDeleteSnippet = async (snippetId: string) => {
    setCodeSnippets((prev) => {
      const next = prev.filter((s) => s.id !== snippetId);
      try { localStorage.setItem('voidcore_snippets_v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (!snippetId.startsWith('local_') && !snippetId.startsWith('snip-seed-')) {
      void deleteDoc(doc(db, 'codeSnippets', snippetId)).catch(() => { /* ignore */ });
    }
  };

  const handlePurchasePaidNft = async (gift: NftGiftDefinition) => {
    if (!user) {
      navigate('login');
      return;
    }
    const price = getNftCheckoutPrice(gift);
    if (price <= 0) {
      await handleClaimNftGift(gift);
      return;
    }
    const defaultMethod = paymentMethods.find((m) => m.isDefaultBuy) || paymentMethods[0] || null;
    if (!defaultMethod) {
      notify(
        language === 'ru'
          ? 'Привяжите карту или крипто-кошелёк в разделе «Кошелёк», чтобы купить платный NFT.'
          : language === 'ka'
            ? 'დაამატეთ ბარათი ან კრიპტო საფულე.'
            : 'Link a card or crypto wallet first to purchase paid NFTs.'
      );
      navigate('wallet');
      return;
    }
    const breakdown = calculateOrderBreakdown([price]);
    const label = formatPaymentMethodLabel(defaultMethod).slice(0, 120);
    const localizedName = language === 'ru' ? gift.nameRu : language === 'ka' ? gift.nameKa : gift.name;
    try {
      const ref = await addDoc(collection(db, 'orders'), {
        buyerId: user.uid,
        buyerEmail: user.email || 'user@voidcore.local',
        itemIds: [`nft_${gift.id}`],
        itemTitles: [`NFT: ${localizedName}`.slice(0, 100)],
        subtotal: breakdown.subtotal,
        platformFee: breakdown.platformFee,
        total: breakdown.total,
        currency: 'USD',
        paymentMode: 'test_unconfigured',
        paymentMethodType: defaultMethod.type,
        paymentMethodLabel: label,
        status: 'pending_payment_provider',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) => [
        {
          id: ref.id,
          buyerId: user.uid,
          buyerEmail: user.email || '',
          itemIds: [`nft_${gift.id}`],
          itemTitles: [`NFT: ${localizedName}`],
          subtotal: breakdown.subtotal,
          platformFee: breakdown.platformFee,
          total: breakdown.total,
          currency: 'USD',
          paymentMode: 'test_unconfigured',
          paymentMethodType: defaultMethod.type,
          paymentMethodLabel: label,
          status: 'pending_payment_provider',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      notify(
        language === 'ru'
          ? `Заказ на NFT «${localizedName}» ($${price}) создан. Списание активируется после подключения платёжного шлюза.`
          : language === 'ka'
            ? `NFT «${localizedName}» ($${price}) შეკვეთა შენახულია.`
            : `Order for NFT "${localizedName}" ($${price}) recorded as pending payment provider.`
      );
      navigate('purchases');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    }
  };

  const handlePublishGame = async (data: {
    title: string;
    genre: GameGenre;
    description: string;
    gameUrl: string;
    controlsHint: string;
    accentHex: string;
  }) => {
    if (!user) {
      navigate('login');
      return;
    }
    if (profile?.isBanned) {
      notify(
        language === 'ru'
          ? 'Ваш аккаунт заблокирован после 3 предупреждений.'
          : language === 'ka'
            ? 'თქვენი ანგარიში დაბლოკილია.'
            : 'Your account is banned after 3 warnings.'
      );
      return;
    }
    if (!isSafeGameUrl(data.gameUrl)) {
      notify('Only valid public HTTPS game URLs are allowed.');
      return;
    }
    const creatorName = (profile?.displayName || user.email?.split('@')[0] || 'Developer').slice(0, 64);
    const cleanTitle = data.title.trim().slice(0, 80);
    const cleanDesc = data.description.trim().slice(0, 600);
    const cleanUrl = data.gameUrl.trim().slice(0, 500);
    const cleanControls = data.controlsHint.trim().slice(0, 140);
    try {
      const ref = await addDoc(collection(db, 'games'), {
        title: cleanTitle,
        genre: data.genre,
        description: cleanDesc,
        gameUrl: cleanUrl,
        controlsHint: cleanControls,
        accentHex: data.accentHex,
        creatorId: user.uid,
        creatorName,
        playsCount: 0,
        likesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const nowIso = new Date().toISOString();
      setGames((prev) => [
        {
          id: ref.id,
          title: cleanTitle,
          genre: data.genre,
          description: cleanDesc,
          gameUrl: cleanUrl,
          controlsHint: cleanControls,
          accentHex: data.accentHex,
          creatorId: user.uid,
          creatorName,
          playsCount: 0,
          likesCount: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...prev,
      ]);
      notify(
        language === 'ru'
          ? 'Игра опубликована в аркаде VOIDCORE.'
          : language === 'ka'
            ? 'თამაში გამოქვეყნდა.'
            : 'Game published to VOIDCORE Arcade.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'games');
    }
  };

  const handlePlayGame = async (game: GameListing) => {
    setGames((prev) =>
      prev.map((g) => (g.id === game.id ? { ...g, playsCount: g.playsCount + 1 } : g))
    );
    if (!user) return;
    try {
      await updateDoc(doc(db, 'games', game.id), { playsCount: increment(1) });
    } catch {
      // Non-fatal counter update
    }
  };

  const handleLikeGame = async (game: GameListing) => {
    if (!user) {
      navigate('login');
      return;
    }
    try {
      await updateDoc(doc(db, 'games', game.id), { likesCount: increment(1) });
      setGames((prev) =>
        prev.map((g) => (g.id === game.id ? { ...g, likesCount: g.likesCount + 1 } : g))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `games/${game.id}`);
    }
  };

  const handleDeleteGame = async (gameId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'games', gameId));
      setGames((prev) => prev.filter((g) => g.id !== gameId));
      notify(
        language === 'ru'
          ? 'Игра удалена.'
          : language === 'ka'
            ? 'თამაში წაიშალა.'
            : 'Game removed.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `games/${gameId}`);
    }
  };

  const handleConfirmModeration = async ({
    target,
    reason,
    deleteContent,
  }: {
    target: ModerationTarget;
    reason: string;
    deleteContent: boolean;
  }) => {
    if (!user || !isAdmin) return;
    try {
      const targetProfRef = doc(db, 'publicProfiles', target.targetUid);
      const targetProfSnap = await getDoc(targetProfRef);
      const existingData = targetProfSnap.exists() ? targetProfSnap.data() : null;
      const prevWarnings = Number(existingData?.warningsCount || target.currentWarnings || 0);
      const prevBanned = Boolean(existingData?.isBanned ?? target.currentlyBanned);
      const strike = computeWarningStrike(prevWarnings, prevBanned);
      const nextBanReason = strike.nextIsBanned
        ? (strike.shouldAutoBan ? reason : String(existingData?.banReason || reason)).slice(0, 300)
        : '';

      if (deleteContent) {
        if (target.contentType === 'software') {
          await deleteDoc(doc(db, 'software', target.contentId));
          setSoftware((prev) => prev.filter((item) => item.id !== target.contentId));
        } else if (target.contentType === 'service') {
          await deleteDoc(doc(db, 'services', target.contentId));
          setServices((prev) => prev.filter((item) => item.id !== target.contentId));
        } else if (target.contentType === 'chat_message') {
          await deleteDoc(doc(db, 'globalChat', target.contentId));
        }
      }

      if (targetProfSnap.exists()) {
        await updateDoc(targetProfRef, {
          warningsCount: strike.nextWarningsCount,
          isBanned: strike.nextIsBanned,
          banReason: nextBanReason,
          updatedAt: serverTimestamp(),
        });
      }

      const warnRef = await addDoc(collection(db, 'moderationWarnings'), {
        targetUid: target.targetUid,
        targetName: target.targetName.slice(0, 64),
        scope: target.scope,
        reason: reason.slice(0, 300),
        contentType: target.contentType,
        contentId: target.contentId.slice(0, 128),
        contentExcerpt: target.contentExcerpt.slice(0, 240),
        contentDeleted: deleteContent,
        strikeNumber: strike.nextWarningsCount,
        triggeredBan: strike.shouldAutoBan,
        issuedBy: user.uid,
        issuedByEmail: (user.email || 'admin@voidcore').slice(0, 200),
        createdAt: serverTimestamp(),
      });

      const notifTitle = strike.shouldAutoBan
        ? language === 'ru'
          ? `Аккаунт заблокирован (${strike.nextWarningsCount}/${MAX_WARNINGS_BEFORE_BAN})`
          : `Account banned (${strike.nextWarningsCount}/${MAX_WARNINGS_BEFORE_BAN})`
        : language === 'ru'
          ? `Предупреждение ${strike.nextWarningsCount}/${MAX_WARNINGS_BEFORE_BAN}`
          : `Warning ${strike.nextWarningsCount}/${MAX_WARNINGS_BEFORE_BAN}`;

      await addDoc(collection(db, 'notifications'), {
        userId: target.targetUid,
        type: 'moderation',
        title: notifTitle,
        message: reason.slice(0, 380),
        linkPage: 'notifications',
        read: false,
        createdAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'auditLogs'), {
        actorId: user.uid,
        actorEmail: user.email || 'admin@voidcore',
        action: strike.shouldAutoBan ? `${target.scope}_warn_autoban` : `${target.scope}_warn_${strike.nextWarningsCount}`,
        target: `${target.targetUid} (${target.contentId})`,
        note: reason.slice(0, 300),
        createdAt: serverTimestamp(),
      });

      setDevelopers((prev) =>
        prev.map((d) =>
          d.uid === target.targetUid
            ? { ...d, warningsCount: strike.nextWarningsCount, isBanned: strike.nextIsBanned, banReason: nextBanReason }
            : d
        )
      );
      setWarnings((prev) => [
        {
          id: warnRef.id,
          targetUid: target.targetUid,
          targetName: target.targetName,
          scope: target.scope,
          reason,
          contentType: target.contentType,
          contentId: target.contentId,
          contentExcerpt: target.contentExcerpt,
          contentDeleted: deleteContent,
          strikeNumber: strike.nextWarningsCount,
          triggeredBan: strike.shouldAutoBan,
          issuedBy: user.uid,
          issuedByEmail: user.email || 'admin@voidcore',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);

      notify(
        strike.shouldAutoBan
          ? language === 'ru'
            ? `${target.targetName}: выдано 3-е предупреждение — аккаунт автоматически ЗАБАНЕН.`
            : `${target.targetName}: 3rd warning issued — account automatically banned.`
          : language === 'ru'
            ? `${target.targetName}: выдано предупреждение ${strike.nextWarningsCount}/${MAX_WARNINGS_BEFORE_BAN}.`
            : `${target.targetName}: warning ${strike.nextWarningsCount}/${MAX_WARNINGS_BEFORE_BAN} issued.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'moderationWarnings');
    }
  };

  const handleUnbanAndResetWarnings = async (targetUid: string, targetName: string) => {
    if (!user || !isFullAdmin) return;
    try {
      await updateDoc(doc(db, 'publicProfiles', targetUid), {
        isBanned: false,
        warningsCount: 0,
        banReason: '',
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        userId: targetUid,
        type: 'moderation',
        title: language === 'ru' ? 'Бан снят, предупреждения сброшены' : 'Account unbanned',
        message:
          language === 'ru'
            ? 'Администратор снял блокировку и обнулил счётчик предупреждений.'
            : 'An administrator lifted your ban and reset your warning count.',
        linkPage: 'dashboard',
        read: false,
        createdAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'auditLogs'), {
        actorId: user.uid,
        actorEmail: user.email || 'admin@voidcore',
        action: 'user_unbanned_reset',
        target: targetUid,
        note: `Unbanned ${targetName}`,
        createdAt: serverTimestamp(),
      });
      setDevelopers((prev) =>
        prev.map((d) =>
          d.uid === targetUid ? { ...d, isBanned: false, warningsCount: 0, banReason: '' } : d
        )
      );
      notify(
        language === 'ru'
          ? `Аккаунт ${targetName} разблокирован.`
          : `${targetName} has been unbanned.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${targetUid}`);
    }
  };

  const openSoftwareModModal = (item: SoftwareProduct) => {
    const dev = developers.find((d) => d.uid === item.sellerId);
    setModTarget({
      scope: 'sales',
      contentType: 'software',
      contentId: item.id,
      contentTitle: item.title,
      contentExcerpt: item.shortDescription.slice(0, 220),
      targetUid: item.sellerId,
      targetName: item.sellerName,
      currentWarnings: dev?.warningsCount || 0,
      currentlyBanned: Boolean(dev?.isBanned),
    });
  };

  const openServiceModModal = (svc: ServiceListing) => {
    const dev = developers.find((d) => d.uid === svc.sellerId);
    setModTarget({
      scope: 'services',
      contentType: 'service',
      contentId: svc.id,
      contentTitle: svc.title,
      contentExcerpt: svc.description.slice(0, 220),
      targetUid: svc.sellerId,
      targetName: svc.sellerName,
      currentWarnings: dev?.warningsCount || 0,
      currentlyBanned: Boolean(dev?.isBanned),
    });
  };

  const openChatModModal = (msg: GlobalChatMessage) => {
    const dev = developers.find((d) => d.uid === msg.authorId);
    setModTarget({
      scope: 'chat',
      contentType: 'chat_message',
      contentId: msg.id,
      contentTitle: `[${msg.room}] ${msg.authorName}`,
      contentExcerpt: msg.body.slice(0, 220),
      targetUid: msg.authorId,
      targetName: msg.authorName,
      currentWarnings: dev?.warningsCount || 0,
      currentlyBanned: Boolean(dev?.isBanned),
    });
  };

  const handleLogout = async () => {
    await signOut(auth);
    notify('Signed out.');
    navigate('home');
  };

  const activeSoftware = software.find((s) => s.id === routeParam) || software[0];
  const cartSoftwareIds = new Set(cart.map((c) => c.softwareId));
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  return (
    <div className="relative min-h-screen bg-[#0E1116] text-[#F1F5F9] flex flex-col isolate">
      {!showIntro && (
        <Voidcore3DStage
          activeExhibit={activeExhibit}
          finish={materialFinish}
          exploded={exploded}
          autoRotate={autoRotate3D}
          interactive={zenMode3D}
          resetSignal={cameraResetSignal}
        />
      )}
      <CustomCursor />
      {showIntro && <CinematicIntro onComplete={handleIntroComplete} shortMode={introShort} />}

      {!showIntro && (
        <ExhibitionDock
          language={language}
          open={dockOpen}
          onToggleOpen={() => setDockOpen((v) => !v)}
          zenMode={zenMode3D}
          onToggleZenMode={() => {
            setZenMode3D((prev) => {
              const next = !prev;
              if (next) setDockOpen(true);
              return next;
            });
          }}
          activeExhibit={activeExhibit}
          onSelectExhibit={(id) => setActiveExhibit(id)}
          finish={materialFinish}
          onSelectFinish={setMaterialFinish}
          exploded={exploded}
          onChangeExploded={setExploded}
          autoRotate={autoRotate3D}
          onToggleAutoRotate={() => setAutoRotate3D((v) => !v)}
          onResetCamera={() => {
            setExploded(0);
            setCameraResetSignal((n) => n + 1);
          }}
        />
      )}

      {!showIntro && !zenMode3D && (
        <AmbientSynthDock
          language={language}
          externalToggleSignal={synthToggleSignal}
          onOpenTerminal={() => setTerminalOpen(true)}
        />
      )}

      <div
        className={`relative z-10 flex flex-col min-h-screen transition-opacity duration-300 ${
          zenMode3D ? 'opacity-0 pointer-events-none select-none' : 'opacity-100'
        }`}
      >
      <Navbar
        route={route}
        onNavigate={navigate}
        language={language}
        onLanguageChange={handleLanguageChange}
        t={t}
        user={user}
        profile={profile}
        isAdmin={isAdmin}
        cartCount={cart.length}
        unreadNotifications={unreadNotifications}
        notifications={notifications}
        onMarkAllRead={handleMarkAllRead}
        onOpenSearch={() => setSearchOpen(true)}
        onLogout={() => void handleLogout()}
      />

      {isBanned && (
        <div className="bg-[#2a0c12]/94 border-b border-[#7DD3FC]/45 px-5 py-3">
          <div className="max-w-[1320px] mx-auto flex items-center gap-2.5 text-xs text-[#F1F5F9]">
            <Ban className="w-4 h-4 text-[#7DD3FC] shrink-0" />
            <span>
              {language === 'ru'
                ? `Ваш аккаунт заблокирован после 3 предупреждений (${profile?.warningsCount || 3}/3).${profile?.banReason ? ` Причина: ${profile.banReason}` : ''}`
                : language === 'ka'
                  ? `თქვენი ანგარიში დაბლოკილია 3 გაფრთხილების შემდეგ.`
                  : `Your account has been banned after 3 warnings (${profile?.warningsCount || 3}/3).${profile?.banReason ? ` Reason: ${profile.banReason}` : ''}`}
            </span>
          </div>
        </div>
      )}

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${route}-${routeParam || ''}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
        {route === 'home' && (
          <HomeView
            t={t}
            language={language}
            software={software}
            publications={publications}
            discussions={discussions}
            developers={developers}
            isSignedIn={Boolean(user)}
            activeExhibit={activeExhibit}
            onSelectExhibit={setActiveExhibit}
            craftLogs={craftLogs}
            hackathons={hackathons}
            bounties={bounties}
            gameScores={gameScores}
            snippets={codeSnippets}
            onOpenZen3D={(id) => {
              if (id) setActiveExhibit(id);
              setDockOpen(true);
              setZenMode3D(true);
            }}
            onNavigate={navigate}
            onSelectCategory={(cat) => {
              setMarketplaceCategory(cat);
              navigate('marketplace');
            }}
          />
        )}

        {route === 'marketplace' && (
          <MarketplaceView
            key={marketplaceCategory}
            t={t}
            language={language}
            software={software}
            initialCategory={marketplaceCategory}
            isSignedIn={Boolean(user)}
            user={user}
            displayName={profile?.displayName || user?.email?.split('@')[0] || 'Member'}
            currentUid={user?.uid}
            canModerateSales={canModerateSales}
            favoriteIds={favoriteIds}
            cartSoftwareIds={cartSoftwareIds}
            collections={softwareCollections}
            bundles={softwareBundles}
            onCreateCollection={handleCreateCollection}
            onDeleteCollection={handleDeleteCollection}
            onToggleSoftwareInCollection={handleToggleSoftwareInCollection}
            onAddBundleToCart={handleAddBundleToCart}
            onToggleFavorite={(id) => void handleToggleFavorite(id)}
            onAddToCart={(item) => void handleAddToCart(item)}
            onModerateSoftware={openSoftwareModModal}
            onNavigate={navigate}
          />
        )}

        {route === 'services' && (
          <ServicesView
            t={t}
            language={language}
            user={user}
            services={services}
            serviceOrders={serviceOrders}
            serviceReviews={serviceReviews}
            canModerateServices={canModerateServices}
            isBanned={isBanned}
            onModerateService={openServiceModModal}
            onCreateService={handleCreateService}
            onToggleServiceStatus={handleToggleServiceStatus}
            onDeleteService={handleDeleteService}
            onCreateServiceOrder={handleCreateServiceOrder}
            onUpdateOrderStatus={handleUpdateServiceOrderStatus}
            onSubmitServiceReview={handleSubmitServiceReview}
            bounties={bounties}
            onCreateBounty={handleCreateBounty}
            onApplyBounty={handleApplyBounty}
            onAssignBounty={handleAssignBounty}
            onCompleteBounty={handleCompleteBounty}
            onNavigate={navigate}
          />
        )}

        {route === 'games' && (
          <GamesView
            language={language}
            user={user}
            displayName={profile?.displayName || user?.email?.split('@')[0] || 'Member'}
            isAdmin={isFullAdmin}
            games={games}
            gameScores={gameScores}
            onSubmitScore={handleSubmitGameScore}
            onPublishGame={handlePublishGame}
            onPlayGame={handlePlayGame}
            onLikeGame={handleLikeGame}
            onDeleteGame={handleDeleteGame}
            onGiftCreator={() => navigate('community')}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {route === 'roadmap' && (
          <RoadmapView
            language={language}
            user={user}
            isAdmin={isFullAdmin}
            ideas={roadmapIdeas}
            onCreateIdea={handleCreateRoadmapIdea}
            onToggleVote={handleToggleVoteRoadmapIdea}
            onUpdateStatus={handleUpdateRoadmapStatus}
            onDeleteIdea={handleDeleteRoadmapIdea}
            onRequireLogin={() => navigate('login')}
          />
        )}

        {route === 'software-detail' &&
          (activeSoftware ? (
            <SoftwareDetailView
              t={t}
              language={language}
              item={activeSoftware}
              user={user}
              isAdmin={isFullAdmin}
              displayName={profile?.displayName || user?.email?.split('@')[0] || 'Member'}
              isFavorite={favoriteIds.has(activeSoftware.id)}
              inCart={cartSoftwareIds.has(activeSoftware.id)}
              changelogEntries={changelogEntries}
              isReleaseSubscribed={subscribedSoftwareIds.includes(activeSoftware.id)}
              onToggleReleaseSub={handleToggleReleaseSub}
              onAddChangelog={handleAddChangelog}
              onToggleFavorite={(id) => void handleToggleFavorite(id)}
              onAddToCart={(item) => void handleAddToCart(item)}
              onNavigate={navigate}
              onNotify={notify}
            />
          ) : (
            <div className="max-w-xl mx-auto px-5 py-20 text-center space-y-5">
              <h1 className="font-display text-2xl font-semibold text-[#F1F5F9]">
                {t.marketplace.noCatalogTitle}
              </h1>
              <p className="text-sm text-[#94A3B8] leading-relaxed">{t.marketplace.noCatalogBody}</p>
              <button
                type="button"
                onClick={() => navigate(user ? 'upload' : 'register')}
                className="px-6 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
              >
                {t.nav.upload}
              </button>
            </div>
          ))}

        {route === 'upload' && (
          <SoftwareUploadView
            user={user}
            displayName={profile?.displayName || user?.email?.split('@')[0] || 'Developer'}
            onAddSoftware={(created) =>
              setSoftware((prev) => [created, ...prev.filter((item) => item.id !== created.id)])
            }
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {(route === 'login' || route === 'register' || route === 'forgot-password') && (
          <AuthViews
            mode={route}
            language={language}
            onNavigate={navigate}
            onAuthenticated={async (extra) => {
              if (auth.currentUser) await ensureUserProfile(auth.currentUser, extra);
            }}
            onNotify={notify}
          />
        )}

        {(route === 'community' || route === 'discussion-detail') && (
          <CommunityViews
            t={t}
            language={language}
            discussions={discussions}
            developers={developers}
            nftGifts={nftGifts}
            communityDefs={communityDefs}
            jokes={jokes}
            games={games}
            followingIds={followingIds}
            marketListings={nftMarketListings}
            onCreateMarketListing={handleCreateMarketListing}
            onBidMarketListing={handleBidMarketListing}
            onBuyMarketListing={handleBuyMarketListing}
            onCancelMarketListing={handleCancelMarketListing}
            profile={profile}
            craftLogs={craftLogs}
            onClaimCapsuleGift={handleClaimCapsuleGift}
            onCraftNfts={handleCraftNfts}
            onSaveShowroom={handleSaveShowroom}
            selectedId={route === 'discussion-detail' ? routeParam : undefined}
            user={user}
            displayName={profile?.displayName || 'Member'}
            isAdmin={isFullAdmin}
            canModerateChat={canModerateChat}
            isBanned={isBanned}
            banReason={profile?.banReason || ''}
            onModerateChatMessage={openChatModModal}
            onNavigate={navigate}
            onAddDiscussion={(d) => setDiscussions((prev) => [d, ...prev])}
            onUpdateDiscussion={(id, patch) =>
              setDiscussions((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
            }
            onDeleteDiscussion={(id) => setDiscussions((prev) => prev.filter((item) => item.id !== id))}
            onStartMessage={(target) => {
              setActiveRecipient(target);
              navigate(user ? 'messages' : 'login');
            }}
            onClaimNftGift={handleClaimNftGift}
            onPurchasePaidNft={(gift) => void handlePurchasePaidNft(gift)}
            onSendNftGift={handleSendNftGift}
            onCreateCustomNft={handleCreateCustomNft}
            onAddJoke={handleAddJoke}
            onLikeJoke={handleLikeJoke}
            onNotify={notify}
          />
        )}

        {(route === 'articles' || route === 'article-detail') && (
          <ArticlesViews
            language={language}
            publications={publications}
            snippets={codeSnippets}
            selectedId={route === 'article-detail' ? routeParam : undefined}
            user={user}
            isAdmin={isFullAdmin}
            displayName={profile?.displayName || 'Author'}
            onNavigate={navigate}
            onAddPublication={(p) => setPublications((prev) => [p, ...prev])}
            onCreateSnippet={handleCreateSnippet}
            onToggleLikeSnippet={handleToggleLikeSnippet}
            onDeleteSnippet={handleDeleteSnippet}
            onNotify={notify}
          />
        )}

        {(route === 'developers' || route === 'developer-profile') && (
          <DevelopersViews
            t={t}
            language={language}
            developers={developers}
            software={software}
            publications={publications}
            nftGifts={nftGifts}
            communityDefs={communityDefs}
            discussions={discussions}
            games={games}
            gameScores={gameScores}
            teams={teams}
            hackathons={hackathons}
            selectedUid={route === 'developer-profile' ? routeParam : undefined}
            currentUid={user?.uid}
            user={user}
            isAdmin={isFullAdmin}
            followingIds={followingIds}
            onToggleFollow={(uid) => void handleToggleFollow(uid)}
            onStartMessage={(target) => {
              setActiveRecipient(target);
              navigate(user ? 'messages' : 'login');
            }}
            onCreateTeam={handleCreateTeam}
            onJoinTeam={handleJoinTeam}
            onLeaveTeam={handleLeaveTeam}
            onDeleteTeam={handleDeleteTeam}
            onCreateHackathon={handleCreateHackathon}
            onSubmitHackathonEntry={handleSubmitHackathonEntry}
            onVoteHackathonEntry={handleVoteHackathonEntry}
            onNavigate={navigate}
          />
        )}

        {(route === 'cart' || route === 'checkout' || route === 'purchases' || route === 'seller') && (
          <CommerceViews
            t={t}
            language={language}
            mode={route}
            cart={cart}
            orders={orders}
            mySoftware={software.filter((s) => user && s.sellerId === user.uid)}
            paymentMethods={paymentMethods}
            sellerPayouts={sellerPayouts}
            sellerSales={sellerSales}
            promoCodes={promoCodes}
            bundles={softwareBundles}
            user={user}
            paymentsConfigured={paymentsConfigured}
            onRemoveCart={(id) => void handleRemoveCart(id)}
            onPlaceOrder={handlePlaceOrder}
            onRequestRefund={handleRequestRefund}
            onCreatePromo={handleCreatePromo}
            onDeletePromo={handleDeletePromo}
            onCreateBundle={handleCreateBundle}
            onDeleteBundle={handleDeleteBundle}
            onNavigate={navigate}
          />
        )}

        {route === 'wallet' && (
          <WalletView
            t={t}
            user={user}
            methods={paymentMethods}
            paymentsConfigured={paymentsConfigured}
            onMethodsChange={setPaymentMethods}
            onPublicPayoutChange={(p) =>
              setSellerPayouts((prev) => {
                const next = { ...prev };
                if (p) next[p.sellerId] = p;
                else if (user) delete next[user.uid];
                return next;
              })
            }
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {(route === 'dashboard' || route === 'profile' || route === 'settings' || route === 'messages' || route === 'notifications') && (
          <AccountViews
            t={t}
            language={language}
            mode={route}
            user={user}
            profile={profile}
            developers={developers}
            messages={messages}
            notifications={notifications}
            orders={orders}
            nftGifts={nftGifts}
            communityDefs={communityDefs}
            myCustomNfts={customNfts.filter((c) => user && c.creatorId === user.uid)}
            discussions={discussions}
            games={games}
            gameScores={gameScores}
            craftLogs={craftLogs}
            software={software}
            hackathons={hackathons}
            bounties={bounties}
            snippets={codeSnippets}
            changelogEntries={changelogEntries}
            subscribedSoftwareIds={subscribedSoftwareIds}
            unlockedSecretIds={unlockedSecretIds}
            activeRecipient={activeRecipient}
            onSelectRecipient={setActiveRecipient}
            onSendMessage={handleSendMessage}
            onMarkAllRead={handleMarkAllRead}
            onUpdateProfile={setProfile}
            onSaveShelf={handleSaveShelf}
            onApplyReferralCode={handleApplyReferralCode}
            onCreateCustomNft={handleCreateCustomNft}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {route === 'admin' && (
          <AdminDashboardView
            language={language}
            isAdmin={isAdmin}
            isFullAdmin={isFullAdmin}
            isRootOwner={isRootOwner}
            adminScopes={adminScopes}
            canModerateSales={canModerateSales}
            canModerateServices={canModerateServices}
            canModerateChat={canModerateChat}
            user={user}
            software={software}
            publications={publications}
            developers={developers}
            customNfts={customNfts}
            services={services}
            warnings={warnings}
            onSoftwareStatusChange={(softwareId, nextStatus) =>
              setSoftware((prev) =>
                prev.map((item) => (item.id === softwareId ? { ...item, status: nextStatus } : item))
              )
            }
            onCustomNftStatusChange={(nftId, status, adminNote) =>
              setCustomNfts((prev) =>
                prev.map((c) => (c.id === nftId ? { ...c, status, adminNote, updatedAt: new Date().toISOString() } : c))
              )
            }
            onDeleteServiceAdmin={(serviceId) =>
              setServices((prev) => prev.filter((s) => s.id !== serviceId))
            }
            onOpenModerationModal={setModTarget}
            onUnbanAndResetWarnings={handleUnbanAndResetWarnings}
            onNotify={notify}
          />
        )}

        {['terms', 'privacy', 'cookies', 'refund', 'distribution', 'acceptable-use', 'dmca', 'report', 'contact'].includes(route) && (
          <LegalViews
            page={route as Parameters<typeof LegalViews>[0]['page']}
            user={user}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer
        t={t}
        language={language}
        onNavigate={navigate}
        onReplayIntro={() => {
          setIntroShort(false);
          setShowIntro(true);
        }}
      />
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        software={software}
        publications={publications}
        discussions={discussions}
        developers={developers}
        onNavigate={navigate}
      />

      <ModerationActionModal
        target={modTarget}
        language={language}
        onClose={() => setModTarget(null)}
        onConfirm={handleConfirmModeration}
      />

      <DevTerminalModal
        open={terminalOpen}
        language={language}
        displayName={profile?.displayName || user?.email?.split('@')[0] || 'Guest'}
        reputation={profile?.reputation ?? 0}
        nftCount={user ? nftGifts.filter((g) => g.recipientId === user.uid).length : 0}
        secretCount={unlockedSecretIds.length}
        softwareCount={software.length}
        onClose={() => setTerminalOpen(false)}
        onNavigate={navigate}
        onToggleSynth={() => setSynthToggleSignal((v) => v + 1)}
        onUnlockSecret={unlockSecret}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            role="status"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl bg-[#131821]/96 border border-white/[0.14] text-sm text-[#F1F5F9] shadow-[0_24px_60px_-14px_rgba(0,0,0,0.95)] flex items-center gap-2.5 max-w-[92vw]"
          >
            <CheckCircle2 className="w-4 h-4 text-[#7DD3FC] shrink-0" />
            <span className="truncate">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VoidcoreApp />
    </ErrorBoundary>
  );
}
