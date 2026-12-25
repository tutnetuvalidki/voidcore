import { useState } from 'react';
import { Send, CheckCheck, Plus, Search } from 'lucide-react';
import { updatePassword } from 'firebase/auth';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { isSafeExternalUrl } from '../utils/voidcoreLogic';
import { generateReferralCode, calculateUserXp } from '../utils/growthLogic';
import { GROWTH_COPY } from '../data/growthI18n';
import { NftToyShelf } from '../components/NftToyShelf';
import { CustomNftModal } from '../components/CustomNftModal';
import { NftGiftIcon } from '../components/NftGiftsPanel';
import { ProfileCustomizationCard } from '../components/ProfileCustomizationCard';
import { XpPassCard } from '../components/XpPassCard';
import { ReferralCard } from '../components/ReferralCard';
import { AchievementsAnalyticsCard } from '../components/AchievementsAnalyticsCard';
import { BadgeCardExporter } from '../components/BadgeCardExporter';
import type { NftGiftDefinition, NftGiftIconKey, NftGiftRarity, NftTheme } from '../data/nftGifts';
import type { Translations } from '../i18n';
import type {
  BountyTask,
  CodeSnippetRecord,
  Discussion,
  GameListing,
  GameScoreRecord,
  HackathonEvent,
  Language,
  NftCraftLog,
  PublicProfile,
  DirectMessage,
  AppNotification,
  PageRoute,
  OrderRecord,
  NftGiftRecord,
  CustomNftSubmission,
  SoftwareChangelogEntry,
  SoftwareProduct,
} from '../types';

interface AccountViewsProps {
  t: Translations;
  language: Language;
  mode: 'dashboard' | 'profile' | 'settings' | 'messages' | 'notifications';
  user: { uid: string; email: string | null; emailVerified: boolean } | null;
  profile: PublicProfile | null;
  developers: PublicProfile[];
  messages: DirectMessage[];
  notifications: AppNotification[];
  orders: OrderRecord[];
  nftGifts: NftGiftRecord[];
  communityDefs?: readonly NftGiftDefinition[];
  myCustomNfts: CustomNftSubmission[];
  discussions?: Discussion[];
  games?: GameListing[];
  gameScores?: GameScoreRecord[];
  craftLogs?: NftCraftLog[];
  software?: SoftwareProduct[];
  hackathons?: HackathonEvent[];
  bounties?: BountyTask[];
  snippets?: CodeSnippetRecord[];
  changelogEntries?: SoftwareChangelogEntry[];
  subscribedSoftwareIds?: string[];
  unlockedSecretIds?: string[];
  activeRecipient: PublicProfile | null;
  onSelectRecipient: (dev: PublicProfile | null) => void;
  onSendMessage: (recipient: PublicProfile, body: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onUpdateProfile: (next: PublicProfile) => void;
  onSaveShelf: (nextIds: string[]) => Promise<void>;
  onApplyReferralCode?: (code: string) => Promise<void>;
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
  onNavigate: (route: PageRoute, param?: string) => void;
  onNotify: (msg: string) => void;
}

export function AccountViews({
  t,
  language,
  mode,
  user,
  profile,
  developers,
  messages,
  notifications,
  orders,
  nftGifts,
  communityDefs = [],
  myCustomNfts,
  discussions = [],
  games = [],
  gameScores = [],
  craftLogs = [],
  software = [],
  hackathons = [],
  bounties = [],
  snippets = [],
  changelogEntries = [],
  subscribedSoftwareIds = [],
  unlockedSecretIds = [],
  activeRecipient,
  onSelectRecipient,
  onSendMessage,
  onMarkAllRead,
  onUpdateProfile,
  onSaveShelf,
  onApplyReferralCode,
  onCreateCustomNft,
  onNavigate,
  onNotify,
}: AccountViewsProps) {
  const gc = GROWTH_COPY[language];
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [website, setWebsite] = useState(profile?.website || '');
  const [avatarFrame, setAvatarFrame] = useState(profile?.avatarFrame || 'obsidian');
  const [bannerTheme, setBannerTheme] = useState(profile?.bannerTheme || 'void');
  const [statusText, setStatusText] = useState(profile?.statusText || '');
  const [saving, setSaving] = useState(false);

  const [newPass, setNewPass] = useState('');
  const [msgText, setMsgText] = useState('');
  const [dmQuery, setDmQuery] = useState('');
  const [dmReadAt, setDmReadAt] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('voidcore_dm_read_v1');
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });
  const [sendingMsg, setSendingMsg] = useState(false);
  const [createNftOpen, setCreateNftOpen] = useState(false);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#F1F5F9] mb-3">Account Required</h1>
        <p className="text-sm text-[#94A3B8] mb-6">Sign in to access your dashboard, messages, and settings.</p>
        <button type="button" onClick={() => onNavigate('login')} className="px-6 py-2.5 text-sm text-white bg-[#0284C7] rounded-lg cursor-pointer">Login</button>
      </div>
    );
  }

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!isSafeExternalUrl(website)) {
      onNotify('Website URL must start with https://');
      return;
    }
    setSaving(true);
    try {
      await updateDoc(doc(db, 'publicProfiles', user.uid), {
        displayName: (displayName.trim() || profile.displayName).slice(0, 64),
        bio: bio.trim().slice(0, 600),
        country: country.trim().slice(0, 64),
        website: website.trim().slice(0, 300),
        avatarFrame: avatarFrame.slice(0, 32),
        bannerTheme: bannerTheme.slice(0, 32),
        statusText: statusText.trim().slice(0, 80),
        updatedAt: serverTimestamp(),
      });
      onUpdateProfile({
        ...profile,
        displayName: displayName.trim() || profile.displayName,
        bio: bio.trim(),
        country: country.trim(),
        website: website.trim(),
        avatarFrame,
        bannerTheme,
        statusText: statusText.trim(),
        updatedAt: new Date().toISOString(),
      });
      onNotify('Profile updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${user.uid}`);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 8) {
      onNotify('New password must be at least 8 characters.');
      return;
    }
    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, newPass);
        setNewPass('');
        onNotify('Password updated.');
      }
    } catch {
      onNotify('Recent sign-in required to change password. Please sign out, sign back in, and retry.');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = activeRecipient || developers.find((d) => d.uid !== user.uid);
    if (!target || !msgText.trim()) return;
    setSendingMsg(true);
    try {
      await onSendMessage(target, msgText.trim());
      setMsgText('');
    } finally {
      setSendingMsg(false);
    }
  };

  if (mode === 'dashboard') {
    const ownedGifts = nftGifts.filter((g) => g.recipientId === user.uid);
    const shelfIds = profile?.shelfNftIds || [];
    return (
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#F1F5F9]">
              Welcome, {profile?.displayName || user.email?.split('@')[0]}
            </h1>
            <p className="text-sm text-[#94A3B8] mt-1">
              Role: {(profile?.role || 'member').replace('_', ' ')} · Email {user.emailVerified ? 'verified' : 'pending verification'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateNftOpen(true)}
            className="px-4 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.nft.createNft}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="vc-surface rounded-xl p-5">
            <div className="text-xs text-[#94A3B8]">Orders</div>
            <div className="font-mono text-2xl font-semibold text-[#F1F5F9] mt-2 tabular-nums">{orders.length}</div>
          </div>
          <div className="vc-surface rounded-xl p-5">
            <div className="text-xs text-[#94A3B8]">{t.nft.viewCollection}</div>
            <div className="font-mono text-2xl font-semibold text-[#F1F5F9] mt-2 tabular-nums">{ownedGifts.length}</div>
          </div>
          <div className="vc-surface rounded-xl p-5">
            <div className="text-xs text-[#94A3B8]">Unread Notifications</div>
            <div className="font-mono text-2xl font-semibold text-[#F1F5F9] mt-2 tabular-nums">
              {notifications.filter((n) => !n.read).length}
            </div>
          </div>
          <div className="vc-surface rounded-xl p-5">
            <div className="text-xs text-[#94A3B8]">Reputation</div>
            <div className="font-mono text-2xl font-semibold text-[#F1F5F9] mt-2 tabular-nums">{profile?.reputation ?? 0}</div>
          </div>
        </div>

        {/* Seasonal XP Pass & Rewards */}
        <XpPassCard
          language={language}
          profile={profile}
          uid={user.uid}
          orders={orders}
          nftGifts={nftGifts}
          discussions={discussions}
          games={games}
          gameScores={gameScores}
          referralsCount={
            developers.filter(
              (d) =>
                d.uid !== user.uid &&
                d.referredBy === (profile?.referralCode || generateReferralCode(user.uid, profile?.username))
            ).length
          }
        />

        {/* Referral Program */}
        <ReferralCard
          language={language}
          uid={user.uid}
          profile={profile}
          developers={developers}
          onApplyReferralCode={async (code) => { await onApplyReferralCode?.(code); }}
          onNotify={onNotify}
        />

        {/* Achievements, Activity Analytics, Updates Feed & Export */}
        <AchievementsAnalyticsCard
          language={language}
          uid={user.uid}
          profile={profile}
          orders={orders}
          nftGifts={nftGifts}
          craftLogs={craftLogs}
          software={software}
          games={games}
          gameScores={gameScores}
          hackathons={hackathons}
          bounties={bounties}
          snippets={snippets}
          changelogEntries={changelogEntries}
          subscribedSoftwareIds={subscribedSoftwareIds}
          referralsCount={
            developers.filter(
              (d) =>
                d.uid !== user.uid &&
                d.referredBy === (profile?.referralCode || generateReferralCode(user.uid, profile?.username))
            ).length
          }
          onNavigate={onNavigate}
          onNotify={onNotify}
        />

        {/* Creator Badge Card Exporter & Hidden Artifacts */}
        <BadgeCardExporter
          language={language}
          uid={user.uid}
          profile={profile}
          nftCount={ownedGifts.length}
          xpLevel={
            calculateUserXp({
              reputation: profile?.reputation ?? 0,
              ordersCount: orders.length,
              giftsCount: ownedGifts.length,
              publicationsCount: discussions.filter((d) => d.authorId === user.uid).length,
              gamesCount: games.filter((g) => g.creatorId === user.uid).length,
              bestGameScore: gameScores.filter((s) => s.userId === user.uid).reduce((m, s) => Math.max(m, s.score), 0),
              referralsCount: developers.filter(
                (d) =>
                  d.uid !== user.uid &&
                  d.referredBy === (profile?.referralCode || generateReferralCode(user.uid, profile?.username))
              ).length,
            }).level
          }
          unlockedSecretIds={unlockedSecretIds}
          onNotify={onNotify}
        />

        {/* Interactive NFT Toy Shelf inside Cabinet */}
        <NftToyShelf
          t={t}
          language={language}
          shelfNftIds={shelfIds}
          ownedGifts={ownedGifts}
          communityDefs={communityDefs}
          editable
          onSaveShelf={onSaveShelf}
          onOpenCatalog={() => onNavigate('community')}
        />

        {/* My Custom NFT Submissions (Moderation Status) */}
        <section className="vc-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
              {t.nft.mySubmissions} ({myCustomNfts.length})
            </h2>
            <button
              type="button"
              onClick={() => setCreateNftOpen(true)}
              className="text-xs font-medium text-[#7DD3FC] hover:underline cursor-pointer"
            >
              + {t.nft.createNft}
            </button>
          </div>
          {myCustomNfts.length === 0 ? (
            <p className="text-xs text-[#94A3B8]">{t.nft.noSubmissions}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {myCustomNfts.map((sub) => {
                const statusBadge =
                  sub.status === 'approved'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
                    : sub.status === 'rejected'
                    ? 'bg-[#7DD3FC]/15 text-[#7DD3FC] border-[#7DD3FC]/35'
                    : 'bg-amber-500/15 text-amber-300 border-amber-400/25';
                const statusLabel =
                  sub.status === 'approved'
                    ? t.nft.approved
                    : sub.status === 'rejected'
                    ? t.nft.rejected
                    : t.nft.pendingReview;
                return (
                  <div key={sub.id} className="rounded-xl border border-white/[0.08] bg-[#0B0D13] p-4 flex items-start gap-3">
                    <div
                      className="w-11 h-11 rounded-xl border bg-[#0E1116] flex items-center justify-center shrink-0"
                      style={{ borderColor: `${sub.accentHex}45` }}
                    >
                      <NftGiftIcon iconKey={sub.iconKey as NftGiftIconKey} className="w-5 h-5" color={sub.accentHex} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#F1F5F9] truncate">{sub.name}</span>
                        <span className={`px-2 py-0.5 rounded border text-[10px] shrink-0 ${statusBadge}`}>
                          {statusLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#94A3B8]">{sub.theme} · {sub.rarity}</div>
                      {sub.adminNote && (
                        <div className="text-[11px] text-[#F1F5F9]/80 italic">{sub.adminNote}</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Publish Software', desc: 'Submit a package for SHA-256 verification and review.', route: 'upload' as PageRoute },
            { label: t.nav.services, desc: t.services.subtitle, route: 'services' as PageRoute },
            { label: 'Cards & Crypto Wallets', desc: 'Link cards (last 4 only) or crypto wallets for payouts.', route: 'wallet' as PageRoute },
            { label: 'Seller Studio', desc: 'Track review queue status, sales, and 92% payouts.', route: 'seller' as PageRoute },
            { label: 'Account Settings', desc: 'Update bio, website, password, and privacy.', route: 'settings' as PageRoute },
          ].map((card) => (
            <button
              key={card.route}
              type="button"
              onClick={() => onNavigate(card.route)}
              className="vc-card rounded-xl p-5 text-left cursor-pointer"
            >
              <h2 className="font-display text-base font-semibold text-[#F1F5F9]">{card.label}</h2>
              <p className="text-xs text-[#94A3B8] mt-2 line-clamp-3">{card.desc}</p>
            </button>
          ))}
        </div>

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

  if (mode === 'notifications') {
    return (
      <div className="max-w-4xl mx-auto px-5 md:px-8 py-12 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-3xl font-semibold text-[#F1F5F9]">Notifications</h1>
          {notifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={() => void onMarkAllRead()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.1] rounded-lg cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              Mark all read
            </button>
          )}
        </div>
        {notifications.length === 0 ? (
          <div className="vc-surface rounded-xl py-16 text-center text-sm text-[#94A3B8]">
            No notifications right now.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-xl bg-[#101218]">
            {notifications.map((n) => (
              <div key={n.id} className={`p-5 ${n.read ? 'opacity-70' : ''}`}>
                <div className="text-xs text-[#94A3B8] mb-1">
                  {n.type} · {n.createdAt.slice(0, 10)} {n.read ? '' : '· Unread'}
                </div>
                <div className="text-sm font-semibold text-[#F1F5F9]">{n.title}</div>
                <p className="text-sm text-[#94A3B8] mt-1">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'messages') {
    const q = dmQuery.trim().toLowerCase();
    const contacts = developers
      .filter((d) => d.uid !== user.uid)
      .filter(
        (d) =>
          !q ||
          d.displayName.toLowerCase().includes(q) ||
          d.username.toLowerCase().includes(q)
      );
    const chosen = activeRecipient || contacts[0] || null;
    const threadMsgs = chosen
      ? messages.filter(
          (m) =>
            (m.senderId === user.uid && m.recipientId === chosen.uid) ||
            (m.senderId === chosen.uid && m.recipientId === user.uid)
        )
      : [];

    const markPeerRead = (peerUid: string) => {
      const next = { ...dmReadAt, [peerUid]: new Date().toISOString() };
      setDmReadAt(next);
      try {
        localStorage.setItem('voidcore_dm_read_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    };

    const getUnreadCount = (peerUid: string) => {
      const lastSeen = dmReadAt[peerUid] || '';
      return messages.filter(
        (m) => m.senderId === peerUid && m.recipientId === user.uid && m.createdAt > lastSeen
      ).length;
    };

    return (
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-12">
        <h1 className="font-display text-3xl font-semibold text-[#F1F5F9] mb-8">Direct Messages</h1>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <aside className="md:col-span-4 vc-surface rounded-xl p-3 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={dmQuery}
                onChange={(e) => setDmQuery(e.target.value)}
                placeholder={gc.dmSearchPlaceholder}
                aria-label={gc.dmSearchPlaceholder}
                className="w-full pl-8 pr-3 py-2 text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>
            <div className="space-y-1 max-h-[380px] overflow-y-auto">
              {contacts.map((dev) => {
                const unread = getUnreadCount(dev.uid);
                return (
                  <button
                    key={dev.uid}
                    type="button"
                    onClick={() => {
                      markPeerRead(dev.uid);
                      onSelectRecipient(dev);
                    }}
                    className={`w-full text-left px-3.5 py-3 rounded-lg cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                      chosen?.uid === dev.uid ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.08]' : 'text-[#94A3B8] hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{dev.displayName}</div>
                      <div className="text-xs opacity-75 truncate">@{dev.username}</div>
                    </div>
                    {unread > 0 && chosen?.uid !== dev.uid && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#0284C7] text-white font-mono text-[10px] font-semibold shrink-0 tabular-nums">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="md:col-span-8 vc-surface rounded-xl flex flex-col min-h-[420px]">
            <div className="p-4 border-b border-white/[0.08] text-sm font-semibold text-[#F1F5F9]">
              {chosen ? chosen.displayName : 'Select a developer'}
            </div>
            <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[400px]">
              {threadMsgs.length === 0 ? (
                <p className="text-sm text-[#94A3B8]">No messages in this conversation yet.</p>
              ) : (
                threadMsgs.map((m) => {
                  const mine = m.senderId === user.uid;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-xl px-4 py-2.5 text-sm ${mine ? 'bg-[#0284C7] text-white' : 'bg-[#151922] text-[#F1F5F9] border border-white/[0.08]'}`}>
                        <p className="whitespace-pre-line">{m.body}</p>
                        <div className="text-[10px] opacity-70 mt-1">{m.createdAt.slice(0, 10)}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <form onSubmit={handleSend} className="p-4 border-t border-white/[0.08] flex gap-2">
              <input
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Write a direct message..."
                aria-label="Direct message"
                className="flex-1 px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
              <button
                type="submit"
                disabled={sendingMsg || !chosen}
                className="px-4 py-2.5 bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-lg cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Profile / Settings
  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12 space-y-8">
      <h1 className="font-display text-3xl font-semibold text-[#F1F5F9]">Account Settings</h1>

      <form onSubmit={saveProfile} className="vc-surface rounded-xl p-6 md:p-8 space-y-5">
        <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">Public Developer Profile</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs text-[#94A3B8] mb-1.5">Display Name</label>
            <input
              id="prof-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
          <div>
            <label htmlFor="prof-country" className="block text-xs text-[#94A3B8] mb-1.5">Country (optional)</label>
            <input
              id="prof-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
        </div>
        <div>
          <label htmlFor="prof-web" className="block text-xs text-[#94A3B8] mb-1.5">Website (https://)</label>
          <input
            id="prof-web"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://github.com/yourhandle"
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
          />
        </div>
        <div>
          <label htmlFor="prof-bio" className="block text-xs text-[#94A3B8] mb-1.5">Biography</label>
          <textarea
            id="prof-bio"
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
          />
        </div>
        {profile && (
          <div className="pt-4 border-t border-white/[0.06]">
            <ProfileCustomizationCard
              language={language}
              profile={profile}
              avatarFrame={avatarFrame}
              bannerTheme={bannerTheme}
              statusText={statusText}
              onChangeFrame={setAvatarFrame}
              onChangeBanner={setBannerTheme}
              onChangeStatus={setStatusText}
              stats={{
                giftsCount: nftGifts.filter((g) => g.recipientId === user.uid).length,
                softwareCount: profile.softwareCount || 0,
                bestAnswersCount: discussions.filter((d) => d.authorId === user.uid && Boolean(d.solvedReplyId)).length,
                gamesCount: games.filter((g) => g.creatorId === user.uid).length,
              }}
            />
          </div>
        )}
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      <form onSubmit={handlePasswordChange} className="vc-surface rounded-xl p-6 md:p-8 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">Security & Password</h2>
        <p className="text-xs text-[#94A3B8]">
          Two-factor authentication (TOTP / SMS MFA) can be enabled by the project administrator inside Firebase Console → Authentication → Settings.
        </p>
        <input
          type="password"
          value={newPass}
          onChange={(e) => setNewPass(e.target.value)}
          placeholder="New password (minimum 8 characters)"
          aria-label="New password"
          className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
        />
        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.12] rounded-lg hover:border-white/30 cursor-pointer"
        >
          Update Password
        </button>
      </form>
      <div className="vc-surface rounded-xl p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">Cards & Crypto Wallets</h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            Manage linked bank card references (last 4 digits only) and public crypto addresses for purchases and seller payouts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('wallet')}
          className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer shrink-0"
        >
          Open Wallet
        </button>
      </div>
    </div>
  );
}
