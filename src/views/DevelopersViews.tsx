import { useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, Gamepad2, Globe, Mail, Flag, MessageSquare, Trophy, Users } from 'lucide-react';
import { formatCurrency } from '../utils/voidcoreLogic';
import { getBannerClass, getFrameClass } from '../utils/platformLogic';
import { computeTeamScore } from '../utils/growthLogic';
import { PLATFORM_COPY } from '../data/platformI18n';
import { GROWTH_COPY } from '../data/growthI18n';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import { WOW_COPY } from '../data/wowI18n';
import { NftGiftBadges } from '../components/NftGiftsPanel';
import { NftToyShelf } from '../components/NftToyShelf';
import { NftShowroom3D } from '../components/NftShowroom3D';
import { DeveloperTeamsPanel } from '../components/DeveloperTeamsPanel';
import { HackathonsPanel } from '../components/HackathonsPanel';
import { UniverseGraph3D } from '../components/UniverseGraph3D';
import type { NftGiftDefinition } from '../data/nftGifts';
import type { Translations } from '../i18n';
import type {
  DeveloperTeam,
  Discussion,
  GameListing,
  GameScoreRecord,
  HackathonEvent,
  Language,
  NftGiftRecord,
  PublicProfile,
  SoftwareProduct,
  Publication,
  PageRoute,
} from '../types';

interface DevelopersViewsProps {
  t: Translations;
  language: Language;
  developers: PublicProfile[];
  software: SoftwareProduct[];
  publications: Publication[];
  nftGifts: NftGiftRecord[];
  communityDefs?: readonly NftGiftDefinition[];
  discussions?: Discussion[];
  games?: GameListing[];
  gameScores?: GameScoreRecord[];
  teams?: DeveloperTeam[];
  hackathons?: HackathonEvent[];
  selectedUid?: string;
  currentUid?: string;
  user?: { uid: string; email: string | null } | null;
  isAdmin?: boolean;
  followingIds: Set<string>;
  onToggleFollow: (targetUid: string) => void;
  onStartMessage: (target: PublicProfile) => void;
  onCreateTeam?: (args: { name: string; tag: string; description: string; accentHex: string }) => Promise<void>;
  onJoinTeam?: (teamId: string) => Promise<void>;
  onLeaveTeam?: (teamId: string) => Promise<void>;
  onDeleteTeam?: (teamId: string) => Promise<void>;
  onCreateHackathon?: (args: {
    title: string;
    description: string;
    theme: string;
    prizeBadge: string;
    rewardXp: number;
    endsAt: string;
  }) => Promise<void>;
  onSubmitHackathonEntry?: (
    hackathonId: string,
    args: { title: string; description: string; projectUrl: string; teamTag?: string }
  ) => Promise<void>;
  onVoteHackathonEntry?: (hackathonId: string, submissionId: string) => Promise<void>;
  onNavigate: (route: PageRoute, param?: string) => void;
}

export function DevelopersViews({
  t,
  language,
  developers,
  software,
  publications,
  nftGifts,
  communityDefs = [],
  discussions = [],
  games = [],
  gameScores = [],
  teams = [],
  hackathons = [],
  selectedUid,
  currentUid,
  user = null,
  isAdmin = false,
  followingIds,
  onToggleFollow,
  onStartMessage,
  onCreateTeam,
  onJoinTeam,
  onLeaveTeam,
  onDeleteTeam,
  onCreateHackathon,
  onSubmitHackathonEntry,
  onVoteHackathonEntry,
  onNavigate,
}: DevelopersViewsProps) {
  const pc = PLATFORM_COPY[language];
  const gc = GROWTH_COPY[language];
  const ec = ECOSYSTEM_COPY[language];
  const wc = WOW_COPY[language];
  const [directoryTab, setDirectoryTab] = useState<'devs' | 'teams' | 'hackathons' | 'universe'>('devs');
  const [activeTeamId, setActiveTeamId] = useState<string | null>(null);
  const [showcaseTab, setShowcaseTab] = useState<'nfts' | 'games' | 'answers'>('nfts');
  const activeDev = selectedUid ? developers.find((d) => d.uid === selectedUid) : null;
  const activeTeam = !activeDev && activeTeamId ? teams.find((tm) => tm.id === activeTeamId) || null : null;

  if (activeDev) {
    const devSoftware = software.filter((s) => s.sellerId === activeDev.uid);
    const devPubs = publications.filter((p) => p.authorId === activeDev.uid && p.status === 'published');
    const devGifts = nftGifts.filter((g) => g.recipientId === activeDev.uid);
    const devGames = games.filter((g) => g.creatorId === activeDev.uid);
    const devSolvedTopics = discussions.filter((d) => d.authorId === activeDev.uid && Boolean(d.solvedReplyId));
    const isFollowing = followingIds.has(activeDev.uid);

    return (
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12 space-y-10">
        <button
          type="button"
          onClick={() => onNavigate('developers')}
          className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          All Developers
        </button>

        <div className={`rounded-2xl border border-white/[0.1] bg-gradient-to-r p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 ${getBannerClass(activeDev.bannerTheme)}`}>
          <div className="flex items-start gap-5">
            <div className={`w-16 h-16 rounded-full bg-[#1d222f] border-2 flex items-center justify-center font-display text-2xl font-semibold text-[#F1F5F9] shrink-0 ${getFrameClass(activeDev.avatarFrame)}`}>
              {activeDev.displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#F1F5F9]">{activeDev.displayName}</h1>
              <div className="text-sm text-[#94A3B8] mt-1">
                @{activeDev.username} · {activeDev.role.replace('_', ' ')}
                {activeDev.country ? ` · ${activeDev.country}` : ''}
              </div>
              {activeDev.statusText && (
                <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0E1116]/70 border border-white/[0.08] text-xs text-[#E6E9F0]">
                  <MessageSquare className="w-3 h-3 text-[#7DD3FC]" />
                  <span>{activeDev.statusText}</span>
                </div>
              )}
              <p className="text-sm text-[#F1F5F9]/85 mt-3 max-w-2xl leading-relaxed">{activeDev.bio || 'No biography provided yet.'}</p>
              <div className="mt-4 flex flex-wrap gap-5 text-xs text-[#94A3B8] tabular-nums">
                <span><strong className="text-[#F1F5F9]">{activeDev.reputation}</strong> reputation</span>
                <span><strong className="text-[#F1F5F9]">{activeDev.followersCount}</strong> followers</span>
                <span><strong className="text-[#F1F5F9]">{devSoftware.length}</strong> software</span>
                <span><strong className="text-[#F1F5F9]">{devGames.length}</strong> games</span>
                <span><strong className="text-[#F1F5F9]">{devPubs.length}</strong> publications</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {currentUid !== activeDev.uid && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleFollow(activeDev.uid)}
                  className={`px-4 py-2 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                    isFollowing
                      ? 'bg-[#151922] border border-white/20 text-[#F1F5F9]'
                      : 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
                <button
                  type="button"
                  onClick={() => onStartMessage(activeDev)}
                  className="px-4 py-2 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Message
                </button>
              </>
            )}
            {activeDev.website && activeDev.website.startsWith('https://') && (
              <a
                href={activeDev.website}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 text-xs text-[#94A3B8] hover:text-[#F1F5F9] border border-white/[0.08] rounded-lg inline-flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5" />
                Website
              </a>
            )}
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="p-2 text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
              aria-label="Report profile"
            >
              <Flag className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Public Showcase Tabs */}
        <section className="space-y-4">
          <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#101218] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setShowcaseTab('nfts')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                showcaseTab === 'nfts' ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]' : 'text-[#94A3B8]'
              }`}
            >
              {pc.showcaseNfts} ({devGifts.length})
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('games')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                showcaseTab === 'games' ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]' : 'text-[#94A3B8]'
              }`}
            >
              {pc.showcaseGames} ({devGames.length})
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('answers')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                showcaseTab === 'answers' ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]' : 'text-[#94A3B8]'
              }`}
            >
              {pc.showcaseBestAnswers} ({devSolvedTopics.length})
            </button>
          </div>

          {showcaseTab === 'nfts' && (
            <div className="space-y-5">
              {devGifts.length > 0 && (
                <NftShowroom3D
                  language={language}
                  ownedGifts={devGifts}
                  communityDefs={communityDefs}
                  initialShelfIds={activeDev.shelfNftIds || []}
                  initialLighting={activeDev.showroomLighting}
                  initialPodium={activeDev.showroomPodium}
                  initialMood={activeDev.showroomMood}
                  editable={false}
                />
              )}
              {activeDev.shelfNftIds && activeDev.shelfNftIds.length > 0 && (
                <NftToyShelf
                  t={t}
                  language={language}
                  shelfNftIds={activeDev.shelfNftIds}
                  ownedGifts={devGifts}
                  communityDefs={communityDefs}
                  editable={false}
                />
              )}
              {devGifts.length > 0 ? (
                <NftGiftBadges gifts={devGifts} language={language} t={t} communityDefs={communityDefs} />
              ) : (
                <p className="text-xs text-[#94A3B8]">—</p>
              )}
            </div>
          )}

          {showcaseTab === 'games' && (
            devGames.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">—</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {devGames.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onNavigate('games')}
                    className="vc-card rounded-xl p-4 text-left cursor-pointer space-y-1.5"
                  >
                    <div className="inline-flex items-center gap-1.5 text-xs text-emerald-300 font-mono">
                      <Gamepad2 className="w-3.5 h-3.5" />
                      {g.genre}
                    </div>
                    <div className="font-display text-base font-semibold text-[#F1F5F9]">{g.title}</div>
                    <div className="text-xs text-[#94A3B8] font-mono">{g.playsCount} · {g.likesCount} ♥</div>
                  </button>
                ))}
              </div>
            )
          )}

          {showcaseTab === 'answers' && (
            devSolvedTopics.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">—</p>
            ) : (
              <div className="space-y-2.5">
                {devSolvedTopics.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => onNavigate('discussion-detail', topic.id)}
                    className="w-full vc-surface rounded-xl p-4 text-left hover:border-emerald-400/40 cursor-pointer flex items-center gap-3"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span className="text-sm font-medium text-[#F1F5F9] truncate">{topic.title}</span>
                  </button>
                ))}
              </div>
            )
          )}
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9] mb-4">Published Software</h2>
          {devSoftware.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No software listed yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {devSoftware.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onNavigate('software-detail', s.id)}
                  className="vc-card rounded-xl p-5 text-left cursor-pointer"
                >
                  <div className="text-xs text-[#94A3B8] mb-1">{s.category} · v{s.version}</div>
                  <h3 className="font-display text-base font-semibold text-[#F1F5F9]">{s.title}</h3>
                  <p className="text-xs text-[#94A3B8] mt-2 line-clamp-2">{s.shortDescription}</p>
                  <div className="mt-4 font-mono text-sm text-[#F1F5F9]">{formatCurrency(s.price)}</div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9] mb-4">Publications</h2>
          {devPubs.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No articles published yet.</p>
          ) : (
            <div className="space-y-3">
              {devPubs.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onNavigate('article-detail', p.id)}
                  className="w-full vc-surface rounded-xl p-5 text-left hover:border-[#7DD3FC]/40 cursor-pointer block"
                >
                  <div className="text-xs text-[#94A3B8] mb-1">{p.type} · {p.createdAt.slice(0, 10)}</div>
                  <h3 className="text-base font-semibold text-[#F1F5F9]">{p.title}</h3>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (activeTeam) {
    const memberSet = new Set(activeTeam.memberIds);
    const roster = developers.filter((d) => memberSet.has(d.uid));
    const teamSoftware = software.filter((s) => memberSet.has(s.sellerId));
    const teamGifts = nftGifts.filter((g) => memberSet.has(g.recipientId)).slice(0, 12);
    const teamScore = computeTeamScore(activeTeam.memberIds, developers, gameScores);
    const teamAwards = hackathons.flatMap((h) =>
      h.submissions
        .filter((sub) => sub.teamTag === activeTeam.tag || memberSet.has(sub.authorId))
        .map((sub) => ({ hackathonTitle: h.title, prizeBadge: h.prizeBadge, sub }))
    );

    return (
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12 space-y-10">
        <button
          type="button"
          onClick={() => setActiveTeamId(null)}
          className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{ec.teamBack}</span>
        </button>

        <div className="vc-surface rounded-2xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-white/[0.1]">
          <div className="flex items-start gap-5">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center font-mono text-base font-bold text-white border border-white/20 shrink-0"
              style={{ backgroundColor: `${activeTeam.accentHex}33`, borderColor: `${activeTeam.accentHex}88` }}
            >
              {activeTeam.tag}
            </div>
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#F1F5F9]">
                {activeTeam.name}
              </h1>
              <p className="text-sm text-[#94A3B8] mt-1 max-w-2xl leading-relaxed">
                {activeTeam.description || ec.teamTrophyTitle}
              </p>
              <div className="mt-4 flex flex-wrap gap-5 text-xs text-[#94A3B8] tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                  <Trophy className="w-3.5 h-3.5" />
                  {teamScore} {gc.teamScore}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  {activeTeam.memberIds.length} {ec.teamRoster}
                </span>
                <span><strong className="text-[#F1F5F9]">{teamSoftware.length}</strong> {ec.teamProjects}</span>
                <span><strong className="text-[#F1F5F9]">{teamAwards.length}</strong> {ec.teamAwards}</span>
              </div>
            </div>
          </div>
        </div>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">{ec.teamTrophyTitle}</h2>
          <NftShowroom3D
            language={language}
            ownedGifts={teamGifts}
            communityDefs={communityDefs}
            editable={false}
          />
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="vc-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{ec.teamRoster}</h2>
            {roster.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">{activeTeam.ownerName}</p>
            ) : (
              <div className="space-y-2.5">
                {roster.map((m) => (
                  <button
                    key={m.uid}
                    type="button"
                    onClick={() => { setActiveTeamId(null); onNavigate('developer-profile', m.uid); }}
                    className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0E1116]/70 border border-white/[0.06] hover:border-white/20 cursor-pointer text-left"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F1F5F9] truncate">{m.displayName}</div>
                      <div className="text-xs text-[#94A3B8]">@{m.username} · {m.role}</div>
                    </div>
                    <span className="font-mono text-xs text-amber-300 tabular-nums shrink-0">
                      {m.reputation} rep
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="vc-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{ec.teamAwards}</h2>
            {teamAwards.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">—</p>
            ) : (
              <div className="space-y-2.5">
                {teamAwards.map((item) => (
                  <div
                    key={item.sub.id}
                    className="p-3.5 rounded-xl bg-[#0E1116]/70 border border-white/[0.06] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F1F5F9] truncate">{item.sub.title}</span>
                      <span className="font-mono text-[11px] text-amber-300 inline-flex items-center gap-1 shrink-0">
                        <Award className="w-3 h-3" />
                        {item.sub.votesCount}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {item.hackathonTitle} · {item.prizeBadge}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">{ec.teamProjects}</h2>
          {teamSoftware.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">{ec.teamNoProjects}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {teamSoftware.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onNavigate('software-detail', s.id)}
                  className="vc-card rounded-xl p-5 text-left cursor-pointer"
                >
                  <div className="text-xs text-[#94A3B8] mb-1">{s.category} · v{s.version}</div>
                  <h3 className="font-display text-base font-semibold text-[#F1F5F9]">{s.title}</h3>
                  <div className="mt-3 font-mono text-sm text-[#F1F5F9]">{formatCurrency(s.price)}</div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9]">
            {directoryTab === 'devs'
              ? 'Developers'
              : directoryTab === 'teams'
                ? gc.teamsTitle
                : directoryTab === 'universe'
                  ? wc.universeTitle
                  : ec.hackathonsTitle}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-2">
            {directoryTab === 'devs'
              ? 'Independent engineers, security researchers, and verified authors on VOIDCORE.'
              : directoryTab === 'teams'
                ? gc.teamsSubtitle
                : directoryTab === 'universe'
                  ? wc.universeSubtitle
                  : ec.hackathonsSubtitle}
          </p>
        </div>

        <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#101218] border border-white/[0.08] shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setDirectoryTab('devs')}
            className={`px-4 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              directoryTab === 'devs' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {gc.tabDevs} ({developers.length})
          </button>
          <button
            type="button"
            onClick={() => setDirectoryTab('teams')}
            className={`px-4 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              directoryTab === 'teams' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {gc.tabTeams} ({teams.length})
          </button>
          <button
            type="button"
            onClick={() => setDirectoryTab('hackathons')}
            className={`px-4 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              directoryTab === 'hackathons' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {ec.hackathonsTab} ({hackathons.length})
          </button>
          <button
            type="button"
            onClick={() => setDirectoryTab('universe')}
            className={`px-4 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              directoryTab === 'universe' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {wc.universeTab}
          </button>
        </div>
      </div>

      {directoryTab === 'universe' ? (
        <UniverseGraph3D
          language={language}
          developers={developers}
          teams={teams}
          software={software}
          onNavigate={onNavigate}
        />
      ) : directoryTab === 'hackathons' ? (
        <HackathonsPanel
          language={language}
          user={user}
          hackathons={hackathons}
          teams={teams}
          onCreateHackathon={async (args) => { await onCreateHackathon?.(args); }}
          onSubmitEntry={async (id, args) => { await onSubmitHackathonEntry?.(id, args); }}
          onVoteEntry={async (hid, sid) => { await onVoteHackathonEntry?.(hid, sid); }}
          onRequireLogin={() => onNavigate('login')}
        />
      ) : directoryTab === 'teams' ? (
        <DeveloperTeamsPanel
          language={language}
          user={user}
          isAdmin={isAdmin}
          teams={teams}
          developers={developers}
          gameScores={gameScores}
          onCreateTeam={async (args) => { await onCreateTeam?.(args); }}
          onJoinTeam={async (id) => { await onJoinTeam?.(id); }}
          onLeaveTeam={async (id) => { await onLeaveTeam?.(id); }}
          onDeleteTeam={async (id) => { await onDeleteTeam?.(id); }}
          onOpenTeam={(team) => setActiveTeamId(team.id)}
          onRequireLogin={() => onNavigate('login')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {developers.map((dev) => (
            <button
              key={dev.uid}
              type="button"
              onClick={() => onNavigate('developer-profile', dev.uid)}
              className="vc-card rounded-xl p-6 text-left cursor-pointer flex flex-col"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-[#1d222f] border border-white/[0.1] flex items-center justify-center font-display text-lg font-semibold text-[#F1F5F9] shrink-0">
                  {dev.displayName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-semibold text-[#F1F5F9] truncate">{dev.displayName}</h2>
                  <div className="text-xs text-[#94A3B8]">@{dev.username} · {dev.role.replace('_', ' ')}</div>
                </div>
              </div>
              <p className="text-sm text-[#94A3B8] leading-relaxed line-clamp-3 flex-1">{dev.bio}</p>
              <div className="mt-5 pt-4 border-t border-white/[0.06] flex justify-between text-xs text-[#94A3B8] tabular-nums">
                <span>{dev.reputation} reputation</span>
                <span>{dev.followersCount} followers</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
