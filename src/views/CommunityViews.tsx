import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  BellRing,
  Bookmark,
  CheckCircle2,
  CornerDownRight,
  Flag,
  Flame,
  Gamepad2,
  Gem,
  Gift,
  Image as ImageIcon,
  Laugh,
  Lightbulb,
  Lock,
  Mail,
  MessageSquare,
  Pin,
  Plus,
  Quote,
  Tag,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import {
  collection,
  addDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  setDoc,
  updateDoc,
  doc,
  increment,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DISCUSSION_SECTIONS, SEED_DISCUSSION_REPLIES } from '../data/seedData';
import { FORUM_COPY } from '../data/forumI18n';
import { PLATFORM_COPY } from '../data/platformI18n';
import { buildReplyTree, isSafeImageUrl, type ReplyTreeNode } from '../utils/platformLogic';
import type { NftGiftDefinition, NftGiftIconKey, NftGiftRarity, NftTheme } from '../data/nftGifts';
import {
  collectPopularTags,
  extractMentions,
  filterAndSortDiscussions,
  FORUM_REACTION_KINDS,
  getMemberRank,
  getTodayDateKey,
  MAX_POLL_OPTIONS,
  normalizeForumTags,
  sanitizePollInput,
  type DailyQuestProgress,
} from '../utils/forumLogic';
import {
  NftPromoBanner,
  NftGiftVault,
  NftGiftBadges,
  NftGiftPickerModal,
} from '../components/NftGiftsPanel';
import { CustomNftModal } from '../components/CustomNftModal';
import { JokesSection } from '../components/JokesSection';
import { GlobalChatSection } from '../components/GlobalChatSection';
import { ForumRichBody } from '../components/ForumRichBody';
import { ForumComposerToolbar } from '../components/ForumComposerToolbar';
import { ForumPollCard } from '../components/ForumPollCard';
import { ForumSidebarWidgets } from '../components/ForumSidebarWidgets';
import { ForumTrendingDigest } from '../components/ForumTrendingDigest';
import type { Translations } from '../i18n';
import type {
  Discussion,
  DiscussionReply,
  DiscussionSection,
  ForumReactionKind,
  ForumSortOption,
  ForumStatusFilter,
  GameListing,
  GlobalChatMessage,
  JokeCategory,
  JokeRecord,
  Language,
  NftCraftLog,
  NftGiftRecord,
  NftMarketListing,
  NftMarketSaleType,
  PageRoute,
  PublicProfile,
} from '../types';

interface CommunityViewsProps {
  t: Translations;
  language: Language;
  discussions: Discussion[];
  developers: PublicProfile[];
  nftGifts: NftGiftRecord[];
  communityDefs?: readonly NftGiftDefinition[];
  jokes: JokeRecord[];
  games?: GameListing[];
  followingIds?: Set<string>;
  selectedId?: string;
  user: { uid: string; email: string | null } | null;
  displayName: string;
  isAdmin?: boolean;
  canModerateChat?: boolean;
  isBanned?: boolean;
  banReason?: string;
  onModerateChatMessage?: (msg: GlobalChatMessage) => void;
  onNavigate: (route: PageRoute, param?: string) => void;
  onAddDiscussion: (d: Discussion) => void;
  onUpdateDiscussion?: (id: string, patch: Partial<Discussion>) => void;
  onDeleteDiscussion?: (id: string) => void;
  onStartMessage?: (target: PublicProfile) => void;
  onClaimNftGift: (gift: NftGiftDefinition) => Promise<void>;
  onPurchasePaidNft?: (gift: NftGiftDefinition) => void;
  onSendNftGift: (args: {
    gift: NftGiftDefinition;
    recipientId: string;
    recipientName: string;
    discussionId: string;
    replyId: string;
    message: string;
  }) => Promise<void>;
  onCreateCustomNft: (data: {
    name: string;
    description: string;
    theme: NftTheme;
    rarity: NftGiftRarity;
    iconKey: NftGiftIconKey;
    accentHex: string;
    maxSupply: number;
    price: number;
  }) => Promise<void>;
  onAddJoke: (category: JokeCategory, text: string) => Promise<void>;
  onLikeJoke: (joke: JokeRecord) => Promise<void>;
  marketListings?: NftMarketListing[];
  onCreateMarketListing?: (args: {
    giftRecord: NftGiftRecord;
    saleType: NftMarketSaleType;
    price: number;
    durationHours: number;
  }) => Promise<void>;
  onBidMarketListing?: (listing: NftMarketListing, amount: number) => Promise<void>;
  onBuyMarketListing?: (listing: NftMarketListing) => Promise<void>;
  onCancelMarketListing?: (listingId: string) => Promise<void>;
  profile?: PublicProfile | null;
  craftLogs?: NftCraftLog[];
  onClaimCapsuleGift?: (gift: NftGiftDefinition) => Promise<void>;
  onCraftNfts?: (sourceRecords: NftGiftRecord[], resultGift: NftGiftDefinition) => Promise<void>;
  onSaveShowroom?: (args: { shelfNftIds: string[]; lighting: string; podium: string; mood: string }) => Promise<void>;
  onNotify: (msg: string) => void;
}

const REACTION_ICONS: Record<ForumReactionKind, typeof ThumbsUp> = {
  like: ThumbsUp,
  fire: Flame,
  idea: Lightbulb,
  gem: Gem,
};

const EMPTY_PROGRESS: DailyQuestProgress = {
  topicsCreated: 0,
  repliesPosted: 0,
  reactionsGiven: 0,
  pollsOrBookmarks: 0,
};

function storageKey(prefix: string, uid?: string | null): string {
  return `${prefix}_${uid || 'guest'}`;
}

export function CommunityViews({
  t,
  language,
  discussions,
  developers,
  nftGifts,
  communityDefs = [],
  jokes,
  games = [],
  followingIds,
  selectedId,
  user,
  displayName,
  isAdmin = false,
  canModerateChat = false,
  isBanned = false,
  banReason = '',
  onModerateChatMessage,
  onNavigate,
  onAddDiscussion,
  onUpdateDiscussion,
  onDeleteDiscussion,
  onStartMessage,
  onClaimNftGift,
  onPurchasePaidNft,
  onSendNftGift,
  onCreateCustomNft,
  onAddJoke,
  onLikeJoke,
  marketListings = [],
  onCreateMarketListing,
  onBidMarketListing,
  onBuyMarketListing,
  onCancelMarketListing,
  profile = null,
  craftLogs = [],
  onClaimCapsuleGift,
  onCraftNfts,
  onSaveShowroom,
  onNotify,
}: CommunityViewsProps) {
  const c = FORUM_COPY[language];
  const pc = PLATFORM_COPY[language];
  const canModerateForum = Boolean(isAdmin || canModerateChat);
  const todayKey = getTodayDateKey();

  const [forumTab, setForumTab] = useState<'discussions' | 'digest' | 'chat' | 'gifts' | 'jokes'>('discussions');
  const [createNftOpen, setCreateNftOpen] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [giftModalInitialId, setGiftModalInitialId] = useState<string | undefined>(undefined);
  const [giftTarget, setGiftTarget] = useState<{
    uid: string;
    name: string;
    discussionId?: string;
    replyId?: string;
  } | null>(null);

  // Filters & sorting
  const [sectionFilter, setSectionFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<ForumSortOption>('newest');
  const [statusFilter, setStatusFilter] = useState<ForumStatusFilter>('all');
  const [tagFilter, setTagFilter] = useState('');
  const [followingOnly, setFollowingOnly] = useState(false);
  const [subscribedSections, setSubscribedSections] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(storageKey('voidcore_forum_subs_v1', user?.uid));
      return new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      return new Set();
    }
  });

  // Composer state
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSection, setNewSection] = useState<DiscussionSection>('General Discussion');
  const [newTagsRaw, setNewTagsRaw] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newBody, setNewBody] = useState('');
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [creating, setCreating] = useState(false);

  // Detail state
  const activeTopic = selectedId ? discussions.find((d) => d.id === selectedId) : null;
  const [replies, setReplies] = useState<DiscussionReply[]>([]);
  const [replyText, setReplyText] = useState('');
  const [replyImageUrl, setReplyImageUrl] = useState('');
  const [replyToParent, setReplyToParent] = useState<{ id: string; author: string } | null>(null);
  const [quote, setQuote] = useState<{ author: string; text: string } | null>(null);
  const [replying, setReplying] = useState(false);

  // Bookmarks, reactions, polls (Firestore-synced + local fallback for seed/guest)
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(storageKey('voidcore_forum_bm_v1', user?.uid));
      return new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      return new Set();
    }
  });
  const [myReactions, setMyReactions] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(storageKey('voidcore_forum_rx_v1', user?.uid));
      return new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      return new Set();
    }
  });
  const [reactionCounts, setReactionCounts] = useState<Record<string, Partial<Record<ForumReactionKind, number>>>>({});
  const [pollVotes, setPollVotes] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(storageKey('voidcore_forum_polls_v1', user?.uid));
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });
  const [localPollDeltas, setLocalPollDeltas] = useState<Record<string, string>>({});

  // Daily quests & bonus XP
  const questStorageKey = `voidcore_forum_quests_v1_${user?.uid || 'guest'}_${todayKey}`;
  const bonusXpStorageKey = `voidcore_forum_bonusxp_v1_${user?.uid || 'guest'}`;
  const [todayProgress, setTodayProgress] = useState<DailyQuestProgress>(EMPTY_PROGRESS);
  const [claimedQuestIds, setClaimedQuestIds] = useState<Set<string>>(new Set());
  const [bonusXp, setBonusXp] = useState<number>(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(questStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { progress?: DailyQuestProgress; claimed?: string[] };
        setTodayProgress({ ...EMPTY_PROGRESS, ...(parsed.progress || {}) });
        setClaimedQuestIds(new Set(Array.isArray(parsed.claimed) ? parsed.claimed : []));
      } else {
        setTodayProgress(EMPTY_PROGRESS);
        setClaimedQuestIds(new Set());
      }
      const savedXp = Number(localStorage.getItem(bonusXpStorageKey) || 0);
      setBonusXp(Number.isFinite(savedXp) && savedXp > 0 ? savedXp : 0);
    } catch {
      // Ignore storage errors
    }
  }, [questStorageKey, bonusXpStorageKey]);

  const recordQuestStep = useCallback(
    (field: keyof DailyQuestProgress) => {
      setTodayProgress((prev) => {
        const next = { ...prev, [field]: prev[field] + 1 };
        try {
          localStorage.setItem(
            questStorageKey,
            JSON.stringify({ progress: next, claimed: Array.from(claimedQuestIds) })
          );
        } catch {
          // Ignore
        }
        return next;
      });
    },
    [questStorageKey, claimedQuestIds]
  );

  const handleClaimQuest = (questId: string, xpReward: number) => {
    if (claimedQuestIds.has(questId)) return;
    const nextClaimed = new Set(claimedQuestIds);
    nextClaimed.add(questId);
    setClaimedQuestIds(nextClaimed);
    const nextXp = bonusXp + xpReward;
    setBonusXp(nextXp);
    try {
      localStorage.setItem(
        questStorageKey,
        JSON.stringify({ progress: todayProgress, claimed: Array.from(nextClaimed) })
      );
      localStorage.setItem(bonusXpStorageKey, String(nextXp));
    } catch {
      // Ignore
    }
    onNotify(c.notifyQuestClaimed(xpReward));
  };

  // Sync user bookmarks & poll votes from Firestore when signed in
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const loadUserForumState = async () => {
      try {
        const [bmSnap, pvSnap] = await Promise.all([
          getDocs(query(collection(db, 'forumBookmarks'), where('userId', '==', user.uid), limit(100))),
          getDocs(query(collection(db, 'forumPollVotes'), where('userId', '==', user.uid), limit(100))),
        ]);
        if (cancelled) return;
        if (bmSnap.docs.length > 0) {
          setBookmarkedIds((prev) => {
            const next = new Set(prev);
            for (const d of bmSnap.docs) {
              const tid = String(d.data().topicId || '');
              if (tid) next.add(tid);
            }
            return next;
          });
        }
        if (pvSnap.docs.length > 0) {
          setPollVotes((prev) => {
            const next = { ...prev };
            for (const d of pvSnap.docs) {
              const data = d.data();
              if (data.topicId && data.optionId) {
                next[String(data.topicId)] = String(data.optionId);
              }
            }
            return next;
          });
        }
      } catch {
        // Fallback to localStorage seamlessly
      }
    };
    void loadUserForumState();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Load replies + public reactions when viewing a topic
  useEffect(() => {
    if (!activeTopic) return;
    let cancelled = false;
    const loadTopicDetails = async () => {
      const seedReplies: DiscussionReply[] = (SEED_DISCUSSION_REPLIES[activeTopic.id] || []).map((r) => ({ ...r }));
      try {
        const [repSnap, rxSnap] = await Promise.all([
          getDocs(
            query(collection(db, 'discussions', activeTopic.id, 'replies'), orderBy('createdAt', 'asc'), limit(60))
          ),
          getDocs(query(collection(db, 'forumReactions'), where('topicId', '==', activeTopic.id), limit(150))),
        ]);
        if (cancelled) return;
        const liveReplies: DiscussionReply[] = repSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            discussionId: activeTopic.id,
            authorId: String(data.authorId || ''),
            authorName: String(data.authorName || 'Member'),
            body: String(data.body || ''),
            parentId: String(data.parentId || ''),
            imageUrl: String(data.imageUrl || ''),
            quotedAuthor: String(data.quotedAuthor || ''),
            quotedText: String(data.quotedText || ''),
            likesCount: Number(data.likesCount || 0),
            createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
          };
        });
        const mergedMap = new Map<string, DiscussionReply>();
        for (const r of seedReplies) mergedMap.set(r.id, r);
        for (const r of liveReplies) mergedMap.set(r.id, r);
        setReplies(Array.from(mergedMap.values()));

        const counts: Record<string, Partial<Record<ForumReactionKind, number>>> = {};
        const mine = new Set<string>();
        for (const d of rxSnap.docs) {
          const data = d.data();
          const tid = String(data.targetId || '');
          const kind = String(data.kind || '') as ForumReactionKind;
          if (!tid || !FORUM_REACTION_KINDS.includes(kind)) continue;
          counts[tid] = counts[tid] || {};
          counts[tid][kind] = (counts[tid][kind] || 0) + 1;
          if (user && String(data.userId) === user.uid) {
            mine.add(`${tid}_${kind}`);
          }
        }
        setReactionCounts(counts);
        if (mine.size > 0) {
          setMyReactions((prev) => {
            const next = new Set(prev);
            for (const key of mine) next.add(key);
            return next;
          });
        }
      } catch {
        if (!cancelled) setReplies(seedReplies);
      }
    };
    void loadTopicDetails();
    return () => {
      cancelled = true;
    };
  }, [activeTopic, user]);

  const sendReplyNotification = async (recipientUid: string, title: string, message: string) => {
    if (!user || !recipientUid || recipientUid === user.uid || recipientUid.startsWith('dev_')) return;
    try {
      await addDoc(collection(db, 'notifications'), {
        userId: recipientUid,
        type: 'reply',
        title: title.slice(0, 120),
        message: message.slice(0, 400),
        linkPage: 'community',
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking notification
    }
  };

  const resolveAuthorProfile = (uid: string, fallbackName: string): PublicProfile => {
    const found = developers.find((d) => d.uid === uid);
    if (found) return found;
    return {
      uid,
      username: fallbackName.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || 'member',
      displayName: fallbackName,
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
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  };

  const getAuthorRank = (authorId: string) => {
    const dev = developers.find((d) => d.uid === authorId);
    const topicsCount = discussions.filter((d) => d.authorId === authorId).length;
    const giftsCount = nftGifts.filter((g) => g.recipientId === authorId).length;
    const solvedCount = discussions.filter((d) => {
      if (!d.solvedReplyId) return false;
      const seedMatch = (SEED_DISCUSSION_REPLIES[d.id] || []).find((r) => r.id === d.solvedReplyId);
      return seedMatch?.authorId === authorId;
    }).length;
    return getMemberRank({
      baseReputation: dev?.reputation || 0,
      topicsCount,
      giftsCount,
      solvedCount,
      bonusXp: user && authorId === user.uid ? bonusXp : 0,
    });
  };

  const handleToggleBookmark = async (topicId: string) => {
    const next = new Set(bookmarkedIds);
    const removing = next.has(topicId);
    if (removing) next.delete(topicId);
    else next.add(topicId);
    setBookmarkedIds(next);
    try {
      localStorage.setItem(storageKey('voidcore_forum_bm_v1', user?.uid), JSON.stringify(Array.from(next)));
    } catch {
      // Ignore
    }
    if (!removing) recordQuestStep('pollsOrBookmarks');
    onNotify(removing ? c.notifyUnbookmarked : c.notifyBookmarked);

    if (user) {
      const docId = `${user.uid}_${topicId}`;
      try {
        if (removing) {
          await deleteDoc(doc(db, 'forumBookmarks', docId));
        } else {
          await setDoc(doc(db, 'forumBookmarks', docId), {
            userId: user.uid,
            topicId,
            createdAt: serverTimestamp(),
          });
        }
      } catch {
        // Already saved locally
      }
    }
  };

  const handleToggleReaction = async (topicId: string, targetId: string, kind: ForumReactionKind, isTopicTarget: boolean) => {
    const key = `${targetId}_${kind}`;
    const already = myReactions.has(key);
    const nextMine = new Set(myReactions);
    if (already) nextMine.delete(key);
    else nextMine.add(key);
    setMyReactions(nextMine);
    try {
      localStorage.setItem(storageKey('voidcore_forum_rx_v1', user?.uid), JSON.stringify(Array.from(nextMine)));
    } catch {
      // Ignore
    }
    setReactionCounts((prev) => ({
      ...prev,
      [targetId]: {
        ...(prev[targetId] || {}),
        [kind]: Math.max(0, (prev[targetId]?.[kind] || 0) + (already ? -1 : 1)),
      },
    }));
    if (!already) recordQuestStep('reactionsGiven');
    if (isTopicTarget && kind === 'like') {
      const target = discussions.find((d) => d.id === topicId);
      if (target) {
        onUpdateDiscussion?.(topicId, {
          likesCount: Math.max(0, (target.likesCount || 0) + (already ? -1 : 1)),
        });
      }
    }

    if (!user) return;
    const rxDocId = `${user.uid}_${targetId}_${kind}`;
    try {
      if (already) {
        await deleteDoc(doc(db, 'forumReactions', rxDocId));
      } else {
        await setDoc(doc(db, 'forumReactions', rxDocId), {
          userId: user.uid,
          topicId,
          targetId,
          kind,
          createdAt: serverTimestamp(),
        });
      }
      if (isTopicTarget && kind === 'like') {
        await updateDoc(doc(db, 'discussions', topicId), {
          likesCount: increment(already ? -1 : 1),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Seed topic fallback handled in local state
    }
  };

  const handleVotePoll = async (topic: Discussion, optionId: string) => {
    if (!topic.poll || pollVotes[topic.id]) return;
    const nextVotes = { ...pollVotes, [topic.id]: optionId };
    setPollVotes(nextVotes);
    setLocalPollDeltas((prev) => ({ ...prev, [topic.id]: optionId }));
    try {
      localStorage.setItem(storageKey('voidcore_forum_polls_v1', user?.uid), JSON.stringify(nextVotes));
    } catch {
      // Ignore
    }
    recordQuestStep('pollsOrBookmarks');
    onNotify(c.notifyPollVoted);

    if (!user) return;
    try {
      await setDoc(doc(db, 'forumPollVotes', `${user.uid}_${topic.id}`), {
        userId: user.uid,
        topicId: topic.id,
        optionId,
        createdAt: serverTimestamp(),
      });
      const updatedPoll = {
        ...topic.poll,
        options: topic.poll.options.map((o) => (o.id === optionId ? { ...o, votes: o.votes + 1 } : o)),
        totalVotes: topic.poll.totalVotes + 1,
      };
      await updateDoc(doc(db, 'discussions', topic.id), {
        poll: updatedPoll,
        updatedAt: serverTimestamp(),
      });
      onUpdateDiscussion?.(topic.id, { poll: updatedPoll });
      setLocalPollDeltas((prev) => {
        const copy = { ...prev };
        delete copy[topic.id];
        return copy;
      });
    } catch {
      // Seed topic or offline fallback stays updated locally
    }
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('login');
      return;
    }
    if (newTitle.trim().length < 4 || newBody.trim().length < 10) {
      onNotify(c.notifyInvalidTopic);
      return;
    }
    const cleanImage = newImageUrl.trim();
    if (cleanImage && !isSafeImageUrl(cleanImage)) {
      onNotify(pc.invalidImageUrl);
      return;
    }
    const tags = normalizeForumTags(newTagsRaw);
    let pollPayload: Discussion['poll'] = undefined;
    if (pollEnabled) {
      const checked = sanitizePollInput(pollQuestion, pollOptions);
      if (!checked.valid) {
        onNotify(
          checked.error === 'question'
            ? c.pollErrorQuestion
            : checked.error === 'duplicate'
            ? c.pollErrorDuplicate
            : c.pollErrorOptions
        );
        return;
      }
      pollPayload = checked.poll;
    }

    setCreating(true);
    try {
      const docData: Record<string, unknown> = {
        title: newTitle.trim().slice(0, 160),
        section: newSection,
        body: newBody.trim().slice(0, 8000),
        pinned: false,
        locked: false,
        tags,
        solvedReplyId: '',
        authorId: user.uid,
        authorName: (displayName || user.email?.split('@')[0] || 'Member').slice(0, 64),
        repliesCount: 0,
        likesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (pollPayload) docData.poll = pollPayload;
      if (cleanImage) docData.imageUrl = cleanImage;

      const ref = await addDoc(collection(db, 'discussions'), docData);
      onAddDiscussion({
        id: ref.id,
        title: newTitle.trim(),
        section: newSection,
        body: newBody.trim(),
        imageUrl: cleanImage || undefined,
        pinned: false,
        locked: false,
        tags,
        solvedReplyId: '',
        poll: pollPayload,
        authorId: user.uid,
        authorName: displayName || 'Member',
        repliesCount: 0,
        likesCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      recordQuestStep('topicsCreated');
      setNewTitle('');
      setNewTagsRaw('');
      setNewImageUrl('');
      setNewBody('');
      setPollEnabled(false);
      setPollQuestion('');
      setPollOptions(['', '']);
      setShowNewForm(false);
      onNotify(c.notifyPublished);
      onNavigate('discussion-detail', ref.id);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'discussions');
    } finally {
      setCreating(false);
    }
  };

  const handlePostReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTopic) return;
    if (!user) {
      onNavigate('login');
      return;
    }
    if (activeTopic.locked && !canModerateForum) {
      onNotify(c.lockedNotice);
      return;
    }
    if (replyText.trim().length < 2) return;
    const cleanReplyImage = replyImageUrl.trim();
    if (cleanReplyImage && !isSafeImageUrl(cleanReplyImage)) {
      onNotify(pc.invalidImageUrl);
      return;
    }
    setReplying(true);
    try {
      const ref = await addDoc(collection(db, 'discussions', activeTopic.id, 'replies'), {
        discussionId: activeTopic.id,
        authorId: user.uid,
        authorName: (displayName || 'Member').slice(0, 64),
        body: replyText.trim().slice(0, 4000),
        parentId: replyToParent?.id || '',
        imageUrl: cleanReplyImage,
        quotedAuthor: quote ? quote.author.slice(0, 64) : '',
        quotedText: quote ? quote.text.slice(0, 400) : '',
        likesCount: 0,
        createdAt: serverTimestamp(),
      });
      try {
        await updateDoc(doc(db, 'discussions', activeTopic.id), {
          repliesCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Seed topic might not exist in Firestore yet
      }
      onUpdateDiscussion?.(activeTopic.id, { repliesCount: (activeTopic.repliesCount || 0) + 1 });
      setReplies((prev) => [
        ...prev,
        {
          id: ref.id,
          discussionId: activeTopic.id,
          authorId: user.uid,
          authorName: displayName || 'Member',
          body: replyText.trim(),
          parentId: replyToParent?.id || undefined,
          imageUrl: cleanReplyImage || undefined,
          quotedAuthor: quote?.author || '',
          quotedText: quote?.text || '',
          likesCount: 0,
          createdAt: new Date().toISOString(),
        },
      ]);
      // Notify topic author & @mentioned developers
      void sendReplyNotification(
        activeTopic.authorId,
        `${displayName || 'Member'} — ${activeTopic.title}`,
        replyText.trim().slice(0, 180)
      );
      const handles = extractMentions(replyText);
      for (const h of handles) {
        const dev = developers.find((d) => d.username.toLowerCase() === h);
        if (dev && dev.uid !== activeTopic.authorId) {
          void sendReplyNotification(dev.uid, `@${dev.username} — ${activeTopic.title}`, replyText.trim().slice(0, 180));
        }
      }
      recordQuestStep('repliesPosted');
      setReplyText('');
      setReplyImageUrl('');
      setReplyToParent(null);
      setQuote(null);
      onNotify(c.notifyReplyPosted);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `discussions/${activeTopic.id}/replies`);
    } finally {
      setReplying(false);
    }
  };

  const handleTogglePin = async (topic: Discussion) => {
    const nextPinned = !topic.pinned;
    onUpdateDiscussion?.(topic.id, { pinned: nextPinned });
    onNotify(nextPinned ? c.notifyPinned : c.notifyUnpinned);
    try {
      await updateDoc(doc(db, 'discussions', topic.id), { pinned: nextPinned, updatedAt: serverTimestamp() });
    } catch {
      // Seed fallback
    }
  };

  const handleToggleLock = async (topic: Discussion) => {
    const nextLocked = !topic.locked;
    onUpdateDiscussion?.(topic.id, { locked: nextLocked });
    onNotify(nextLocked ? c.notifyLocked : c.notifyUnlocked);
    try {
      await updateDoc(doc(db, 'discussions', topic.id), { locked: nextLocked, updatedAt: serverTimestamp() });
    } catch {
      // Seed fallback
    }
  };

  const handleMoveSection = async (topic: Discussion, nextSection: DiscussionSection) => {
    if (nextSection === topic.section) return;
    onUpdateDiscussion?.(topic.id, { section: nextSection });
    onNotify(c.notifyMovedSection);
    try {
      await updateDoc(doc(db, 'discussions', topic.id), { section: nextSection, updatedAt: serverTimestamp() });
    } catch {
      // Seed fallback
    }
  };

  const handleToggleSolvedReply = async (topic: Discussion, reply: DiscussionReply) => {
    const nextId = topic.solvedReplyId === reply.id ? '' : reply.id;
    onUpdateDiscussion?.(topic.id, { solvedReplyId: nextId });
    onNotify(nextId ? c.notifySolved : c.notifyUnsolved);
    try {
      await updateDoc(doc(db, 'discussions', topic.id), { solvedReplyId: nextId, updatedAt: serverTimestamp() });
    } catch {
      // Seed fallback
    }
    if (nextId) {
      void sendReplyNotification(reply.authorId, `${c.bestAnswerBadge}: ${topic.title}`, reply.body.slice(0, 140));
    }
  };

  const handleDeleteTopic = async (topic: Discussion) => {
    onDeleteDiscussion?.(topic.id);
    onNotify(c.notifyTopicDeleted);
    onNavigate('community');
    try {
      await deleteDoc(doc(db, 'discussions', topic.id));
    } catch {
      // Seed fallback
    }
  };

  const handleDeleteReply = async (topic: Discussion, replyId: string) => {
    setReplies((prev) => prev.filter((r) => r.id !== replyId));
    onNotify(c.notifyReplyDeleted);
    try {
      await deleteDoc(doc(db, 'discussions', topic.id, 'replies', replyId));
    } catch {
      // Seed fallback
    }
  };

  const openSendGiftModal = (
    target: { uid: string; name: string; discussionId?: string; replyId?: string } | null,
    initialGiftId?: string
  ) => {
    if (!user) {
      onNavigate('login');
      return;
    }
    setGiftTarget(target);
    setGiftModalInitialId(initialGiftId);
    setGiftModalOpen(true);
  };

  const myRank = useMemo(() => {
    const myTopics = user ? discussions.filter((d) => d.authorId === user.uid).length : 0;
    const myGifts = user ? nftGifts.filter((g) => g.recipientId === user.uid).length : 0;
    const dev = user ? developers.find((d) => d.uid === user.uid) : null;
    return getMemberRank({
      baseReputation: dev?.reputation || 0,
      topicsCount: myTopics,
      repliesCount: todayProgress.repliesPosted,
      giftsCount: myGifts,
      bonusXp,
    });
  }, [user, discussions, nftGifts, developers, todayProgress.repliesPosted, bonusXp]);

  const popularTags = useMemo(() => collectPopularTags(discussions, 8), [discussions]);

  // Topic Detail View
  if (activeTopic) {
    const topicGifts = nftGifts.filter((g) => g.discussionId === activeTopic.id && !g.replyId);
    const isTopicSaved = bookmarkedIds.has(activeTopic.id);
    const isTopicAuthor = Boolean(user && activeTopic.authorId === user.uid);
    const canMarkSolved = isTopicAuthor || canModerateForum;
    const authorRank = getAuthorRank(activeTopic.authorId);

    return (
      <div className="max-w-4xl mx-auto px-5 md:px-8 py-12 space-y-8">
        <button
          type="button"
          onClick={() => onNavigate('community')}
          className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {c.backToCommunity}
        </button>

        <article className="vc-surface rounded-xl p-6 md:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
            <div className="flex flex-wrap items-center gap-2">
              {activeTopic.pinned && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#7DD3FC]/15 border border-[#7DD3FC]/40 text-[#ff8f99]">
                  <Pin className="w-3 h-3" />
                  {c.pinnedBadge}
                </span>
              )}
              {activeTopic.locked && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-200">
                  <Lock className="w-3 h-3" />
                  {c.lockedBadge}
                </span>
              )}
              {activeTopic.solvedReplyId && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
                  <CheckCircle2 className="w-3 h-3" />
                  {c.solvedBadge}
                </span>
              )}
              <span>{c.sections[activeTopic.section] || activeTopic.section}</span>
              <span>·</span>
              <button
                type="button"
                onClick={() => onNavigate('developer-profile', activeTopic.authorId)}
                className="font-medium text-[#F1F5F9] hover:underline cursor-pointer"
              >
                {activeTopic.authorName}
              </button>
              <span
                className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08]"
                style={{ color: authorRank.accentHex }}
              >
                {c.ranks[authorRank.key]}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleToggleBookmark(activeTopic.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                  isTopicSaved
                    ? 'bg-[#7DD3FC]/15 border-[#7DD3FC]/45 text-[#ff9aa2]'
                    : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" fill={isTopicSaved ? 'currentColor' : 'none'} />
                <span>{isTopicSaved ? c.bookmarkSaved : c.bookmarkAdd}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="inline-flex items-center gap-1 px-2 py-1 hover:text-[#F1F5F9] cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                {c.report}
              </button>
            </div>
          </div>

          <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#F1F5F9] leading-snug">
            {activeTopic.title}
          </h1>

          {(activeTopic.tags || []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {(activeTopic.tags || []).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setTagFilter(tag);
                    onNavigate('community');
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[11px] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-white/[0.2] cursor-pointer"
                >
                  <Tag className="w-2.5 h-2.5" />#{tag}
                </button>
              ))}
            </div>
          )}

          <ForumRichBody
            text={activeTopic.body}
            developers={developers}
            copyLabel={c.copyCode}
            copiedLabel={c.copiedCode}
            onMentionClick={(uid) => onNavigate('developer-profile', uid)}
          />

          {activeTopic.imageUrl && isSafeImageUrl(activeTopic.imageUrl) && (
            <div className="rounded-xl overflow-hidden border border-white/[0.1] bg-[#0E1116]">
              <img
                src={activeTopic.imageUrl}
                alt={activeTopic.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full max-h-[460px] object-contain bg-[#0E1116]"
              />
            </div>
          )}

          {activeTopic.poll && (
            <ForumPollCard
              poll={activeTopic.poll}
              copy={c}
              votedOptionId={pollVotes[activeTopic.id] || null}
              localDeltaOptionId={localPollDeltas[activeTopic.id] || null}
              onVote={(optId) => void handleVotePoll(activeTopic, optId)}
            />
          )}

          {topicGifts.length > 0 && (
            <div className="pt-1">
              <NftGiftBadges gifts={topicGifts} language={language} t={t} />
            </div>
          )}

          {/* Reactions Bar */}
          <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-white/[0.06]">
            {FORUM_REACTION_KINDS.map((kind) => {
              const Icon = REACTION_ICONS[kind];
              const active = myReactions.has(`${activeTopic.id}_${kind}`);
              const count =
                kind === 'like'
                  ? Math.max(activeTopic.likesCount || 0, reactionCounts[activeTopic.id]?.like || 0)
                  : reactionCounts[activeTopic.id]?.[kind] || 0;
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => void handleToggleReaction(activeTopic.id, activeTopic.id, kind, true)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/50 text-[#ff9aa2]'
                      : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-white/[0.18]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{c.reactions[kind]}</span>
                  {count > 0 && <span className="font-mono text-[11px] tabular-nums">{count}</span>}
                </button>
              );
            })}
          </div>

          {/* Actions & Moderation Bar */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setQuote({ author: activeTopic.authorName, text: activeTopic.body.slice(0, 220) })}
                className="inline-flex items-center gap-1.5 hover:text-[#F1F5F9] cursor-pointer"
              >
                <Quote className="w-3.5 h-3.5" />
                {c.quoteTopic}
              </button>
              {activeTopic.authorId !== user?.uid && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      openSendGiftModal({
                        uid: activeTopic.authorId,
                        name: activeTopic.authorName,
                        discussionId: activeTopic.id,
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-[#7DD3FC] hover:text-white cursor-pointer"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    {t.nft.sendGift}
                  </button>
                  {onStartMessage && (
                    <button
                      type="button"
                      onClick={() => onStartMessage(resolveAuthorProfile(activeTopic.authorId, activeTopic.authorName))}
                      className="inline-flex items-center gap-1.5 hover:text-[#F1F5F9] cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {c.messageAuthor}
                    </button>
                  )}
                </>
              )}
              <span className="tabular-nums">
                {Math.max(replies.length, activeTopic.repliesCount)} {c.repliesLabel}
              </span>
            </div>

            {(canModerateForum || isTopicAuthor) && (
              <div className="flex flex-wrap items-center gap-2">
                {canModerateForum && (
                  <>
                    <select
                      aria-label={c.moveSectionLabel}
                      value={activeTopic.section}
                      onChange={(e) => void handleMoveSection(activeTopic, e.target.value as DiscussionSection)}
                      className="px-2 py-1 text-[11px] bg-[#0E1116] border border-white/[0.1] rounded text-[#E6E9F0]"
                    >
                      {DISCUSSION_SECTIONS.map((s) => (
                        <option key={s} value={s}>
                          {c.sections[s]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleTogglePin(activeTopic)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-white/[0.1] hover:text-[#F1F5F9] cursor-pointer"
                    >
                      <Pin className="w-3 h-3" />
                      {activeTopic.pinned ? c.unpinTopic : c.pinTopic}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleLock(activeTopic)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-white/[0.1] hover:text-[#F1F5F9] cursor-pointer"
                    >
                      {activeTopic.locked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      {activeTopic.locked ? c.unlockTopic : c.lockTopic}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => void handleDeleteTopic(activeTopic)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#7DD3FC]/40 text-[#ff8f99] hover:bg-[#7DD3FC]/15 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  {c.deleteTopic}
                </button>
              </div>
            )}
          </div>
        </article>

        {/* Nested Replies Tree */}
        <div className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{c.repliesHeading}</h2>
          {replies.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">{c.noRepliesYet}</p>
          ) : (
            (() => {
              const tree = buildReplyTree(replies, 3);
              const renderNode = (node: ReplyTreeNode) => {
                const r = node.reply;
                const replyGifts = nftGifts.filter((g) => g.discussionId === activeTopic.id && g.replyId === r.id);
                const isBest = activeTopic.solvedReplyId === r.id;
                const repRank = getAuthorRank(r.authorId);
                const canDeleteReply = canModerateForum || Boolean(user && r.authorId === user.uid);
                const indentClass =
                  node.depth === 1 ? 'ml-5 md:ml-8 border-l-2 border-l-[#7DD3FC]/40' :
                  node.depth === 2 ? 'ml-8 md:ml-14 border-l-2 border-l-sky-400/35' :
                  node.depth >= 3 ? 'ml-10 md:ml-16 border-l-2 border-l-emerald-400/35' : '';
                return (
                  <div key={r.id} className="space-y-3">
                    <div
                      className={`vc-surface rounded-xl p-5 space-y-3 ${indentClass} ${
                        isBest ? 'border-emerald-400/50 bg-emerald-500/[0.04]' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onNavigate('developer-profile', r.authorId)}
                            className="font-medium text-[#F1F5F9] hover:underline cursor-pointer"
                          >
                            {r.authorName}
                          </button>
                          <span
                            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08]"
                            style={{ color: repRank.accentHex }}
                          >
                            {c.ranks[repRank.key]}
                          </span>
                          {isBest && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-medium">
                              <CheckCircle2 className="w-3 h-3" />
                              {c.bestAnswerBadge}
                            </span>
                          )}
                        </div>
                        <span>{r.createdAt.slice(0, 10)}</span>
                      </div>

                      {r.quotedText && (
                        <blockquote className="p-3 rounded-lg bg-[#0E1116] border border-white/[0.06] text-xs text-[#94A3B8]">
                          <span className="block text-[#F1F5F9]/70 mb-1">
                            {c.quoting} {r.quotedAuthor}:
                          </span>
                          {r.quotedText}
                        </blockquote>
                      )}

                      <ForumRichBody
                        text={r.body}
                        developers={developers}
                        copyLabel={c.copyCode}
                        copiedLabel={c.copiedCode}
                        onMentionClick={(uid) => onNavigate('developer-profile', uid)}
                      />

                      {r.imageUrl && isSafeImageUrl(r.imageUrl) && (
                        <div className="rounded-lg overflow-hidden border border-white/[0.08] bg-[#0E1116]">
                          <img
                            src={r.imageUrl}
                            alt={r.authorName}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full max-h-[340px] object-contain"
                          />
                        </div>
                      )}

                      {replyGifts.length > 0 && (
                        <NftGiftBadges gifts={replyGifts} language={language} t={t} compact />
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {(['like', 'idea'] as ForumReactionKind[]).map((kind) => {
                            const Icon = REACTION_ICONS[kind];
                            const active = myReactions.has(`${r.id}_${kind}`);
                            const count =
                              kind === 'like'
                                ? (r.likesCount || 0) + (reactionCounts[r.id]?.like || 0)
                                : reactionCounts[r.id]?.[kind] || 0;
                            return (
                              <button
                                key={kind}
                                type="button"
                                onClick={() => void handleToggleReaction(activeTopic.id, r.id, kind, false)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                                  active
                                    ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/50 text-[#ff9aa2]'
                                    : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                                }`}
                              >
                                <Icon className="w-3 h-3" />
                                <span>{count}</span>
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => setReplyToParent({ id: r.id, author: r.authorName })}
                            className="text-xs text-[#E6E9F0] hover:text-[#7DD3FC] inline-flex items-center gap-1 ml-2 cursor-pointer"
                          >
                            <CornerDownRight className="w-3 h-3" />
                            {pc.replyToComment}
                          </button>
                          <button
                            type="button"
                            onClick={() => setQuote({ author: r.authorName, text: r.body.slice(0, 220) })}
                            className="text-xs text-[#94A3B8] hover:text-[#F1F5F9] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Quote className="w-3 h-3" />
                            {c.quote}
                          </button>
                          {r.authorId !== user?.uid && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  openSendGiftModal({
                                    uid: r.authorId,
                                    name: r.authorName,
                                    discussionId: activeTopic.id,
                                    replyId: r.id,
                                  })
                                }
                                className="text-xs text-[#7DD3FC] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Gift className="w-3 h-3" />
                                {t.nft.sendGift}
                              </button>
                              {onStartMessage && (
                                <button
                                  type="button"
                                  onClick={() => onStartMessage(resolveAuthorProfile(r.authorId, r.authorName))}
                                  className="text-xs text-[#94A3B8] hover:text-[#F1F5F9] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Mail className="w-3 h-3" />
                                  {c.messageAuthor}
                                </button>
                              )}
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {canMarkSolved && (
                            <button
                              type="button"
                              onClick={() => void handleToggleSolvedReply(activeTopic, r)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                                isBest
                                  ? 'border-emerald-400/40 text-emerald-300'
                                  : 'border-white/[0.1] text-[#94A3B8] hover:text-emerald-300'
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {isBest ? c.unmarkBestAnswer : c.markBestAnswer}
                            </button>
                          )}
                          {canDeleteReply && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteReply(activeTopic, r.id)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-[#94A3B8] hover:text-[#ff8f99] cursor-pointer"
                              aria-label={c.deleteReply}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    {node.children.map((ch) => renderNode(ch))}
                  </div>
                );
              };
              return tree.map((rootNode) => renderNode(rootNode));
            })()
          )}
        </div>

        {/* Reply Composer */}
        {activeTopic.locked && !canModerateForum ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/30 text-sm text-amber-200 flex items-center gap-2.5">
            <Lock className="w-4 h-4 shrink-0" />
            <span>{c.lockedNotice}</span>
          </div>
        ) : (
          <form onSubmit={handlePostReply} className="vc-surface rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#F1F5F9]">{c.postReplyHeading}</h3>
              <ForumComposerToolbar
                copy={c}
                developers={developers}
                onInsert={(snippet) => setReplyText((prev) => `${prev}${snippet}`)}
              />
            </div>
            {replyToParent && (
              <div className="p-2.5 rounded-lg bg-[#7DD3FC]/10 border border-[#7DD3FC]/30 text-xs text-[#ff9aa2] flex justify-between gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <CornerDownRight className="w-3.5 h-3.5" />
                  {pc.replyingTo} <strong>{replyToParent.author}</strong>
                </span>
                <button type="button" onClick={() => setReplyToParent(null)} className="text-[#F1F5F9] cursor-pointer shrink-0">
                  {c.clear}
                </button>
              </div>
            )}
            {quote && (
              <div className="p-3 rounded-lg bg-[#0E1116] border border-white/[0.08] text-xs text-[#94A3B8] flex justify-between gap-3">
                <span className="truncate">
                  {c.quoting} {quote.author}: “{quote.text}”
                </span>
                <button type="button" onClick={() => setQuote(null)} className="text-[#7DD3FC] cursor-pointer shrink-0">
                  {c.clear}
                </button>
              </div>
            )}
            <textarea
              rows={4}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={user ? c.replyPlaceholder : c.replyPlaceholderSignedOut}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#94A3B8] shrink-0" />
              <input
                type="url"
                maxLength={500}
                value={replyImageUrl}
                onChange={(e) => setReplyImageUrl(e.target.value)}
                placeholder={pc.imageAttachmentPlaceholder}
                aria-label={pc.imageAttachmentLabel}
                className="flex-1 px-3 py-2 text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>
            <button
              type="submit"
              disabled={replying}
              className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-60"
            >
              {user ? (replying ? c.postingBtn : c.postReplyBtn) : c.loginToReplyBtn}
            </button>
          </form>
        )}

        <NftGiftPickerModal
          open={giftModalOpen}
          t={t}
          language={language}
          developers={developers}
          communityDefs={communityDefs}
          initialGiftId={giftModalInitialId}
          targetRecipient={giftTarget}
          onClose={() => setGiftModalOpen(false)}
          onSendGift={onSendNftGift}
        />
      </div>
    );
  }

  // Main Forum List View
  const baseFiltered = filterAndSortDiscussions(discussions, {
    section: sectionFilter,
    searchTerm,
    tag: tagFilter,
    status: statusFilter,
    sort: sortBy,
    bookmarkedIds,
  });
  const filtered = followingOnly
    ? baseFiltered.filter(
        (d) =>
          (followingIds && followingIds.has(d.authorId)) ||
          subscribedSections.has(d.section)
      )
    : baseFiltered;

  const toggleSectionSub = (sec: string) => {
    setSubscribedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sec)) next.delete(sec);
      else next.add(sec);
      try {
        localStorage.setItem(storageKey('voidcore_forum_subs_v1', user?.uid), JSON.stringify(Array.from(next)));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const claimedCount = user
    ? new Set(
        nftGifts
          .filter((g) => g.senderId === user.uid && g.recipientId === user.uid)
          .map((g) => g.giftId)
      ).size
    : 0;

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12">
      <div className="space-y-4 mb-6">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9]">{c.title}</h1>
          <p className="text-sm text-[#94A3B8] mt-2">{c.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#101218] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setForumTab('discussions')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                forumTab === 'discussions'
                  ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {t.nft.tabDiscussions}
            </button>
            <button
              type="button"
              onClick={() => setForumTab('digest')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                forumTab === 'digest'
                  ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 text-[#7DD3FC]" />
              {pc.tabTrending}
            </button>
            <button
              type="button"
              onClick={() => setForumTab('chat')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                forumTab === 'chat' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              {c.tabLiveChat}
            </button>
            <button
              type="button"
              onClick={() => setForumTab('gifts')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                forumTab === 'gifts' ? 'bg-[#0284C7] text-white' : 'text-[#7DD3FC] hover:text-[#F1F5F9]'
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              {t.nft.tabGifts}
            </button>
            <button
              type="button"
              onClick={() => setForumTab('jokes')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                forumTab === 'jokes'
                  ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              <Laugh className="w-3.5 h-3.5" />
              {t.jokes.tabJokes}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="px-3.5 py-2 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              {t.nav.games}
            </button>
          </div>
          {forumTab === 'discussions' && (
            <button
              type="button"
              onClick={() => (user ? setShowNewForm((v) => !v) : onNavigate('login'))}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer shrink-0"
            >
              {showNewForm ? c.closeEditor : c.newDiscussion}
            </button>
          )}
        </div>
      </div>

      {forumTab === 'discussions' && (
        <NftPromoBanner t={t} claimedCount={claimedCount} onOpenVault={() => setForumTab('gifts')} />
      )}

      {forumTab === 'chat' ? (
        <GlobalChatSection
          language={language}
          user={user}
          displayName={displayName}
          isAdmin={isAdmin}
          canModerateChat={canModerateChat}
          isBanned={isBanned}
          banReason={banReason}
          onModerateMessage={onModerateChatMessage}
          onNavigate={onNavigate}
          onNotify={onNotify}
        />
      ) : forumTab === 'gifts' ? (
        <NftGiftVault
          t={t}
          language={language}
          user={user}
          nftGifts={nftGifts}
          communityDefs={communityDefs}
          marketListings={marketListings}
          onClaimFree={onClaimNftGift}
          onPurchasePaid={onPurchasePaidNft}
          onCreateMarketListing={onCreateMarketListing}
          onBidMarketListing={onBidMarketListing}
          onBuyMarketListing={onBuyMarketListing}
          onCancelMarketListing={onCancelMarketListing}
          profile={profile}
          craftLogs={craftLogs}
          onClaimCapsuleGift={onClaimCapsuleGift}
          onCraftNfts={onCraftNfts}
          onSaveShowroom={onSaveShowroom}
          onNotify={onNotify}
          onOpenGiftModal={(giftId) => openSendGiftModal(null, giftId)}
          onOpenCreateNft={() => setCreateNftOpen(true)}
          onRequireLogin={() => onNavigate('login')}
        />
      ) : forumTab === 'digest' ? (
        <ForumTrendingDigest
          language={language}
          discussions={discussions}
          jokes={jokes}
          games={games}
          onNavigate={onNavigate}
          onOpenJokes={() => setForumTab('jokes')}
        />
      ) : forumTab === 'jokes' ? (
        <JokesSection
          t={t}
          language={language}
          user={user}
          liveJokes={jokes}
          onAddJoke={onAddJoke}
          onLikeJoke={onLikeJoke}
          onRequireLogin={() => onNavigate('login')}
        />
      ) : (
        <>
          {showNewForm && (
            <form onSubmit={handleCreateTopic} className="vc-surface rounded-xl p-6 mb-8 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label htmlFor="topic-title" className="block text-xs text-[#94A3B8] mb-1.5">
                    {c.topicTitleLabel}
                  </label>
                  <input
                    id="topic-title"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={c.topicTitlePlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label htmlFor="topic-sec" className="block text-xs text-[#94A3B8] mb-1.5">
                    {c.sectionLabel}
                  </label>
                  <select
                    id="topic-sec"
                    value={newSection}
                    onChange={(e) => setNewSection(e.target.value as DiscussionSection)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                  >
                    {DISCUSSION_SECTIONS.map((s) => (
                      <option key={s} value={s}>
                        {c.sections[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="topic-tags" className="block text-xs text-[#94A3B8] mb-1.5">
                    {c.tagsLabel}
                  </label>
                  <input
                    id="topic-tags"
                    value={newTagsRaw}
                    onChange={(e) => setNewTagsRaw(e.target.value)}
                    placeholder={c.tagsPlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label htmlFor="topic-img" className="block text-xs text-[#94A3B8] mb-1.5">
                    {pc.imageAttachmentLabel}
                  </label>
                  <input
                    id="topic-img"
                    type="url"
                    maxLength={500}
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder={pc.imageAttachmentPlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <ForumComposerToolbar
                  copy={c}
                  developers={developers}
                  onInsert={(snippet) => setNewBody((prev) => `${prev}${snippet}`)}
                />
                <textarea
                  rows={5}
                  required
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder={c.bodyPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                />
              </div>

              {/* Optional Poll Builder */}
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPollEnabled((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ff9aa2] hover:text-white cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  {pollEnabled ? c.removePollToggle : c.addPollToggle}
                </button>

                {pollEnabled && (
                  <div className="rounded-xl bg-[#0E1116] border border-white/[0.1] p-4 space-y-3">
                    <div>
                      <label htmlFor="poll-q" className="block text-xs text-[#94A3B8] mb-1">
                        {c.pollQuestionLabel}
                      </label>
                      <input
                        id="poll-q"
                        value={pollQuestion}
                        onChange={(e) => setPollQuestion(e.target.value)}
                        placeholder={c.pollQuestionPlaceholder}
                        className="w-full px-3 py-2 text-sm bg-[#101218] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                      />
                    </div>
                    <div className="space-y-2">
                      {pollOptions.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            value={opt}
                            onChange={(e) =>
                              setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                            }
                            placeholder={c.pollOptionPlaceholder(idx + 1)}
                            className="flex-1 px-3 py-2 text-sm bg-[#101218] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                          />
                          {pollOptions.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setPollOptions((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-2 text-[#94A3B8] hover:text-[#ff8f99] cursor-pointer"
                              aria-label="Remove option"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    {pollOptions.length < MAX_POLL_OPTIONS && (
                      <button
                        type="button"
                        onClick={() => setPollOptions((prev) => [...prev, ''])}
                        className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {c.addPollOption}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
              >
                {creating ? c.publishing : c.publishTopic}
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <aside className="lg:col-span-3 space-y-4">
              <div className="rounded-xl bg-[#101218] border border-white/[0.08] p-2 space-y-1">
                {(['All', ...DISCUSSION_SECTIONS] as const).map((sec) => {
                  const isSub = subscribedSections.has(sec);
                  return (
                    <div key={sec} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSectionFilter(sec)}
                        className={`flex-1 text-left px-3.5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer ${
                          sectionFilter === sec
                            ? 'bg-[#151922] text-[#F1F5F9] font-medium border border-white/[0.08]'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-white/[0.04]'
                        }`}
                      >
                        {sec === 'All' ? c.allSections : c.sections[sec]}
                      </button>
                      {sec !== 'All' && (
                        <button
                          type="button"
                          onClick={() => toggleSectionSub(sec)}
                          title={isSub ? pc.subscribedSection : pc.subscribeSection}
                          aria-label={isSub ? pc.subscribedSection : pc.subscribeSection}
                          className={`p-2 rounded-lg border shrink-0 cursor-pointer transition-colors ${
                            isSub
                              ? 'bg-[#7DD3FC]/15 border-[#7DD3FC]/40 text-[#ff9aa2]'
                              : 'bg-transparent border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                          }`}
                        >
                          {isSub ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <ForumSidebarWidgets
                copy={c}
                rank={myRank}
                todayProgress={todayProgress}
                claimedQuestIds={claimedQuestIds}
                signedIn={Boolean(user)}
                onClaimQuest={handleClaimQuest}
              />
            </aside>

            <div className="lg:col-span-9 space-y-4">
              <div className="rounded-xl bg-[#101218] border border-white/[0.08] p-4 space-y-3">
                {/* Search & Sort Toolbar */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={c.searchPlaceholder}
                    aria-label={c.searchAria}
                    className="flex-1 px-4 py-2.5 text-sm bg-[#0E1116] border border-white/[0.08] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]"
                  />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as ForumSortOption)}
                    aria-label={c.sortLabel}
                    className="px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.08] rounded-lg text-[#F1F5F9]"
                  >
                    <option value="newest">{c.sortNewest}</option>
                    <option value="liked">{c.sortLiked}</option>
                    <option value="discussed">{c.sortDiscussed}</option>
                    <option value="unanswered">{c.sortUnanswered}</option>
                  </select>
                </div>

                {/* Status Filter Tabs & Popular Tags */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#0E1116] border border-white/[0.08]">
                    {(
                      [
                        ['all', c.statusAll],
                        ['solved', c.statusSolved],
                        ['poll', c.statusPoll],
                        ['saved', `${c.statusSaved} (${bookmarkedIds.size})`],
                      ] as Array<[ForumStatusFilter, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setStatusFilter(val)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                          statusFilter === val
                            ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setFollowingOnly((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                      followingOnly
                        ? 'bg-[#7DD3FC]/15 border-[#7DD3FC]/45 text-[#ff9aa2]'
                        : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{pc.followingAuthorsOnly}</span>
                  </button>

                  {tagFilter && (
                    <button
                      type="button"
                      onClick={() => setTagFilter('')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#7DD3FC]/15 border border-[#7DD3FC]/40 text-xs text-[#ff9aa2] cursor-pointer"
                    >
                      <Tag className="w-3 h-3" />#{tagFilter}
                      <X className="w-3 h-3 ml-0.5" />
                    </button>
                  )}
                </div>

                {popularTags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-[#94A3B8] mr-1">{c.popularTags}:</span>
                    {popularTags.map(({ tag, count }) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setTagFilter((prev) => (prev === tag ? '' : tag))}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border cursor-pointer transition-colors ${
                          tagFilter === tag
                            ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/50 text-[#ff9aa2]'
                            : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        <span>#{tag}</span>
                        <span className="opacity-60 tabular-nums">{count}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Topic List */}
              <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-xl bg-[#101218] overflow-hidden">
                {filtered.length === 0 ? (
                  <div className="p-12 text-center text-sm text-[#94A3B8]">
                    {followingOnly ? pc.noFollowingTopics : c.emptyFiltered}
                  </div>
                ) : (
                  filtered.map((topic) => {
                    const topicGiftCount = nftGifts.filter((g) => g.discussionId === topic.id).length;
                    const saved = bookmarkedIds.has(topic.id);
                    const authorRank = getAuthorRank(topic.authorId);
                    return (
                      <div key={topic.id} className="p-5 hover:bg-white/[0.025] transition-colors flex items-start justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => onNavigate('discussion-detail', topic.id)}
                          className="flex-1 text-left cursor-pointer min-w-0"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] mb-1.5">
                            {topic.pinned && <Pin className="w-3.5 h-3.5 text-[#7DD3FC]" />}
                            {topic.locked && <Lock className="w-3.5 h-3.5 text-amber-300" />}
                            {topic.solvedReplyId && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px]">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                {c.solvedBadge}
                              </span>
                            )}
                            {topic.poll && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#7DD3FC]/15 border border-[#7DD3FC]/30 text-[#ff9aa2] text-[10px]">
                                <BarChart3 className="w-2.5 h-2.5" />
                                {c.pollBadge}
                              </span>
                            )}
                            <span>{c.sections[topic.section] || topic.section}</span>
                            <span>·</span>
                            <span>{topic.authorName}</span>
                            <span
                              className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/[0.04] border border-white/[0.07]"
                              style={{ color: authorRank.accentHex }}
                            >
                              {c.ranks[authorRank.key]}
                            </span>
                          </div>
                          <h2 className="text-base font-semibold text-[#F1F5F9]">{topic.title}</h2>
                          <p className="text-sm text-[#94A3B8] mt-1.5 line-clamp-2">{topic.body.replace(/```[\s\S]*?```/g, '[code]')}</p>

                          {(topic.tags || []).length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              {(topic.tags || []).map((tag) => (
                                <span
                                  key={tag}
                                  className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.07] text-[10px] text-[#94A3B8]"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#94A3B8] tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5" />
                              {topic.repliesCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <ThumbsUp className="w-3.5 h-3.5" />
                              {topic.likesCount}
                            </span>
                            {topicGiftCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-[#7DD3FC]">
                                <Gift className="w-3.5 h-3.5" />
                                {topicGiftCount}
                              </span>
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleToggleBookmark(topic.id)}
                          aria-label={saved ? `${c.bookmarkSaved}: ${topic.title}` : `${c.bookmarkAdd}: ${topic.title}`}
                          className={`p-2 rounded-lg border shrink-0 cursor-pointer transition-colors ${
                            saved
                              ? 'bg-[#7DD3FC]/15 border-[#7DD3FC]/45 text-[#ff9aa2]'
                              : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                          }`}
                        >
                          <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <NftGiftPickerModal
        open={giftModalOpen}
        t={t}
        language={language}
        developers={developers}
        communityDefs={communityDefs}
        initialGiftId={giftModalInitialId}
        targetRecipient={giftTarget}
        onClose={() => setGiftModalOpen(false)}
        onSendGift={onSendNftGift}
      />

      <CustomNftModal
        open={createNftOpen}
        t={t}
        language={language}
        onClose={() => setCreateNftOpen(false)}
        onSubmit={onCreateCustomNft}
      />
    </div>
  );
}
