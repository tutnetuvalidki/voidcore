import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Swords, Shield, Zap, RotateCcw, Trophy } from 'lucide-react';
import { ALL_NFT_GIFTS, getNftGiftById, type NftGiftDefinition } from '../data/nftGifts';
import { WOW_COPY } from '../data/wowI18n';
import {
  computeNftCombatStats,
  resolveArenaTurn,
  simulateArenaAiMove,
  type ArenaMove,
} from '../utils/wowLogic';
import type { Language, NftGiftRecord } from '../types';

interface NftArenaPanelProps {
  language: Language;
  myCollection: NftGiftRecord[];
  communityDefs?: readonly NftGiftDefinition[];
  onVictory?: () => void;
  onNotify?: (msg: string) => void;
}

function getGiftLabel(def: NftGiftDefinition, language: Language): string {
  if (language === 'ru') return def.nameRu;
  if (language === 'ka') return def.nameKa;
  return def.name;
}

export function NftArenaPanel({
  language,
  myCollection,
  communityDefs = [],
  onVictory,
  onNotify,
}: NftArenaPanelProps) {
  const wc = WOW_COPY[language];
  const hostRef = useRef<HTMLDivElement | null>(null);
  const animStateRef = useRef<{ pLunge: number; eLunge: number; shake: number; flashHex: string; flashAmt: number }>({
    pLunge: 0,
    eLunge: 0,
    shake: 0,
    flashHex: '#7DD3FC',
    flashAmt: 0,
  });

  const fighterPool = useMemo(() => {
    const owned = myCollection
      .map((r) => getNftGiftById(r.giftId, communityDefs))
      .filter((d): d is NftGiftDefinition => Boolean(d));
    const uniqueOwned = Array.from(new Map(owned.map((g) => [g.id, g])).values());
    return uniqueOwned.length > 0 ? uniqueOwned : ALL_NFT_GIFTS.slice(0, 6);
  }, [myCollection, communityDefs]);

  const [playerGiftId, setPlayerGiftId] = useState(fighterPool[0].id);
  const playerDef = useMemo(
    () => fighterPool.find((g) => g.id === playerGiftId) || fighterPool[0],
    [fighterPool, playerGiftId]
  );
  const [enemyIdx, setEnemyIdx] = useState(1);
  const enemyDef = useMemo(
    () => ALL_NFT_GIFTS[(enemyIdx * 3) % ALL_NFT_GIFTS.length],
    [enemyIdx]
  );

  const playerStats = useMemo(() => computeNftCombatStats(playerDef.rarity, playerDef.id.length), [playerDef]);
  const enemyStats = useMemo(() => computeNftCombatStats(enemyDef.rarity, enemyDef.id.length + 2), [enemyDef]);

  const [playerHp, setPlayerHp] = useState(playerStats.maxHp);
  const [enemyHp, setEnemyHp] = useState(enemyStats.maxHp);
  const [playerGuard, setPlayerGuard] = useState(false);
  const [enemyGuard, setEnemyGuard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<'active' | 'win' | 'loss'>('active');
  const [log, setLog] = useState<string[]>([]);

  const resetDuel = (nextEnemy = false) => {
    if (nextEnemy) setEnemyIdx((v) => v + 1);
    setPlayerHp(playerStats.maxHp);
    setEnemyHp(enemyStats.maxHp);
    setPlayerGuard(false);
    setEnemyGuard(false);
    setOutcome('active');
    setBusy(false);
    setLog([]);
  };

  useEffect(() => {
    setPlayerHp(playerStats.maxHp);
    setEnemyHp(enemyStats.maxHp);
    setOutcome('active');
    setPlayerGuard(false);
    setEnemyGuard(false);
    setLog([]);
  }, [playerStats.maxHp, enemyStats.maxHp]);

  // 3D WebGL duel ring
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const width = Math.max(320, host.clientWidth);
    const height = Math.max(260, host.clientHeight || 300);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E1116');
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 2.7, 7.2);
    camera.lookAt(0, 0.7, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight('#d4d4d8', 0.6));
    const key = new THREE.DirectionalLight('#ffffff', 2.1);
    key.position.set(4, 7, 6);
    scene.add(key);
    const pLight = new THREE.PointLight(playerDef.accentHex, 20, 12, 1.4);
    pLight.position.set(-2.4, 2.2, 2.0);
    scene.add(pLight);
    const eLight = new THREE.PointLight(enemyDef.accentHex, 20, 12, 1.4);
    eLight.position.set(2.4, 2.2, 2.0);
    scene.add(eLight);

    // Arena ring floor
    const floorGeo = new THREE.CylinderGeometry(3.8, 4.1, 0.25, 48);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#111520', metalness: 0.75, roughness: 0.28 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.15;
    scene.add(floor);

    const ringGeo = new THREE.TorusGeometry(3.4, 0.04, 12, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#7DD3FC' });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.02;
    scene.add(ring);

    const isPale = (hex: string) => {
      const c = new THREE.Color(hex);
      const hsl = { h: 0, s: 0, l: 0 };
      c.getHSL(hsl);
      return hsl.s < 0.2 || hsl.l > 0.85 || hsl.l < 0.15;
    };
    const pColor = isPale(playerDef.accentHex) ? '#7DD3FC' : playerDef.accentHex;
    const eColor = isPale(enemyDef.accentHex) ? '#FB7185' : enemyDef.accentHex;
    pLight.color.set(pColor);
    eLight.color.set(eColor);

    // Player & Enemy procedural 3D fighters
    const pGeo = new THREE.OctahedronGeometry(0.75, 0);
    const pMat = new THREE.MeshStandardMaterial({
      color: pColor,
      emissive: pColor,
      emissiveIntensity: 0.55,
      metalness: 0.72,
      roughness: 0.18,
    });
    const pMesh = new THREE.Mesh(pGeo, pMat);
    pMesh.position.set(-1.9, 1.1, 0);
    scene.add(pMesh);

    const pHaloGeo = new THREE.TorusGeometry(0.92, 0.035, 10, 48);
    const pHaloMat = new THREE.MeshBasicMaterial({ color: pColor });
    const pHalo = new THREE.Mesh(pHaloGeo, pHaloMat);
    pHalo.rotation.x = Math.PI / 2;
    pHalo.position.set(-1.9, 0.18, 0);
    scene.add(pHalo);

    const eGeo = new THREE.IcosahedronGeometry(0.72, 0);
    const eMat = new THREE.MeshStandardMaterial({
      color: eColor,
      emissive: eColor,
      emissiveIntensity: 0.55,
      metalness: 0.72,
      roughness: 0.18,
    });
    const eMesh = new THREE.Mesh(eGeo, eMat);
    eMesh.position.set(1.9, 1.1, 0);
    scene.add(eMesh);

    const eHaloGeo = new THREE.TorusGeometry(0.92, 0.035, 10, 48);
    const eHaloMat = new THREE.MeshBasicMaterial({ color: eColor });
    const eHalo = new THREE.Mesh(eHaloGeo, eHaloMat);
    eHalo.rotation.x = Math.PI / 2;
    eHalo.position.set(1.9, 0.18, 0);
    scene.add(eHalo);

    const onResize = () => {
      if (!host) return;
      const w = Math.max(320, host.clientWidth);
      const h = Math.max(260, host.clientHeight || 300);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const start = performance.now();
    let rafId = 0;
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const t = (now - start) * 0.001;
      const st = animStateRef.current;
      st.pLunge *= 0.86;
      st.eLunge *= 0.86;
      st.shake *= 0.85;
      st.flashAmt *= 0.88;

      pMesh.position.x = -1.9 + st.pLunge * 2.1;
      pMesh.position.y = 1.1 + Math.sin(t * 2.4) * 0.14;
      pMesh.rotation.y = t * 1.1;
      pHalo.position.x = pMesh.position.x;

      eMesh.position.x = 1.9 - st.eLunge * 2.1;
      eMesh.position.y = 1.1 + Math.cos(t * 2.4) * 0.14;
      eMesh.rotation.y = -t * 1.1;
      eHalo.position.x = eMesh.position.x;

      ringMat.color.set(st.flashAmt > 0.15 ? st.flashHex : '#7DD3FC');
      camera.position.x = (Math.random() - 0.5) * st.shake * 0.35;
      camera.position.y = 2.7 + (Math.random() - 0.5) * st.shake * 0.2;
      camera.lookAt(0, 0.85, 0);

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      pHaloGeo.dispose();
      pHaloMat.dispose();
      eGeo.dispose();
      eMat.dispose();
      eHaloGeo.dispose();
      eHaloMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [playerDef, enemyDef]);

  const handleMove = (move: ArenaMove) => {
    if (busy || outcome !== 'active') return;
    setBusy(true);

    const pTurn = resolveArenaTurn({
      attackerStats: playerStats,
      defenderStats: enemyStats,
      move,
      defenderGuarding: enemyGuard,
      roll: Math.random(),
    });
    const nextEnemyHp = Math.max(0, enemyHp - pTurn.damage);
    const nextPlayerHpAfterHeal = Math.min(playerStats.maxHp, playerHp + pTurn.healed);
    setPlayerGuard(move === 'guard');
    setEnemyHp(nextEnemyHp);
    setPlayerHp(nextPlayerHpAfterHeal);

    if (move === 'guard') {
      animStateRef.current.flashHex = '#06B6D4';
      animStateRef.current.flashAmt = 0.8;
    } else {
      animStateRef.current.pLunge = 1.0;
      animStateRef.current.shake = pTurn.isCrit ? 1.2 : 0.65;
      animStateRef.current.flashHex = pTurn.isCrit ? '#F59E0B' : playerDef.accentHex;
      animStateRef.current.flashAmt = 1.0;
    }

    const pLine =
      move === 'guard'
        ? `${getGiftLabel(playerDef, language)} → +${pTurn.healed} HP (Shield)`
        : `${getGiftLabel(playerDef, language)} ${move.toUpperCase()} → -${pTurn.damage}${pTurn.isCrit ? ' CRIT!' : ''}${pTurn.blocked ? ' (blocked)' : ''}`;

    if (nextEnemyHp <= 0) {
      setLog((prev) => [pLine, wc.arenaVictory, ...prev].slice(0, 6));
      setOutcome('win');
      setBusy(false);
      onVictory?.();
      onNotify?.(wc.arenaVictory);
      return;
    }

    window.setTimeout(() => {
      const aiMove = simulateArenaAiMove(nextEnemyHp / enemyStats.maxHp, move === 'guard', Math.random());
      const eTurn = resolveArenaTurn({
        attackerStats: enemyStats,
        defenderStats: playerStats,
        move: aiMove,
        defenderGuarding: move === 'guard',
        roll: Math.random(),
      });
      setEnemyGuard(aiMove === 'guard');
      const finalPlayerHp = Math.max(0, nextPlayerHpAfterHeal - eTurn.damage);
      const finalEnemyHp = Math.min(enemyStats.maxHp, nextEnemyHp + eTurn.healed);
      setPlayerHp(finalPlayerHp);
      setEnemyHp(finalEnemyHp);

      if (aiMove !== 'guard') {
        animStateRef.current.eLunge = 1.0;
        animStateRef.current.shake = eTurn.isCrit ? 1.0 : 0.55;
      }

      const eLine =
        aiMove === 'guard'
          ? `${getGiftLabel(enemyDef, language)} → +${eTurn.healed} HP (Shield)`
          : `${getGiftLabel(enemyDef, language)} ${aiMove.toUpperCase()} → -${eTurn.damage}${eTurn.isCrit ? ' CRIT!' : ''}${eTurn.blocked ? ' (blocked)' : ''}`;

      if (finalPlayerHp <= 0) {
        setLog((prev) => [wc.arenaDefeat, eLine, pLine, ...prev].slice(0, 6));
        setOutcome('loss');
      } else {
        setLog((prev) => [eLine, pLine, ...prev].slice(0, 6));
      }
      setBusy(false);
    }, 450);
  };

  return (
    <div className="space-y-5">
      <div className="vc-surface rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#F1F5F9] inline-flex items-center gap-2">
            <Swords className="w-5 h-5 text-[#7DD3FC]" />
            <span>{wc.arenaTitle}</span>
          </h3>
          <p className="text-xs text-[#94A3B8] mt-1">{wc.arenaSubtitle}</p>
        </div>

        <select
          aria-label={wc.arenaSelectFighter}
          value={playerGiftId}
          onChange={(e) => setPlayerGiftId(e.target.value)}
          className="px-3 py-2 text-xs bg-[#0E1116] border border-white/[0.12] rounded-lg text-[#F1F5F9]"
        >
          {fighterPool.map((g) => (
            <option key={g.id} value={g.id}>
              {getGiftLabel(g, language)} ({g.rarity})
            </option>
          ))}
        </select>
      </div>

      <div className="vc-surface rounded-2xl overflow-hidden border border-white/[0.1]">
        {/* HP HUD */}
        <div className="grid grid-cols-2 gap-4 p-4 bg-[#131821] border-b border-white/[0.06]">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-[#F1F5F9] truncate">{getGiftLabel(playerDef, language)}</span>
              <span className="font-mono text-emerald-300 tabular-nums">{playerHp}/{playerStats.maxHp}</span>
            </div>
            <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full transition-all bg-gradient-to-r from-emerald-500 to-cyan-400"
                style={{ width: `${Math.round((playerHp / playerStats.maxHp) * 100)}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-[#F1F5F9] truncate">{getGiftLabel(enemyDef, language)}</span>
              <span className="font-mono text-rose-300 tabular-nums">{enemyHp}/{enemyStats.maxHp}</span>
            </div>
            <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full transition-all bg-gradient-to-r from-rose-500 to-amber-400"
                style={{ width: `${Math.round((enemyHp / enemyStats.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div ref={hostRef} className="w-full h-[290px] bg-[#0E1116]" />

        {/* Controls */}
        <div className="p-4 bg-[#131821] border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
          {outcome === 'active' ? (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleMove('strike')}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>{wc.arenaMoveStrike}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleMove('pulse')}
                className="px-4 py-2 text-xs font-medium text-amber-100 bg-amber-500/20 border border-amber-400/40 hover:bg-amber-500/30 rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{wc.arenaMovePulse}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleMove('guard')}
                className="px-4 py-2 text-xs font-medium text-cyan-100 bg-cyan-500/20 border border-cyan-400/40 hover:bg-cyan-500/30 rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{wc.arenaMoveGuard}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${outcome === 'win' ? 'text-emerald-300' : 'text-[#7DD3FC]'}`}>
                <Trophy className="w-4 h-4" />
                {outcome === 'win' ? wc.arenaVictory : wc.arenaDefeat}
              </span>
              <button
                type="button"
                onClick={() => resetDuel(true)}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{wc.arenaRematch}</span>
              </button>
            </div>
          )}

          <div className="text-[11px] font-mono text-[#94A3B8]">
            ATK {playerStats.attack} · DEF {playerStats.defense} · CRIT {Math.round(playerStats.critChance * 100)}%
          </div>
        </div>

        {log.length > 0 && (
          <div className="px-4 py-3 bg-[#0E1116] border-t border-white/[0.06] space-y-1 font-mono text-[11px] text-[#94A3B8]">
            {log.map((line, i) => (
              <div key={i} className={i === 0 ? 'text-[#F1F5F9]' : ''}>{line}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
