import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { X, RotateCcw, Pause, Play, Layers } from 'lucide-react';
import { createPacedScheduler, detectSoftwareGl } from '../three/glEnv';
import { resolveNft3DArchetype } from '../three/nftArchetypes';
import { buildNft3DModel } from '../three/nftModels';
import {
  NFT_RARITY_META,
  getLocalizedThemeLabel,
  type NftGiftDefinition,
} from '../data/nftGifts';
import { getLocalizedGiftDesc, getLocalizedGiftName, getLocalizedRarity } from './NftGiftsPanel';
import type { Language } from '../types';

interface Nft3DViewerModalProps {
  gift: NftGiftDefinition | null;
  language: Language;
  onClose: () => void;
}

const _camGoal = new THREE.Vector3(2.8, 2.2, 3.6);
const _lookGoal = new THREE.Vector3(0, 0.96, 0);

/**
 * Full interactive live Three.js PBR 3D Inspector for any NFT gift.
 * Follows bottom-dock UX with zero mid-viewport occlusion and no backdrop-blur over WebGL.
 */
export function Nft3DViewerModal({ gift, language, onClose }: Nft3DViewerModalProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [exploded, setExploded] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetTick, setResetTick] = useState(0);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    exploded: 0,
    autoRotate: true,
    cameraGoalActive: true,
    lastReset: 0,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.exploded = exploded;
    s.autoRotate = autoRotate;
    if (s.lastReset !== resetTick) {
      s.lastReset = resetTick;
      s.cameraGoalActive = true;
    }
  }, [exploded, autoRotate, resetTick]);

  useEffect(() => {
    if (!gift) return;
    setExploded(0);
    setAutoRotate(true);
    setWebglError(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gift, onClose]);

  useEffect(() => {
    if (!gift) return;
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(mount.clientWidth, 320);
    const height = Math.max(mount.clientHeight, 320);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090e);
    scene.fog = new THREE.FogExp2(0x07090e, 0.085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTarget = pmrem.fromScene(room, 0.04);
    scene.environment = envTarget.texture;
    room.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.copy(_camGoal);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(_lookGoal);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 7.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = !isSoftwareGl && stateRef.current.autoRotate;
    controls.autoRotateSpeed = 1.1;
    controls.addEventListener('start', () => {
      stateRef.current.cameraGoalActive = false;
    });
    controls.update();

    // Warm/cool studio 3-point lighting with NFT accent rim
    const hemi = new THREE.HemisphereLight(0xc2d4ff, 0x0c0f16, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1e2, 2.7);
    key.position.set(4.5, 6.2, 4.8);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -3;
      key.shadow.camera.right = 3;
      key.shadow.camera.top = 3;
      key.shadow.camera.bottom = -3;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
    }
    scene.add(key);

    const cleanHex = /^#([0-9a-fA-F]{6})$/.exec(gift.accentHex);
    const rim = new THREE.DirectionalLight(cleanHex ? parseInt(cleanHex[1], 16) : 0xe50925, 1.8);
    rim.position.set(-4, 3, -4.5);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0x88b4ff, 1.0);
    fill.position.set(-4, 2, 3.2);
    scene.add(fill);

    // Subtle matte showroom floor disc
    const floorGeo = new THREE.CircleGeometry(10, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0e121a,
      metalness: 0.38,
      roughness: 0.62,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const archetype = resolveNft3DArchetype(gift);
    const rig = buildNft3DModel({
      archetype,
      accentHex: gift.accentHex,
      rarity: gift.rarity,
      castShadow: !isSoftwareGl,
      isSoftwareGl,
      includePodium: true,
    });
    scene.add(rig.group);

    const scheduler = createPacedScheduler(renderer);
    let elapsed = 0;
    let lastNow = performance.now();
    let curExploded = 0;

    const onResize = () => {
      if (!mount) return;
      const w = Math.max(mount.clientWidth, 320);
      const h = Math.max(mount.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsed += dt;

      const st = stateRef.current;
      curExploded = THREE.MathUtils.damp(curExploded, st.exploded, 6, dt);
      rig.update(elapsed, curExploded);

      controls.autoRotate = !isSoftwareGl && st.autoRotate;
      if (st.cameraGoalActive) {
        const rate = isSoftwareGl ? 12 : 5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, rate, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, rate, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, rate, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _lookGoal.x, rate, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _lookGoal.y, rate, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _lookGoal.z, rate, dt);
        if (camera.position.distanceTo(_camGoal) < 0.025) {
          st.cameraGoalActive = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) scheduler.afterDraw(tick);
      else scheduler.setFrameId(requestAnimationFrame(tick));
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      scheduler.afterDraw(tick);
    } else {
      scheduler.setFrameId(requestAnimationFrame(tick));
    }

    return () => {
      scheduler.cancel();
      window.removeEventListener('resize', onResize);
      controls.dispose();
      rig.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [gift]);

  if (!gift) return null;

  const meta = NFT_RARITY_META[gift.rarity];
  const labels = {
    explode: language === 'ru' ? 'Разбор' : language === 'ka' ? 'დაშლა' : 'Explode',
    rotate: language === 'ru' ? 'Вращение' : language === 'ka' ? 'ბრუნვა' : 'Orbit',
    reset: language === 'ru' ? 'Сброс' : language === 'ka' ? 'განულება' : 'Reset',
    hint:
      language === 'ru'
        ? 'Тяните для вращения · Колёсико — масштаб · Esc — закрыть'
        : language === 'ka'
          ? 'გადაათრიეთ მოსაბრუნებლად · გორგოლაჭი — მასშტაბი · Esc — დახურვა'
          : 'Drag to orbit · Scroll to zoom · Esc to close',
    fallback:
      language === 'ru'
        ? '3D-ускорение недоступно в этом браузере.'
        : language === 'ka'
          ? '3D ვიზუალიზაცია ამ ბრაუზერში მიუწვდომელია.'
          : '3D rendering is unavailable in this browser.',
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05060A]/92 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={getLocalizedGiftName(gift, language)}
    >
      <div className="relative w-full max-w-4xl h-[min(640px,88vh)] rounded-2xl border border-white/[0.12] bg-[#0E1116] overflow-hidden shadow-2xl">
        {/* Isolated WebGL canvas mount */}
        <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-[#94A3B8] pointer-events-none">
            {labels.fallback}
          </div>
        )}

        {/* Top-left minimal spec overlay */}
        <div className="absolute top-4 left-4 right-14 pointer-events-none select-none max-w-md">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-medium ${meta.badgeClass}`}>
              {getLocalizedRarity(gift.rarity, language)}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
              {gift.serialPrefix} · {getLocalizedThemeLabel(gift.theme, language).split(' ')[0]}
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#F1F5F9] mt-1.5">
            {getLocalizedGiftName(gift, language)}
          </h2>
          <p className="text-xs text-[#9AA4B8] mt-1 leading-relaxed line-clamp-2">
            {getLocalizedGiftDesc(gift, language)}
          </p>
        </div>

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 p-2 rounded-xl bg-[#131821]/92 border border-white/[0.14] text-[#9AA4B8] hover:text-[#F1F5F9] hover:border-[#7DD3FC]/60 cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Bottom center unified compact dock */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 max-w-[92%]">
          <div className="text-[10px] font-mono text-[#94A3B8] hidden sm:block select-none">
            {labels.hint}
          </div>
          <div className="rounded-xl bg-[#131821]/94 border border-white/[0.12] px-4 py-2.5 flex flex-wrap items-center justify-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <Layers className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span className="text-[11px] text-[#9AA4B8] whitespace-nowrap">{labels.explode}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={exploded}
                onChange={(e) => setExploded(parseFloat(e.target.value))}
                className="w-24 sm:w-32 accent-[#7DD3FC] cursor-pointer"
              />
              <span className="font-mono text-[10px] text-[#F1F5F9] w-8 text-right tabular-nums">
                {Math.round(exploded * 100)}%
              </span>
            </label>

            <div className="hidden sm:block w-px h-4 bg-white/[0.1]" />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                title={labels.rotate}
                aria-label={labels.rotate}
                className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                  autoRotate
                    ? 'bg-white/[0.08] border-white/25 text-[#F1F5F9]'
                    : 'border-white/[0.1] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setResetTick((t) => t + 1)}
                title={labels.reset}
                aria-label={labels.reset}
                className="p-1.5 rounded-lg border border-white/[0.1] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-white/25 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
