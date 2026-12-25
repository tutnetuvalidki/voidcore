import { useEffect, useMemo, useState } from 'react';
import {
  Gamepad2,
  Plus,
  Play,
  Heart,
  ExternalLink,
  Trash2,
  X,
  Trophy,
  MessageSquare,
  Gift,
  Maximize2,
  Minimize2,
  ShieldCheck,
} from 'lucide-react';
import {
  collection,
  query,
  where,
  limit,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { isSafeGameUrl } from '../utils/voidcoreLogic';
import { VoidSnakeGame, PulseReflexGame, HexMemoryGame } from '../components/BuiltInMiniGames';
import { GameLeaderboardCard } from '../components/GameLeaderboardCard';
import { DailyChallengesPanel } from '../components/DailyChallengesPanel';
import type { GameCommentRecord, GameGenre, GameListing, GameScoreRecord, Language, MiniGameId, PageRoute } from '../types';

const GENRES: readonly GameGenre[] = [
  'Arcade',
  'Puzzle',
  'Strategy',
  'Chess',
  'Action',
  'Multiplayer',
  'Simulation',
  'Other',
];

const GENRE_LABELS: Record<GameGenre, { en: string; ru: string; ka: string }> = {
  Arcade: { en: 'Arcade', ru: 'Аркада', ka: 'არკადა' },
  Puzzle: { en: 'Puzzle', ru: 'Головоломка', ka: 'თავგატეხილი' },
  Strategy: { en: 'Strategy', ru: 'Стратегия', ka: 'სტრატეგია' },
  Chess: { en: 'Chess', ru: 'Шахматы', ka: 'ჭადრაკი' },
  Action: { en: 'Action', ru: 'Экшен', ka: 'ექშენი' },
  Multiplayer: { en: 'Multiplayer', ru: 'Мультиплеер', ka: 'მულტიპლეერი' },
  Simulation: { en: 'Simulation', ru: 'Симулятор', ka: 'სიმულატორი' },
  Other: { en: 'Other', ru: 'Другое', ka: 'სხვა' },
};

const GAME_COLORS = ['#7DD3FC', '#38BDF8', '#34D399', '#A78BFA', '#F59E0B', '#CBD5E1'];

interface GamesViewProps {
  language: Language;
  user: { uid: string; email: string | null } | null;
  displayName: string;
  isAdmin: boolean;
  games: GameListing[];
  gameScores?: GameScoreRecord[];
  onSubmitScore?: (gameId: MiniGameId, score: number) => Promise<void>;
  onPublishGame: (data: {
    title: string;
    genre: GameGenre;
    description: string;
    gameUrl: string;
    controlsHint: string;
    accentHex: string;
  }) => Promise<void>;
  onPlayGame: (game: GameListing) => Promise<void>;
  onLikeGame: (game: GameListing) => Promise<void>;
  onDeleteGame: (gameId: string) => Promise<void>;
  onGiftCreator?: (creatorId: string, creatorName: string) => void;
  onNavigate: (route: PageRoute, param?: string) => void;
  onNotify: (msg: string) => void;
}

export function GamesView({
  language,
  user,
  displayName,
  isAdmin,
  games,
  gameScores = [],
  onSubmitScore,
  onPublishGame,
  onPlayGame,
  onLikeGame,
  onDeleteGame,
  onGiftCreator,
  onNavigate,
  onNotify,
}: GamesViewProps) {
  const [genreFilter, setGenreFilter] = useState<'All' | GameGenre>('All');
  const [activeBuiltIn, setActiveBuiltIn] = useState<'snake' | 'reflex' | 'memory'>('snake');
  const [showPublish, setShowPublish] = useState(false);

  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState<GameGenre>('Arcade');
  const [description, setDescription] = useState('');
  const [gameUrl, setGameUrl] = useState('');
  const [controlsHint, setControlsHint] = useState('');
  const [accentHex, setAccentHex] = useState('#7DD3FC');
  const [submitting, setSubmitting] = useState(false);
  const [urlError, setUrlError] = useState('');

  const [playingGame, setPlayingGame] = useState<GameListing | null>(null);
  const [expandedPlayer, setExpandedPlayer] = useState(false);
  const [comments, setComments] = useState<GameCommentRecord[]>([]);
  const [commentDraft, setCommentDraft] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  const l = (en: string, ru: string, ka: string) =>
    language === 'ru' ? ru : language === 'ka' ? ka : en;

  const filteredGames = useMemo(
    () =>
      games.filter((g) => (genreFilter === 'All' ? true : g.genre === genreFilter)),
    [games, genreFilter]
  );

  // Rank active game developers by total engagement (plays + likes * 3)
  const topCreators = useMemo(() => {
    const map = new Map<string, { uid: string; name: string; games: number; plays: number; likes: number; score: number }>();
    for (const g of games) {
      const prev = map.get(g.creatorId) || { uid: g.creatorId, name: g.creatorName, games: 0, plays: 0, likes: 0, score: 0 };
      prev.games += 1;
      prev.plays += g.playsCount;
      prev.likes += g.likesCount;
      prev.score = prev.plays + prev.likes * 3;
      map.set(g.creatorId, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.score - a.score).slice(0, 5);
  }, [games]);

  useEffect(() => {
    if (!playingGame) {
      setComments([]);
      return;
    }
    const loadComments = async () => {
      try {
        const snap = await getDocs(
          query(collection(db, 'gameComments'), where('gameId', '==', playingGame.id), limit(40))
        );
        setComments(
          snap.docs
            .map((d) => {
              const x = d.data();
              return {
                id: d.id,
                gameId: String(x.gameId || ''),
                authorId: String(x.authorId || ''),
                authorName: String(x.authorName || 'Member'),
                body: String(x.body || ''),
                createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      } catch {
        setComments([]);
      }
    };
    void loadComments();
  }, [playingGame]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('login');
      return;
    }
    if (!isSafeGameUrl(gameUrl)) {
      setUrlError(
        l(
          'Enter a valid public HTTPS game URL (https://...). Local and non-HTTPS URLs are blocked.',
          'Введите корректную публичную HTTPS-ссылку (https://...). Локальные и http-ссылки запрещены.',
          'შეიყვანეთ სწორი საჯარო HTTPS ბმული (https://...).'
        )
      );
      return;
    }
    setUrlError('');
    setSubmitting(true);
    try {
      await onPublishGame({
        title: title.trim(),
        genre,
        description: description.trim(),
        gameUrl: gameUrl.trim(),
        controlsHint: controlsHint.trim(),
        accentHex,
      });
      setTitle('');
      setDescription('');
      setGameUrl('');
      setControlsHint('');
      setShowPublish(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLaunchGame = async (game: GameListing) => {
    setPlayingGame(game);
    setExpandedPlayer(false);
    await onPlayGame(game);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playingGame) return;
    if (!user) {
      onNavigate('login');
      return;
    }
    const clean = commentDraft.trim().slice(0, 500);
    if (clean.length < 2) return;
    setCommentBusy(true);
    try {
      const ref = await addDoc(collection(db, 'gameComments'), {
        gameId: playingGame.id,
        authorId: user.uid,
        authorName: (displayName || user.email?.split('@')[0] || 'Member').slice(0, 64),
        body: clean,
        createdAt: serverTimestamp(),
      });
      setComments((prev) => [
        {
          id: ref.id,
          gameId: playingGame.id,
          authorId: user.uid,
          authorName: displayName || 'Member',
          body: clean,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setCommentDraft('');
      onNotify(l('Comment posted.', 'Комментарий добавлен.', 'კომენტარი დაემატა.'));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'gameComments');
    } finally {
      setCommentBusy(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteDoc(doc(db, 'gameComments', commentId));
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `gameComments/${commentId}`);
    }
  };

  const livePlayingGame = playingGame
    ? games.find((g) => g.id === playingGame.id) || playingGame
    : null;

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>{l('VOIDCORE Arcade', 'Игровая площадка VOIDCORE', 'VOIDCORE თამაშები')}</span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9] mt-1">
            {l('Games Hub', 'Игры и мини-аркады', 'თამაშების ცენტრი')}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-2 max-w-2xl">
            {l(
              'Play instant mini-games or discover interactive web games published by community developers. Plays, likes, and NFT gifts boost developer activity across the forum.',
              'Играйте во встроенные мини-игры или в проекты разработчиков сообщества. Запуски, лайки и NFT-подарки дают автору реальный актив внутри форума.',
              'ითამაშეთ ჩაშენებულ მინი-თამაშებში ან დეველოპერების გამოქვეყნებულ თამაშებში.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => (user ? setShowPublish((v) => !v) : onNavigate('login'))}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-2 cursor-pointer self-start md:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{l('Publish Game', 'Опубликовать игру', 'თამაშის დამატება')}</span>
        </button>
      </div>

      {/* Publish Game Form */}
      {showPublish && (
        <form onSubmit={handlePublish} className="vc-surface rounded-2xl p-6 space-y-4 border border-[#7DD3FC]/25">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
              {l('Publish a Developer Game', 'Публикация игры разработчика', 'თამაშის გამოქვეყნება')}
            </h2>
            <button type="button" onClick={() => setShowPublish(false)} className="text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="game-title" className="block text-xs text-[#94A3B8] mb-1">
                {l('Game Title', 'Название игры', 'თამაშის სახელი')}
              </label>
              <input
                id="game-title"
                required
                minLength={3}
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Orbital Drift Web"
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>
            <div>
              <label htmlFor="game-genre" className="block text-xs text-[#94A3B8] mb-1">
                {l('Genre', 'Жанр', 'ჟანრი')}
              </label>
              <select
                id="game-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value as GameGenre)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {GENRE_LABELS[g][language]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="game-url" className="block text-xs text-[#94A3B8] mb-1">
                {l('Playable HTTPS URL (HTML5 / WebGL / Itch embed)', 'HTTPS-ссылка на игру (HTML5 / WebGL)', 'HTTPS ბმული თამაშზე')}
              </label>
              <input
                id="game-url"
                type="url"
                required
                maxLength={500}
                value={gameUrl}
                onChange={(e) => { setGameUrl(e.target.value); setUrlError(''); }}
                placeholder="https://example.com/my-game/"
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
              {urlError && <p className="text-[11px] text-[#7DD3FC] mt-1">{urlError}</p>}
            </div>
            <div>
              <label htmlFor="game-controls" className="block text-xs text-[#94A3B8] mb-1">
                {l('Controls Hint', 'Управление', 'მართვა')}
              </label>
              <input
                id="game-controls"
                maxLength={140}
                value={controlsHint}
                onChange={(e) => setControlsHint(e.target.value)}
                placeholder="WASD / Arrows / Space"
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="game-desc" className="block text-xs text-[#94A3B8] mb-1">
              {l('Description', 'Описание игры', 'აღწერა')}
            </label>
            <textarea
              id="game-desc"
              required
              minLength={10}
              maxLength={600}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/[0.06]">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#94A3B8]">{l('Card Accent', 'Цвет карточки', 'ფერი')}:</span>
              {GAME_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAccentHex(hex)}
                  style={{ backgroundColor: hex }}
                  className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                    accentHex === hex ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  aria-label={hex}
                />
              ))}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
            >
              {submitting ? '...' : l('Publish Game', 'Опубликовать игру', 'გამოქვეყნება')}
            </button>
          </div>
          <p className="text-[11px] text-[#94A3B8] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            {l(
              'Player safety: external games run inside a sandboxed HTTPS iframe with top-navigation blocked.',
              'Безопасность: игры запускаются в изолированном HTTPS-фрейме (sandbox) без доступа к вашему аккаунту.',
              'უსაფრთხოება: თამაშები ეშვება იზოლირებულ HTTPS ჩარჩოში.'
            )}
          </p>
        </form>
      )}

      {/* Built-in Instant Arcade */}
      <section className="vc-surface rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#94A3B8]">
              {l('Built-in Arcade · Instant Play', 'Встроенная аркада · Мгновенный запуск', 'ჩაშენებული არკადა')}
            </div>
            <h2 className="font-display text-xl font-semibold text-[#F1F5F9] mt-1">
              {l('VOIDCORE Quick Games', 'Мини-игры прямо сейчас', 'მინი-თამაშები ახლავე')}
            </h2>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-[#0E1116] border border-white/[0.08] self-start sm:self-auto">
            {(
              [
                { id: 'snake', label: 'VOID Snake' },
                { id: 'reflex', label: l('Pulse Reflex', 'Реакция', 'რეაქცია') },
                { id: 'memory', label: l('Hex Memory', 'Память', 'მეხსიერება') },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveBuiltIn(item.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                  activeBuiltIn === item.id
                    ? 'bg-[#0284C7] text-white'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="py-2 flex justify-center">
          {activeBuiltIn === 'snake' && (
            <VoidSnakeGame language={language} onScore={(gid, sc) => void onSubmitScore?.(gid, sc)} />
          )}
          {activeBuiltIn === 'reflex' && (
            <PulseReflexGame language={language} onScore={(gid, sc) => void onSubmitScore?.(gid, sc)} />
          )}
          {activeBuiltIn === 'memory' && (
            <HexMemoryGame language={language} onScore={(gid, sc) => void onSubmitScore?.(gid, sc)} />
          )}
        </div>
      </section>

      {/* Seasonal Tournament Leaderboard */}
      <GameLeaderboardCard
        language={language}
        scores={gameScores}
        currentUid={user?.uid}
        onNavigate={onNavigate}
      />

      {/* Interactive Daily Challenges & Duels */}
      <DailyChallengesPanel
        language={language}
        userId={user?.uid}
        onNotify={onNotify}
      />

      {/* Active Developer Leaderboard */}
      {topCreators.length > 0 && (
        <section className="rounded-2xl border border-white/[0.08] bg-[#101218] p-5 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>{l('Most Active Game Creators', 'Активные разработчики игр', 'ყველაზე აქტიური ავტორები')}</span>
          </div>
          <div className="flex flex-wrap gap-3">
            {topCreators.map((c, idx) => (
              <button
                key={c.uid}
                type="button"
                onClick={() => onNavigate('developer-profile', c.uid)}
                className="px-4 py-2 rounded-xl bg-[#0E1116] border border-white/[0.08] hover:border-[#7DD3FC]/40 text-left inline-flex items-center gap-3 cursor-pointer transition-colors"
              >
                <span className="font-mono text-xs text-[#7DD3FC]">#{idx + 1}</span>
                <div>
                  <div className="text-xs font-semibold text-[#F1F5F9]">{c.name}</div>
                  <div className="font-mono text-[10px] text-[#94A3B8]">
                    {c.plays} {l('plays', 'игр', 'თამაში')} · {c.likes} {l('likes', 'лайк.', 'მოწ.')} · {c.score} XP
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Community Developer Games Grid */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-[#F1F5F9]">
            {l('Community Games', 'Игры от разработчиков', 'დეველოპერების თამაშები')} ({filteredGames.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {(['All', ...GENRES] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenreFilter(g)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                  genreFilter === g
                    ? 'bg-[#0284C7] text-white border-[#7DD3FC]'
                    : 'bg-[#101218] text-[#94A3B8] border-white/[0.08] hover:text-[#F1F5F9]'
                }`}
              >
                {g === 'All' ? l('All Genres', 'Все жанры', 'ყველა ჟანრი') : GENRE_LABELS[g][language]}
              </button>
            ))}
          </div>
        </div>

        {filteredGames.length === 0 ? (
          <div className="vc-surface rounded-2xl py-16 px-6 text-center space-y-4">
            <Gamepad2 className="w-10 h-10 text-[#94A3B8]/40 mx-auto" />
            <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
              {l(
                'No developer games published in this genre yet. Be the first developer to share your web game and earn community activity.',
                'В этом жанре пока нет опубликованных игр. Опубликуйте свою первую веб-игру, чтобы игроки могли запускать её и давать вам актив.',
                'ამ ჟანრში თამაშები ჯერ არ არის.'
              )}
            </p>
            <button
              type="button"
              onClick={() => (user ? setShowPublish(true) : onNavigate('login'))}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
            >
              {l('Publish Game', 'Опубликовать игру', 'თამაშის დამატება')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGames.map((game) => {
              const canDelete = Boolean(isAdmin || (user && user.uid === game.creatorId));
              return (
                <article
                  key={game.id}
                  className="rounded-2xl border border-white/[0.08] bg-[#101218] overflow-hidden flex flex-col justify-between hover:border-white/[0.16] transition-colors"
                >
                  <div>
                    <div
                      className="h-28 relative flex items-center justify-center border-b border-white/[0.06]"
                      style={{
                        backgroundImage: `radial-gradient(ellipse 65% 80% at 50% 50%, ${game.accentHex}30 0%, #0E1116 82%)`,
                      }}
                    >
                      <div
                        className="w-14 h-14 rounded-2xl border bg-[#0E1118] flex items-center justify-center"
                        style={{ borderColor: `${game.accentHex}55` }}
                      >
                        <Gamepad2 className="w-7 h-7" style={{ color: game.accentHex }} />
                      </div>
                      <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-md text-[10px] font-mono bg-[#0E1116]/85 border border-white/[0.1] text-[#F1F5F9]">
                        {GENRE_LABELS[game.genre][language]}
                      </span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void onDeleteGame(game.id)}
                          title={l('Delete game', 'Удалить игру', 'წაშლა')}
                          className="absolute top-3 right-3 p-1.5 rounded-md bg-[#0E1116]/85 border border-white/[0.1] text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="p-5 space-y-2">
                      <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">{game.title}</h3>
                      <button
                        type="button"
                        onClick={() => onNavigate('developer-profile', game.creatorId)}
                        className="text-xs text-[#7DD3FC] hover:underline cursor-pointer"
                      >
                        {game.creatorName}
                      </button>
                      <p className="text-xs text-[#94A3B8] line-clamp-2 leading-relaxed">{game.description}</p>
                      {game.controlsHint && (
                        <div className="text-[11px] font-mono text-[#94A3B8]/80 pt-1">
                          {game.controlsHint}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-white/[0.06] space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono text-[#94A3B8]">
                      <span>{game.playsCount} {l('plays', 'запусков', 'თამაში')}</span>
                      <span>{game.likesCount} {l('likes', 'лайков', 'მოწონება')}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleLaunchGame(game)}
                        className="flex-1 py-2 px-3 rounded-lg text-xs font-medium bg-[#0284C7] hover:bg-[#0369A1] text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{l('Play', 'Играть', 'თამაში')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void onLikeGame(game)}
                        title={l('Like game', 'Поддержать лайком', 'მოწონება')}
                        className="py-2 px-3 rounded-lg text-xs font-medium bg-[#151922] border border-white/[0.1] text-[#F1F5F9] hover:border-[#7DD3FC]/50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5 text-[#7DD3FC]" />
                        <span>{game.likesCount}</span>
                      </button>
                      {onGiftCreator && (
                        <button
                          type="button"
                          onClick={() =>
                            user ? onGiftCreator(game.creatorId, game.creatorName) : onNavigate('login')
                          }
                          title={l('Gift NFT to creator', 'Подарить NFT автору', 'NFT საჩუქარი')}
                          className="p-2 rounded-lg bg-[#151922] border border-white/[0.1] text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                        >
                          <Gift className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Sandboxed Game Player Modal */}
      {livePlayingGame && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={livePlayingGame.title}
        >
          <div
            className={`rounded-2xl border border-white/[0.12] bg-[#101218] flex flex-col overflow-hidden shadow-2xl w-full ${
              expandedPlayer ? 'max-w-[96vw] h-[92vh]' : 'max-w-5xl max-h-[92vh]'
            }`}
          >
            <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-4 bg-[#0E1116]">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-[#F1F5F9] truncate">
                  {livePlayingGame.title}
                </h2>
                <div className="text-[11px] text-[#94A3B8] flex items-center gap-2">
                  <span>{livePlayingGame.creatorName}</span>
                  <span>·</span>
                  <span>{livePlayingGame.playsCount} {l('plays', 'запусков', 'თამაში')}</span>
                  <span>·</span>
                  <span>{livePlayingGame.likesCount} {l('likes', 'лайков', 'მოწონება')}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void onLikeGame(livePlayingGame)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#151922] border border-white/[0.1] text-[#F1F5F9] hover:border-[#7DD3FC]/50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5 text-[#7DD3FC]" />
                  <span>{livePlayingGame.likesCount}</span>
                </button>
                <a
                  href={isSafeGameUrl(livePlayingGame.gameUrl) ? livePlayingGame.gameUrl : '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-[#151922] border border-white/[0.1] text-[#94A3B8] hover:text-[#F1F5F9]"
                  title={l('Open in new tab', 'Открыть в новой вкладке', 'ახალ ტაბში')}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setExpandedPlayer((v) => !v)}
                  className="p-2 rounded-lg bg-[#151922] border border-white/[0.1] text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                  aria-label="Toggle fullscreen"
                >
                  {expandedPlayer ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setPlayingGame(null)}
                  className="p-2 rounded-lg bg-[#151922] border border-white/[0.1] text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto">
              <div className="bg-[#0E1116] border-b border-white/[0.08]">
                {isSafeGameUrl(livePlayingGame.gameUrl) ? (
                  <iframe
                    src={livePlayingGame.gameUrl}
                    title={livePlayingGame.title}
                    sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups"
                    referrerPolicy="no-referrer"
                    className={`w-full border-0 ${expandedPlayer ? 'h-[62vh]' : 'h-[420px]'}`}
                  />
                ) : (
                  <div className="h-64 flex items-center justify-center text-sm text-[#7DD3FC]">
                    {l('Blocked unsafe URL.', 'Небезопасная ссылка заблокирована.', 'დაუცველი ბმული დაბლოკილია.')}
                  </div>
                )}
              </div>

              {/* Comments to give developer feedback & activity */}
              <div className="p-5 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
                  <MessageSquare className="w-4 h-4 text-[#7DD3FC]" />
                  <span>{l('Player Comments', 'Комментарии игроков', 'მოთამაშეთა კომენტარები')} ({comments.length})</span>
                </div>

                {user ? (
                  <form onSubmit={handleAddComment} className="flex gap-2">
                    <input
                      maxLength={500}
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      placeholder={l('Leave feedback or share your high score...', 'Оставьте отзыв или поделитесь рекордом...', 'დატოვეთ კომენტარი...')}
                      className="flex-1 px-3.5 py-2 text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                    />
                    <button
                      type="submit"
                      disabled={commentBusy || commentDraft.trim().length < 2}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      {l('Post', 'Отправить', 'გაგზავნა')}
                    </button>
                  </form>
                ) : (
                  <p className="text-xs text-[#94A3B8]">
                    {l('Sign in to post comments.', 'Войдите, чтобы комментировать игру.', 'შედით კომენტარისთვის.')}
                  </p>
                )}

                <div className="space-y-2.5 max-h-48 overflow-y-auto">
                  {comments.map((c) => (
                    <div key={c.id} className="p-3 rounded-xl bg-[#0E1116] border border-white/[0.06] flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[#F1F5F9]">{c.authorName}</div>
                        <p className="text-xs text-[#94A3B8] mt-0.5 break-words">{c.body}</p>
                      </div>
                      {(isAdmin || (user && user.uid === c.authorId)) && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteComment(c.id)}
                          className="text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
