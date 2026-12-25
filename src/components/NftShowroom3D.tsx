import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Save, RotateCcw } from 'lucide-react';
import { ALL_NFT_GIFTS, type NftGiftDefinition } from '../data/nftGifts';
import { GROWTH_COPY } from '../data/growthI18n';
import {
  SHOWROOM_LIGHTING_OPTIONS,
  SHOWROOM_MOOD_OPTIONS,
  SHOWROOM_PODIUM_OPTIONS,
  sanitizeShowroomIds,
  type ShowroomLightingPreset,
  type ShowroomMoodPreset,
  type ShowroomPodiumFinish,
} from '../utils/growthLogic';
import { detectSoftwareGl, createPacedScheduler } from '../three/glEnv';
import { resolveNft3DArchetype } from '../three/nftArchetypes';
import { buildNft3DModel, type NftModelRig } from '../three/nftModels';
import type { Language, NftGiftRecord } from '../types';

interface NftShowroom3DProps {
  language: Language;
  ownedGifts: NftGiftRecord[];
  communityDefs?: readonly NftGiftDefinition[];
  initialShelfIds?: string[];
  initialLighting?: string;
  initialPodium?: string;
  initialMood?: string;
  editable?: boolean;
  onSave?: (args: {
    shelfNftIds: string[];
    lighting: ShowroomLightingPreset;
    podium: ShowroomPodiumFinish;
    mood: ShowroomMoodPreset;
  }) => Promise<void>;
  onNotify?: (msg: string) => void;
}

const PEDESTAL_SLOTS = [
  { x: -3.55, z: 0.95, rotY: 0.36 },
  { x: -2.18, z: -0.2, rotY: 0.2 },
  { x: -0.74, z: -0.82, rotY: 0.08 },
  { x: 0.74, z: -0.82, rotY: -0.08 },
  { x: 2.18, z: -0.2, rotY: -0.2 },
  { x: 3.55, z: 0.95, rotY: -0.36 },
];

const RARITY_GLOW: Record<string, number> = {
  Common: 0x9aa4b8,
  Rare: 0x38bdf8,
  Epic: 0xa78bfa,
  Legendary: 0xfbbf24,
  Mythic: 0xe50925,
};

function coerceLighting(v?: string): ShowroomLightingPreset {
  return SHOWROOM_LIGHTING_OPTIONS.some((o) => o.id === v)
    ? (v as ShowroomLightingPreset)
    : 'crimson';
}

function coercePodium(v?: string): ShowroomPodiumFinish {
  return SHOWROOM_PODIUM_OPTIONS.some((o) => o.id === v)
    ? (v as ShowroomPodiumFinish)
    : 'obsidian';
}

function coerceMood(v?: string): ShowroomMoodPreset {
  return SHOWROOM_MOOD_OPTIONS.some((o) => o.id === v)
    ? (v as ShowroomMoodPreset)
    : 'vault';
}

function getGiftLabel(def: NftGiftDefinition, lang: Language): string {
  if (lang === 'ru' && def.nameRu) return def.nameRu;
  if (lang === 'ka' && def.nameKa) return def.nameKa;
  return def.name;
}

export function NftShowroom3D({
  language,
  ownedGifts,
  communityDefs = [],
  initialShelfIds = [],
  initialLighting,
  initialPodium,
  initialMood,
  editable = false,
  onSave,
  onNotify,
}: NftShowroom3DProps) {
  const c = GROWTH_COPY[language];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const [lighting, setLighting] = useState<ShowroomLightingPreset>(() => coerceLighting(initialLighting));
  const [podium, setPodium] = useState<ShowroomPodiumFinish>(() => coercePodium(initialPodium));
  const [mood, setMood] = useState<ShowroomMoodPreset>(() => coerceMood(initialMood));
  const [selectedIds, setSelectedIds] = useState<string[]>(() => sanitizeShowroomIds(initialShelfIds, 6));
  const [saving, setSaving] = useState(false);

  const defMap = useMemo(() => {
    const map = new Map<string, NftGiftDefinition>();
    for (const def of [...ALL_NFT_GIFTS, ...communityDefs]) {
      map.set(def.id, def);
    }
    return map;
  }, [communityDefs]);

  const uniqueOwnedDefs = useMemo(() => {
    const seen = new Set<string>();
    const list: NftGiftDefinition[] = [];
    for (const g of ownedGifts) {
      if (seen.has(g.giftId)) continue;
      seen.add(g.giftId);
      const found = defMap.get(g.giftId);
      if (found) list.push(found);
    }
    return list;
  }, [ownedGifts, defMap]);

  // If the user has not chosen any pedestal NFTs yet, show owned (or a 6-item showcase preview for guests)
  const isDemoPreview = selectedIds.length === 0 && uniqueOwnedDefs.length === 0;
  const activeDefs = useMemo(() => {
    const picked = selectedIds
      .map((id) => defMap.get(id))
      .filter((d): d is NftGiftDefinition => Boolean(d));
    if (picked.length > 0) return picked.slice(0, 6);
    if (uniqueOwnedDefs.length > 0) return uniqueOwnedDefs.slice(0, 6);
    return ALL_NFT_GIFTS.slice(0, 6);
  }, [selectedIds, defMap, uniqueOwnedDefs]);

  const activeDefsKey = activeDefs.map((d) => d.id).join('|');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSw = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const moodOpt = SHOWROOM_MOOD_OPTIONS.find((o) => o.id === mood) || SHOWROOM_MOOD_OPTIONS[0];
    const lightOpt = SHOWROOM_LIGHTING_OPTIONS.find((o) => o.id === lighting) || SHOWROOM_LIGHTING_OPTIONS[0];
    const podiumOpt = SHOWROOM_PODIUM_OPTIONS.find((o) => o.id === podium) || SHOWROOM_PODIUM_OPTIONS[0];

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(moodOpt.bgHex);
    scene.fog = new THREE.FogExp2(moodOpt.fogHex, moodOpt.fogDensity);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(0, 3.1, 8.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSw;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.05, -0.15);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.2;
    controls.maxDistance = 14.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.update();
    controlsRef.current = controls;

    // Warm/cool 3-point gallery rig
    const hemi = new THREE.HemisphereLight(lightOpt.hemiSky, 0x0b0e14, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(lightOpt.keyHex, 2.5);
    keyLight.position.set(5.5, 8.5, 6.2);
    if (!isSw) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.03;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 24;
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(lightOpt.rimHex, 1.85);
    rimLight.position.set(-5.8, 4.6, -5.2);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(lightOpt.fillHex, 10, 18, 2);
    fillLight.position.set(0, 4.2, 4.0);
    scene.add(fillLight);

    // Showroom Floor + Gallery Wall Arc
    const floorGeo = new THREE.CircleGeometry(14, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: moodOpt.floorHex,
      metalness: 0.48,
      roughness: 0.34,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = !isSw;
    scene.add(floor);

    const backArcGeo = new THREE.CylinderGeometry(11.5, 11.5, 9.0, 64, 1, true);
    const backArcMat = new THREE.MeshStandardMaterial({
      color: moodOpt.bgHex,
      metalness: 0.15,
      roughness: 0.92,
      side: THREE.BackSide,
    });
    const backArc = new THREE.Mesh(backArcGeo, backArcMat);
    backArc.position.y = 4.4;
    scene.add(backArc);

    // Subtle floor ring accent
    const floorRingGeo = new THREE.RingGeometry(4.65, 4.72, 64);
    const floorRingMat = new THREE.MeshBasicMaterial({
      color: lightOpt.rimHex,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    });
    const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.006;
    scene.add(floorRing);

    // Pedestal Material (shared across all 6 pedestals)
    const podiumMat = new THREE.MeshPhysicalMaterial({
      color: podiumOpt.color,
      metalness: podiumOpt.metalness,
      roughness: podiumOpt.roughness,
      clearcoat: podium === 'marble' ? 0.55 : 0.32,
      clearcoatRoughness: 0.2,
    });

    const baseGeo = new THREE.CylinderGeometry(0.66, 0.76, 0.22, 32);
    const colGeo = new THREE.CylinderGeometry(0.48, 0.56, 0.72, 32);
    const capGeo = new THREE.CylinderGeometry(0.62, 0.58, 0.1, 32);
    const ringGeo = new THREE.TorusGeometry(0.61, 0.018, 12, 48);

    const rigs: Array<{ rig: NftModelRig; phase: number; baseY: number }> = [];
    const ringMats: THREE.MeshBasicMaterial[] = [];

    PEDESTAL_SLOTS.forEach((slot, idx) => {
      const pedGroup = new THREE.Group();
      pedGroup.position.set(slot.x, 0, slot.z);
      pedGroup.rotation.y = slot.rotY;

      const base = new THREE.Mesh(baseGeo, podiumMat);
      base.position.y = 0.11;
      base.receiveShadow = !isSw;
      base.castShadow = !isSw;
      pedGroup.add(base);

      const col = new THREE.Mesh(colGeo, podiumMat);
      col.position.y = 0.58;
      col.castShadow = !isSw;
      col.receiveShadow = !isSw;
      pedGroup.add(col);

      const cap = new THREE.Mesh(capGeo, podiumMat);
      cap.position.y = 0.99;
      cap.receiveShadow = !isSw;
      cap.castShadow = !isSw;
      pedGroup.add(cap);

      const def = activeDefs[idx];
      const glowColor = def ? RARITY_GLOW[def.rarity] || lightOpt.rimHex : 0x334155;
      const rMat = new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity: def ? 0.9 : 0.25,
      });
      ringMats.push(rMat);

      const ring = new THREE.Mesh(ringGeo, rMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.045;
      pedGroup.add(ring);

      if (def) {
        const archetype = resolveNft3DArchetype(def);
        const rig = buildNft3DModel({
          archetype,
          accentHex: def.accentHex || '#7DD3FC',
          rarity: def.rarity,
          castShadow: !isSw,
          isSoftwareGl: isSw,
          includePodium: false,
        });
        rig.group.scale.setScalar(0.68);
        const baseY = 1.04;
        rig.group.position.y = baseY;
        pedGroup.add(rig.group);
        rigs.push({ rig, phase: idx * 0.85, baseY });
      }

      scene.add(pedGroup);
    });

    const scheduler = isSw ? createPacedScheduler(renderer) : null;
    let rafId = 0;
    let disposed = false;
    const startMs = performance.now();

    const renderFrame = () => {
      if (disposed) return;
      const t = (performance.now() - startMs) * 0.001;
      for (const item of rigs) {
        item.rig.update(t + item.phase, 0);
        item.rig.group.rotation.y = Math.sin(t * 0.45 + item.phase) * 0.45;
        item.rig.group.position.y = item.baseY + Math.sin(t * 1.15 + item.phase) * 0.035;
      }
      controls.update();
      renderer.render(scene, camera);

      if (scheduler) {
        scheduler.afterDraw(() => {
          if (!disposed) {
            scheduler.setFrameId(requestAnimationFrame(renderFrame));
          }
        });
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      if (rafId) cancelAnimationFrame(rafId);
      scheduler?.cancel();
      controls.dispose();
      for (const item of rigs) item.rig.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      backArcGeo.dispose();
      backArcMat.dispose();
      floorRingGeo.dispose();
      floorRingMat.dispose();
      baseGeo.dispose();
      colGeo.dispose();
      capGeo.dispose();
      ringGeo.dispose();
      podiumMat.dispose();
      ringMats.forEach((m) => m.dispose());
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // activeDefsKey captures the selected NFT IDs cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lighting, podium, mood, activeDefsKey]);

  const toggleSlot = (giftId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(giftId)) return prev.filter((id) => id !== giftId);
      if (prev.length >= 6) return prev;
      return [...prev, giftId];
    });
  };

  const handleResetCam = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 3.1, 8.6);
      controlsRef.current.target.set(0, 1.05, -0.15);
      controlsRef.current.update();
    }
  };

  const handleSave = async () => {
    if (!onSave) return;
    setSaving(true);
    try {
      await onSave({
        shelfNftIds: sanitizeShowroomIds(selectedIds, 6),
        lighting,
        podium,
        mood,
      });
      onNotify?.(c.showroomSaved);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="vc-surface rounded-2xl overflow-hidden border border-white/[0.1]">
        <div className="relative h-[400px] md:h-[460px] w-full bg-[#0E1116]">
          {/* Isolated WebGL mount container with zero backdrop-filter overlays */}
          <div ref={mountRef} className="w-full h-full" />
          <div className="pointer-events-none absolute top-3 left-4 right-4 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-md bg-[#0E1116]/90 border border-white/[0.1] text-[11px] font-mono text-[#E6E9F0]">
              {activeDefs.length} / 6 {c.showroomSlots}
              {isDemoPreview ? (language === 'ru' ? ' · Демо' : language === 'ka' ? ' · დემო' : ' · Preview') : ''}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#0E1116]/90 border border-white/[0.1] text-[11px] text-[#94A3B8]">
              {c.showroomDragHint}
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetCam}
            aria-label="Reset camera"
            className="absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg bg-[#0E1116]/90 border border-white/[0.12] text-xs text-[#E6E9F0] hover:border-white/30 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5 space-y-4 bg-[#0B0D13] border-t border-white/[0.08]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">{c.showroomTitle}</h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">{c.showroomSubtitle}</p>
            </div>
            {editable && onSave && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 self-start md:self-auto"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{c.showroomSave}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <div className="text-[11px] font-medium text-[#94A3B8] uppercase tracking-wider">{c.showroomLighting}</div>
              <div className="flex flex-wrap gap-1.5">
                {SHOWROOM_LIGHTING_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLighting(opt.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      lighting === opt.id
                        ? 'bg-[#151922] border-[#7DD3FC]/70 text-[#F1F5F9]'
                        : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: opt.swatch }} />
                    <span className="capitalize">{opt.id}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-medium text-[#94A3B8] uppercase tracking-wider">{c.showroomPodium}</div>
              <div className="flex flex-wrap gap-1.5">
                {SHOWROOM_PODIUM_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPodium(opt.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      podium === opt.id
                        ? 'bg-[#151922] border-[#7DD3FC]/70 text-[#F1F5F9]'
                        : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full border border-white/20" style={{ backgroundColor: opt.swatch }} />
                    <span className="capitalize">{opt.id}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-medium text-[#94A3B8] uppercase tracking-wider">{c.showroomMood}</div>
              <div className="flex flex-wrap gap-1.5">
                {SHOWROOM_MOOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMood(opt.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      mood === opt.id
                        ? 'bg-[#151922] border-[#7DD3FC]/70 text-[#F1F5F9]'
                        : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full border border-white/20" style={{ backgroundColor: opt.swatch }} />
                    <span className="capitalize">{opt.id}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {editable && (
            <div className="pt-2 border-t border-white/[0.06] space-y-2">
              <div className="text-[11px] font-medium text-[#94A3B8] uppercase tracking-wider">
                {c.showroomSlots} ({selectedIds.length}/6)
              </div>
              {uniqueOwnedDefs.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">{c.showroomEmptyHint}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {uniqueOwnedDefs.map((def) => {
                    const active = selectedIds.includes(def.id);
                    const disabled = !active && selectedIds.length >= 6;
                    return (
                      <button
                        key={def.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleSlot(def.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer transition-colors disabled:opacity-40 ${
                          active
                            ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/60 text-[#F1F5F9]'
                            : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {getGiftLabel(def, language)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
