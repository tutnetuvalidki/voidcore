import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { detectSoftwareGl } from './glEnv';
import { getNftArchetypeCacheKey, resolveNft3DArchetype, type ArchetypeInput } from './nftArchetypes';
import { buildNft3DModel } from './nftModels';
import type { NftGiftRarity } from '../data/nftGifts';

export interface NftSnapshotRequest extends ArchetypeInput {
  accentHex: string;
  rarity: NftGiftRarity;
}

const snapshotCache = new Map<string, string>();
const listeners = new Map<string, Set<(url: string) => void>>();
const pendingQueue: Array<{ key: string; req: NftSnapshotRequest }> = [];
const queuedKeys = new Set<string>();

let processing = false;
let idleDisposeTimer = 0;

let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.PerspectiveCamera | null = null;
let sharedEnvTarget: THREE.WebGLRenderTarget | null = null;
let sharedRimLight: THREE.DirectionalLight | null = null;
let sharedSoftwareGl = false;

function ensurePipeline(): boolean {
  if (sharedRenderer && sharedScene && sharedCamera) return true;
  if (typeof document === 'undefined') return false;

  sharedSoftwareGl = detectSoftwareGl();
  const w = sharedSoftwareGl ? 240 : 360;
  const h = sharedSoftwareGl ? 176 : 264;

  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: !sharedSoftwareGl,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTarget = pmrem.fromScene(room, 0.04);
    scene.environment = envTarget.texture;
    room.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xc2d4ff, 0x0d1018, 0.95);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff2e4, 2.7);
    key.position.set(3.8, 5.2, 4.2);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xe50925, 1.5);
    rim.position.set(-3.2, 2.4, -3.6);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0x7fb0ff, 1.1);
    fill.position.set(-3.8, 1.8, 2.8);
    scene.add(fill);

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 25);
    camera.position.set(2.45, 2.05, 3.05);
    camera.lookAt(0, 0.92, 0);

    sharedRenderer = renderer;
    sharedScene = scene;
    sharedCamera = camera;
    sharedEnvTarget = envTarget;
    sharedRimLight = rim;
    return true;
  } catch {
    return false;
  }
}

function disposePipeline(): void {
  if (sharedEnvTarget) {
    sharedEnvTarget.dispose();
    sharedEnvTarget = null;
  }
  if (sharedRenderer) {
    sharedRenderer.dispose();
    sharedRenderer.forceContextLoss?.();
    sharedRenderer = null;
  }
  sharedScene = null;
  sharedCamera = null;
  sharedRimLight = null;
}

function scheduleIdleDispose(): void {
  if (idleDisposeTimer) window.clearTimeout(idleDisposeTimer);
  idleDisposeTimer = window.setTimeout(() => {
    if (!processing && pendingQueue.length === 0) {
      disposePipeline();
    }
  }, 600);
}

function processNext(): void {
  if (pendingQueue.length === 0) {
    processing = false;
    scheduleIdleDispose();
    return;
  }

  processing = true;
  const item = pendingQueue.shift()!;
  queuedKeys.delete(item.key);

  if (snapshotCache.has(item.key)) {
    window.setTimeout(processNext, 0);
    return;
  }

  if (!ensurePipeline() || !sharedRenderer || !sharedScene || !sharedCamera) {
    processing = false;
    return;
  }

  const arch = resolveNft3DArchetype(item.req);
  const rig = buildNft3DModel({
    archetype: arch,
    accentHex: item.req.accentHex,
    rarity: item.req.rarity,
    castShadow: false,
    isSoftwareGl: sharedSoftwareGl,
    includePodium: true,
  });

  if (sharedRimLight) {
    const cleanHex = /^#([0-9a-fA-F]{6})$/.exec(item.req.accentHex);
    sharedRimLight.color.setHex(cleanHex ? parseInt(cleanHex[1], 16) : 0xe50925);
  }

  // Hero 3/4 showcase pose for crisp silhouette reading
  rig.update(0.65, 0);
  rig.group.rotation.y = 0.25;

  sharedScene.add(rig.group);
  sharedRenderer.render(sharedScene, sharedCamera);

  let dataUrl = '';
  try {
    dataUrl = sharedRenderer.domElement.toDataURL('image/png');
  } catch {
    dataUrl = '';
  }

  sharedScene.remove(rig.group);
  rig.dispose();

  if (dataUrl) {
    snapshotCache.set(item.key, dataUrl);
    const cbs = listeners.get(item.key);
    if (cbs) {
      cbs.forEach((fn) => fn(dataUrl));
      listeners.delete(item.key);
    }
  }

  window.setTimeout(processNext, sharedSoftwareGl ? 32 : 8);
}

export function getCachedNftSnapshot(req: NftSnapshotRequest): string | null {
  const key = getNftArchetypeCacheKey(req);
  return snapshotCache.get(key) || null;
}

export function subscribeNftSnapshot(
  req: NftSnapshotRequest,
  onReady: (dataUrl: string) => void
): () => void {
  const key = getNftArchetypeCacheKey(req);
  const hit = snapshotCache.get(key);
  if (hit) {
    onReady(hit);
    return () => {};
  }

  if (idleDisposeTimer) {
    window.clearTimeout(idleDisposeTimer);
    idleDisposeTimer = 0;
  }

  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(onReady);

  if (!queuedKeys.has(key)) {
    queuedKeys.add(key);
    pendingQueue.push({ key, req });
  }

  if (!processing) {
    window.setTimeout(processNext, 16);
  }

  return () => {
    const s = listeners.get(key);
    if (!s) return;
    s.delete(onReady);
    if (s.size === 0) listeners.delete(key);
  };
}
