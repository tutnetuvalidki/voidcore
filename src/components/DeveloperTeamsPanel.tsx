import { useMemo, useState } from 'react';
import { Plus, Trash2, Trophy, Users, LogOut, UserPlus, ArrowUpRight } from 'lucide-react';
import { GROWTH_COPY } from '../data/growthI18n';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import { computeTeamScore } from '../utils/growthLogic';
import type { DeveloperTeam, GameScoreRecord, Language, PublicProfile } from '../types';

interface DeveloperTeamsPanelProps {
  language: Language;
  user: { uid: string; email: string | null } | null;
  isAdmin?: boolean;
  teams: DeveloperTeam[];
  developers: PublicProfile[];
  gameScores: GameScoreRecord[];
  onCreateTeam: (args: { name: string; tag: string; description: string; accentHex: string }) => Promise<void>;
  onJoinTeam: (teamId: string) => Promise<void>;
  onLeaveTeam: (teamId: string) => Promise<void>;
  onDeleteTeam: (teamId: string) => Promise<void>;
  onOpenTeam?: (team: DeveloperTeam) => void;
  onRequireLogin: () => void;
}

const ACCENT_SWATCHES = ['#7DD3FC', '#06B6D4', '#10B981', '#F59E0B', '#A78BFA'];

export function DeveloperTeamsPanel({
  language,
  user,
  isAdmin = false,
  teams,
  developers,
  gameScores,
  onCreateTeam,
  onJoinTeam,
  onLeaveTeam,
  onDeleteTeam,
  onOpenTeam,
  onRequireLogin,
}: DeveloperTeamsPanelProps) {
  const c = GROWTH_COPY[language];
  const ec = ECOSYSTEM_COPY[language];
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [accentHex, setAccentHex] = useState(ACCENT_SWATCHES[0]);
  const [showCreate, setShowCreate] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const rankedTeams = useMemo(
    () =>
      teams
        .map((team) => ({
          ...team,
          score: computeTeamScore(team.memberIds, developers, gameScores),
        }))
        .sort((a, b) => b.score - a.score),
    [teams, developers, gameScores]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    const cleanName = name.trim();
    const cleanTag = tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (!cleanName || cleanTag.length < 2) return;
    setBusyId('__create__');
    try {
      await onCreateTeam({
        name: cleanName,
        tag: cleanTag,
        description: description.trim(),
        accentHex,
      });
      setName('');
      setTag('');
      setDescription('');
      setShowCreate(false);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-mono text-[#94A3B8] uppercase tracking-wider">
          {c.teamScore} · {rankedTeams.length}
        </div>
        <button
          type="button"
          onClick={() => (user ? setShowCreate((v) => !v) : onRequireLogin())}
          className="px-4 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{c.createTeam}</span>
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="vc-surface rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={c.teamNamePlaceholder}
              maxLength={48}
              required
              className="md:col-span-2 px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <input
              value={tag}
              onChange={(e) => setTag(e.target.value.toUpperCase())}
              placeholder={c.teamTagPlaceholder}
              maxLength={6}
              required
              className="px-3.5 py-2.5 text-sm font-mono uppercase bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={c.teamDescPlaceholder}
            rows={2}
            maxLength={280}
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAccentHex(hex)}
                  aria-label={`Color ${hex}`}
                  className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                    accentHex === hex ? 'border-white scale-110' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <button
              type="submit"
              disabled={busyId === '__create__'}
              className="px-5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
            >
              {c.createTeam}
            </button>
          </div>
        </form>
      )}

      {rankedTeams.length === 0 ? (
        <div className="vc-surface rounded-2xl py-16 text-center text-sm text-[#94A3B8]">
          {c.teamEmpty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {rankedTeams.map((team, idx) => {
            const isMember = Boolean(user && team.memberIds.includes(user.uid));
            const isOwner = Boolean(user && team.ownerId === user.uid);
            const canDelete = isOwner || isAdmin;
            const busy = busyId === team.id;

            return (
              <article
                key={team.id}
                className="vc-surface rounded-2xl p-6 flex flex-col gap-4 border border-white/[0.08]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center font-mono text-xs font-bold text-white shrink-0 border border-white/15"
                      style={{ backgroundColor: `${team.accentHex}28`, borderColor: `${team.accentHex}66` }}
                    >
                      {team.tag}
                    </div>
                    <div className="min-w-0">
                      {onOpenTeam ? (
                        <button
                          type="button"
                          onClick={() => onOpenTeam(team)}
                          className="font-display text-base font-semibold text-[#F1F5F9] hover:text-[#7DD3FC] truncate inline-flex items-center gap-1 cursor-pointer max-w-full"
                        >
                          <span className="truncate">{team.name}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      ) : (
                        <h3 className="font-display text-base font-semibold text-[#F1F5F9] truncate">
                          {team.name}
                        </h3>
                      )}
                      <div className="text-xs text-[#94A3B8] truncate">
                        #{idx + 1} · {team.ownerName}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-amber-300 tabular-nums">
                      <Trophy className="w-3.5 h-3.5" />
                      {team.score}
                    </div>
                    <div className="text-[10px] text-[#94A3B8]">{c.teamScore}</div>
                  </div>
                </div>

                {team.description && (
                  <p className="text-xs text-[#94A3B8] leading-relaxed line-clamp-3">{team.description}</p>
                )}

                <div className="mt-auto pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] tabular-nums">
                    <Users className="w-3.5 h-3.5" />
                    {team.memberIds.length} {c.teamMembers}
                  </span>

                  <div className="flex items-center gap-2">
                    {onOpenTeam && (
                      <button
                        type="button"
                        onClick={() => onOpenTeam(team)}
                        className="px-2.5 py-1.5 text-[11px] font-medium text-[#E6E9F0] bg-[#151922] border border-white/[0.1] hover:border-white/25 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trophy className="w-3 h-3 text-amber-300" />
                        <span>{ec.teamOpenHall}</span>
                      </button>
                    )}
                    {!isMember ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          if (!user) {
                            onRequireLogin();
                            return;
                          }
                          setBusyId(team.id);
                          try {
                            await onJoinTeam(team.id);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <UserPlus className="w-3 h-3" />
                        {c.teamJoin}
                      </button>
                    ) : !isOwner ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusyId(team.id);
                          try {
                            await onLeaveTeam(team.id);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-[#E6E9F0] bg-[#151922] border border-white/[0.1] hover:border-white/25 rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <LogOut className="w-3 h-3" />
                        {c.teamLeave}
                      </button>
                    ) : null}

                    {canDelete && (
                      <button
                        type="button"
                        disabled={busy}
                        aria-label="Delete team"
                        onClick={async () => {
                          setBusyId(team.id);
                          try {
                            await onDeleteTeam(team.id);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="p-1.5 text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
