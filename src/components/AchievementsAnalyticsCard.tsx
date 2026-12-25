import { Award, Bell, Download, BarChart3 } from 'lucide-react';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import { buildUserExportPayload, computeUserAchievements } from '../utils/ecosystemLogic';
import { getBestGameScoreForUser } from '../utils/growthLogic';
import type {
  BountyTask,
  CodeSnippetRecord,
  GameListing,
  GameScoreRecord,
  HackathonEvent,
  Language,
  NftCraftLog,
  NftGiftRecord,
  OrderRecord,
  PageRoute,
  PublicProfile,
  SoftwareChangelogEntry,
  SoftwareProduct,
} from '../types';

interface AchievementsAnalyticsCardProps {
  language: Language;
  uid: string;
  profile: PublicProfile | null;
  orders: OrderRecord[];
  nftGifts: NftGiftRecord[];
  craftLogs: NftCraftLog[];
  software: SoftwareProduct[];
  games: GameListing[];
  gameScores: GameScoreRecord[];
  hackathons: HackathonEvent[];
  bounties: BountyTask[];
  snippets: CodeSnippetRecord[];
  changelogEntries: SoftwareChangelogEntry[];
  subscribedSoftwareIds: string[];
  referralsCount: number;
  onNavigate: (route: PageRoute, param?: string) => void;
  onNotify: (msg: string) => void;
}

export function AchievementsAnalyticsCard({
  language,
  uid,
  profile,
  orders,
  nftGifts,
  craftLogs,
  software,
  games,
  gameScores,
  hackathons,
  bounties,
  snippets,
  changelogEntries,
  subscribedSoftwareIds,
  referralsCount,
  onNavigate,
  onNotify,
}: AchievementsAnalyticsCardProps) {
  const ec = ECOSYSTEM_COPY[language];
  const ownedGiftsCount = nftGifts.filter((g) => g.recipientId === uid).length;
  const softwareCount = software.filter((s) => s.sellerId === uid).length;
  const gamesCount = games.filter((g) => g.creatorId === uid).length;
  const craftCount = craftLogs.filter((c) => c.userId === uid).length;
  const snippetsCount = snippets.filter((s) => s.authorId === uid).length;
  const bountiesCompleted = bounties.filter((b) => b.assigneeId === uid && b.status === 'completed').length;
  const bestScore = getBestGameScoreForUser(gameScores, uid);

  const achievements = computeUserAchievements({
    ownedGiftsCount,
    ordersCount: orders.length,
    softwareCount,
    gamesPlayedOrCreated: gamesCount,
    bestScore,
    craftCount,
    snippetsCount,
    bountiesCompleted,
    referralsCount,
  });
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const chartRows = [
    { label: 'NFTs', value: ownedGiftsCount, color: '#7DD3FC' },
    { label: 'Crafts', value: craftCount, color: '#A78BFA' },
    { label: 'Orders', value: orders.length, color: '#10B981' },
    { label: 'Software', value: softwareCount, color: '#06B6D4' },
    { label: 'Snippets', value: snippetsCount, color: '#38BDF8' },
    { label: 'Bounties', value: bountiesCompleted, color: '#FB7185' },
    { label: 'Games', value: gamesCount, color: '#F59E0B' },
    { label: 'Referrals', value: referralsCount, color: '#34D399' },
  ];
  const maxVal = Math.max(1, ...chartRows.map((r) => r.value));

  const subSet = new Set(subscribedSoftwareIds);
  const feedEntries = changelogEntries
    .filter((e) => subSet.has(e.softwareId))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 8);

  const handleExport = () => {
    const payload = buildUserExportPayload({
      profile,
      orders,
      nftGifts,
      software,
      games,
      gameScores,
      hackathons,
      bounties,
      snippets,
      uid,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voidcore-export-${uid.slice(0, 8)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify(ec.exportDone);
  };

  return (
    <div className="space-y-6">
      {/* Subscribed Software Release Feed */}
      <section className="vc-surface rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F1F5F9] inline-flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#7DD3FC]" />
          <span>{ec.updatesFeedTitle}</span>
        </h2>
        {feedEntries.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">{ec.updatesFeedEmpty}</p>
        ) : (
          <div className="space-y-2.5">
            {feedEntries.map((entry) => {
              const sw = software.find((s) => s.id === entry.softwareId);
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onNavigate('software-detail', entry.softwareId)}
                  className="w-full text-left px-4 py-3 rounded-xl bg-[#0E1116]/70 border border-white/[0.06] hover:border-white/20 cursor-pointer flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-[#F1F5F9]">{sw?.title || entry.softwareId}</span>
                    <span className="ml-2 font-mono text-xs text-cyan-300">v{entry.version}</span>
                    <span className="ml-2 text-xs text-[#94A3B8]">{entry.title}</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#94A3B8]">{entry.createdAt.slice(0, 10)}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Achievements + Bar Chart + Export */}
      <section className="vc-surface rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9] inline-flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-300" />
              <span>{ec.achievementsTitle}</span>
              <span className="font-mono text-xs text-[#94A3B8]">
                ({unlockedCount}/{achievements.length} {ec.unlockedLabel})
              </span>
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">{ec.analyticsTitle}</p>
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2 text-xs font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.12] hover:border-[#7DD3FC]/50 rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#7DD3FC]" />
            <span>{ec.exportJson}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {achievements.map((a) => {
            const label = language === 'ru' ? a.labelRu : language === 'ka' ? a.labelKa : a.labelEn;
            return (
              <div
                key={a.id}
                className={`rounded-xl p-3.5 border space-y-2 ${
                  a.unlocked
                    ? 'bg-[#171D28] border-white/[0.18]'
                    : 'bg-[#0E1116]/60 border-white/[0.06] opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F1F5F9] truncate">{label}</span>
                  <span className="font-mono text-[10px] tabular-nums" style={{ color: a.color }}>
                    {a.current}/{a.target}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${a.pct}%`, backgroundColor: a.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-white/[0.06] space-y-3">
          <div className="text-xs font-mono text-[#94A3B8] uppercase tracking-wider inline-flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-cyan-300" />
            <span>{ec.activityChartTitle}</span>
          </div>
          <div className="space-y-2">
            {chartRows.map((row) => (
              <div key={row.label} className="grid grid-cols-[84px_1fr_36px] items-center gap-3 text-xs">
                <span className="text-[#94A3B8] font-mono">{row.label}</span>
                <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${row.value > 0 ? Math.max(4, Math.round((row.value / maxVal) * 100)) : 0}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
                <span className="font-mono text-[#F1F5F9] text-right tabular-nums">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
