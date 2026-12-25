import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Hexagon, Cpu, Shield, Flame, Terminal, Gem, Crown, Zap } from 'lucide-react';
import type { Language, MiniGameId } from '../types';

const SNAKE_BEST_KEY = 'vc_snake_best_v1';
const REFLEX_BEST_KEY = 'vc_reflex_best_v1';
const MEMORY_BEST_KEY = 'vc_memory_best_v1';

// ---------------- 1. VOID SNAKE ----------------
export function VoidSnakeGame({
  language,
  onScore,
}: {
  language: Language;
  onScore?: (gameId: MiniGameId, score: number) => void;
}) {
  const GRID = 16;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(SNAKE_BEST_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const dirRef = useRef<{ x: number; y: number }>({ x: 1, y: 0 });
  const nextDirRef = useRef<{ x: number; y: number }>({ x: 1, y: 0 });
  const snakeRef = useRef<Array<{ x: number; y: number }>>([
    { x: 5, y: 8 },
    { x: 4, y: 8 },
    { x: 3, y: 8 },
  ]);
  const foodRef = useRef<{ x: number; y: number }>({ x: 11, y: 8 });
  const scoreRef = useRef(0);

  const l = (en: string, ru: string, ka: string) =>
    language === 'ru' ? ru : language === 'ka' ? ka : en;

  const spawnFood = (snake: Array<{ x: number; y: number }>) => {
    for (let i = 0; i < 64; i++) {
      const fx = Math.floor(Math.random() * GRID);
      const fy = Math.floor(Math.random() * GRID);
      if (!snake.some((s) => s.x === fx && s.y === fy)) {
        return { x: fx, y: fy };
      }
    }
    return { x: 0, y: 0 };
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const cell = size / GRID;

    ctx.fillStyle = '#0E1116';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cell);
      ctx.lineTo(size, i * cell);
      ctx.stroke();
    }

    const food = foodRef.current;
    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.arc(food.x * cell + cell / 2, food.y * cell + cell / 2, cell * 0.34, 0, Math.PI * 2);
    ctx.fill();

    snakeRef.current.forEach((seg, idx) => {
      ctx.fillStyle = idx === 0 ? '#F1F5F9' : idx % 2 === 0 ? '#791D2A' : '#A92231';
      ctx.fillRect(seg.x * cell + 2, seg.y * cell + 2, cell - 4, cell - 4);
    });
  };

  const resetAndStart = () => {
    snakeRef.current = [
      { x: 5, y: 8 },
      { x: 4, y: 8 },
      { x: 3, y: 8 },
    ];
    dirRef.current = { x: 1, y: 0 };
    nextDirRef.current = { x: 1, y: 0 };
    foodRef.current = spawnFood(snakeRef.current);
    scoreRef.current = 0;
    setScore(0);
    setGameOver(false);
    setRunning(true);
    draw();
  };

  const setDirection = (nx: number, ny: number) => {
    const cur = dirRef.current;
    if (cur.x + nx === 0 && cur.y + ny === 0) return;
    nextDirRef.current = { x: nx, y: ny };
  };

  useEffect(() => {
    draw();
  }, []);

  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') { e.preventDefault(); setDirection(0, -1); }
      if (k === 'arrowdown' || k === 's') { e.preventDefault(); setDirection(0, 1); }
      if (k === 'arrowleft' || k === 'a') { e.preventDefault(); setDirection(-1, 0); }
      if (k === 'arrowright' || k === 'd') { e.preventDefault(); setDirection(1, 0); }
    };
    window.addEventListener('keydown', onKey);
    const id = window.setInterval(() => {
      dirRef.current = nextDirRef.current;
      const head = snakeRef.current[0];
      const next = { x: head.x + dirRef.current.x, y: head.y + dirRef.current.y };
      const hitWall = next.x < 0 || next.x >= GRID || next.y < 0 || next.y >= GRID;
      const hitSelf = snakeRef.current.some((s) => s.x === next.x && s.y === next.y);
      if (hitWall || hitSelf) {
        setRunning(false);
        setGameOver(true);
        if (scoreRef.current > 0) onScore?.('snake', scoreRef.current);
        return;
      }
      const grown = [next, ...snakeRef.current];
      if (next.x === foodRef.current.x && next.y === foodRef.current.y) {
        scoreRef.current += 10;
        setScore(scoreRef.current);
        if (scoreRef.current > best) {
          setBest(scoreRef.current);
          try {
            localStorage.setItem(SNAKE_BEST_KEY, String(scoreRef.current));
          } catch {
            // Ignore
          }
        }
        foodRef.current = spawnFood(grown);
      } else {
        grown.pop();
      }
      snakeRef.current = grown;
      draw();
    }, 135);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearInterval(id);
    };
  }, [running, best]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-6 text-xs font-mono">
        <span className="text-[#F1F5F9]">
          {l('Score', 'Счёт', 'ქულა')}: <strong className="text-[#7DD3FC]">{score}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
          <Trophy className="w-3.5 h-3.5 text-amber-400" />
          {l('Best', 'Рекорд', 'რეკორდი')}: <strong className="text-[#F1F5F9]">{best}</strong>
        </span>
      </div>

      <div className="relative rounded-2xl border border-white/[0.12] overflow-hidden shadow-xl">
        <canvas ref={canvasRef} width={352} height={352} className="block w-[300px] h-[300px] sm:w-[352px] sm:h-[352px]" />
        {(!running) && (
          <div className="absolute inset-0 bg-[#0E1116]/75 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-4 text-center">
            {gameOver && (
              <div className="font-display text-lg font-semibold text-[#7DD3FC]">
                {l(`Game Over — ${score}`, `Конец игры — ${score}`, `დასრულდა — ${score}`)}
              </div>
            )}
            <button
              type="button"
              onClick={resetAndStart}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              {gameOver ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{gameOver ? l('Play Again', 'Ещё раз', 'თავიდან') : l('Start Game', 'Начать игру', 'დაწყება')}</span>
            </button>
            <p className="text-[11px] text-[#94A3B8]">WASD / {l('Arrow keys', 'Стрелки', 'ისრები')}</p>
          </div>
        )}
      </div>

      {/* Touch controls */}
      <div className="grid grid-cols-3 gap-1.5 sm:hidden">
        <div />
        <button type="button" onClick={() => setDirection(0, -1)} className="p-2.5 rounded-lg bg-[#151922] border border-white/[0.1]"><ArrowUp className="w-4 h-4" /></button>
        <div />
        <button type="button" onClick={() => setDirection(-1, 0)} className="p-2.5 rounded-lg bg-[#151922] border border-white/[0.1]"><ArrowLeft className="w-4 h-4" /></button>
        <button type="button" onClick={() => setDirection(0, 1)} className="p-2.5 rounded-lg bg-[#151922] border border-white/[0.1]"><ArrowDown className="w-4 h-4" /></button>
        <button type="button" onClick={() => setDirection(1, 0)} className="p-2.5 rounded-lg bg-[#151922] border border-white/[0.1]"><ArrowRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

// ---------------- 2. PULSE REFLEX ----------------
export function PulseReflexGame({
  language,
  onScore,
}: {
  language: Language;
  onScore?: (gameId: MiniGameId, score: number) => void;
}) {
  const CELLS = 16;
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(20);
  const [targetIdx, setTargetIdx] = useState<number>(5);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(REFLEX_BEST_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const l = (en: string, ru: string, ka: string) =>
    language === 'ru' ? ru : language === 'ka' ? ka : en;

  const start = () => {
    setHits(0);
    setMisses(0);
    setTimeLeft(20);
    setTargetIdx(Math.floor(Math.random() * CELLS));
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setRunning(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const reportedRef = useRef(false);
  useEffect(() => {
    if (running) {
      reportedRef.current = false;
      return;
    }
    if (timeLeft === 0 && hits > 0) {
      if (hits > best) {
        setBest(hits);
        try {
          localStorage.setItem(REFLEX_BEST_KEY, String(hits));
        } catch {
          // Ignore
        }
      }
      if (!reportedRef.current) {
        reportedRef.current = true;
        onScore?.('reflex', hits);
      }
    }
  }, [running, timeLeft, hits, best, onScore]);

  const handleTap = (idx: number) => {
    if (!running) return;
    if (idx === targetIdx) {
      setHits((h) => h + 1);
      let next = Math.floor(Math.random() * CELLS);
      if (next === targetIdx) next = (next + 3) % CELLS;
      setTargetIdx(next);
    } else {
      setMisses((m) => m + 1);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-mono">
        <span className="text-[#F1F5F9]">{l('Time', 'Время', 'დრო')}: <strong>{timeLeft}s</strong></span>
        <span className="text-emerald-400">{l('Hits', 'Попадания', 'ზუსტი')}: <strong>{hits}</strong></span>
        <span className="text-[#94A3B8]">{l('Misses', 'Промахи', 'აცილება')}: <strong>{misses}</strong></span>
        <span className="inline-flex items-center gap-1 text-[#94A3B8]">
          <Trophy className="w-3.5 h-3.5 text-amber-400" />
          <strong className="text-[#F1F5F9]">{best}</strong>
        </span>
      </div>

      <div className="relative grid grid-cols-4 gap-2.5 p-3 rounded-2xl border border-white/[0.12] bg-[#0E1116] w-[300px] sm:w-[340px]">
        {Array.from({ length: CELLS }).map((_, idx) => {
          const active = running && idx === targetIdx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTap(idx)}
              className={`h-14 sm:h-16 rounded-xl border transition-all cursor-pointer ${
                active
                  ? 'bg-[#0284C7] border-[#7DD3FC] shadow-[0_0_24px_rgba(125, 211, 252,0.55)] scale-[0.98]'
                  : 'bg-[#101218] border-white/[0.06] hover:border-white/20'
              }`}
              aria-label={`Target ${idx + 1}`}
            />
          );
        })}

        {!running && (
          <div className="absolute inset-0 bg-[#0E1116]/75 backdrop-blur-[2px] rounded-2xl flex flex-col items-center justify-center gap-3 p-4 text-center">
            {timeLeft === 0 && (
              <div className="font-display text-lg font-semibold text-[#F1F5F9]">
                {l(`Score: ${hits} hits`, `Результат: ${hits} попаданий`, `შედეგი: ${hits}`)}
              </div>
            )}
            <button
              type="button"
              onClick={start}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>{timeLeft === 0 ? l('Play Again', 'Ещё раз', 'თავიდან') : l('Start 20s Drill', 'Старт (20 сек)', 'დაწყება (20წმ)')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- 3. HEX MEMORY MATRIX ----------------
const MEMORY_ICONS = [Hexagon, Cpu, Shield, Flame, Terminal, Gem, Crown, Zap];

function buildDeck(): number[] {
  const deck = [...Array(8).keys(), ...Array(8).keys()];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function HexMemoryGame({
  language,
  onScore,
}: {
  language: Language;
  onScore?: (gameId: MiniGameId, score: number) => void;
}) {
  const [deck, setDeck] = useState<number[]>(() => buildDeck());
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [bestMoves, setBestMoves] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(MEMORY_BEST_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const l = (en: string, ru: string, ka: string) =>
    language === 'ru' ? ru : language === 'ka' ? ka : en;

  const won = matched.length === 16;

  const reportedWinRef = useRef(false);
  useEffect(() => {
    if (!won) {
      reportedWinRef.current = false;
      return;
    }
    if (bestMoves === 0 || moves < bestMoves) {
      setBestMoves(moves);
      try {
        localStorage.setItem(MEMORY_BEST_KEY, String(moves));
      } catch {
        // Ignore
      }
    }
    if (moves > 0 && !reportedWinRef.current) {
      reportedWinRef.current = true;
      onScore?.('memory', moves);
    }
  }, [won, moves, bestMoves, onScore]);

  const restart = () => {
    setDeck(buildDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
  };

  const handleCard = (idx: number) => {
    if (flipped.length === 2 || flipped.includes(idx) || matched.includes(idx)) return;
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);
    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;
      if (deck[a] === deck[b]) {
        setMatched((prev) => [...prev, a, b]);
        setFlipped([]);
      } else {
        window.setTimeout(() => setFlipped([]), 600);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-5 text-xs font-mono">
        <span className="text-[#F1F5F9]">{l('Moves', 'Ходов', 'სვლა')}: <strong>{moves}</strong></span>
        <span className="text-emerald-400">{l('Pairs', 'Пар', 'წყვილი')}: <strong>{matched.length / 2}/8</strong></span>
        <span className="inline-flex items-center gap-1 text-[#94A3B8]">
          <Trophy className="w-3.5 h-3.5 text-amber-400" />
          <strong className="text-[#F1F5F9]">{bestMoves || '—'}</strong>
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2.5 p-3 rounded-2xl border border-white/[0.12] bg-[#0E1116] w-[300px] sm:w-[340px]">
        {deck.map((pairId, idx) => {
          const isOpen = flipped.includes(idx) || matched.includes(idx);
          const isMatched = matched.includes(idx);
          const Icon = MEMORY_ICONS[pairId];
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleCard(idx)}
              className={`h-14 sm:h-16 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                isMatched
                  ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300'
                  : isOpen
                    ? 'bg-[#1a1317] border-[#7DD3FC]/60 text-[#F1F5F9]'
                    : 'bg-[#101218] border-white/[0.08] hover:border-white/25 text-transparent'
              }`}
              aria-label={`Memory tile ${idx + 1}`}
            >
              {isOpen ? <Icon className="w-6 h-6" /> : <span className="w-2 h-2 rounded-full bg-white/15" />}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        {won && (
          <span className="text-xs font-medium text-emerald-400">
            {l(`Solved in ${moves} moves`, `Пройдено за ${moves} ходов`, `დასრულდა ${moves} სვლაში`)}
          </span>
        )}
        <button
          type="button"
          onClick={restart}
          className="px-4 py-2 text-xs font-medium bg-[#151922] border border-white/[0.1] text-[#F1F5F9] hover:border-white/25 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{l('Shuffle', 'Заново', 'თავიდან')}</span>
        </button>
      </div>
    </div>
  );
}
