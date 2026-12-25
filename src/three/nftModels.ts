import * as THREE from 'three';
import type { NftGiftRarity } from '../data/nftGifts';
import type { Nft3DArchetype } from './nftArchetypes';

export interface NftModelRig {
  group: THREE.Group;
  update: (elapsed: number, exploded: number) => void;
  dispose: () => void;
}

interface NftMaterialSet {
  obsidian: THREE.MeshPhysicalMaterial;
  matteBase: THREE.MeshStandardMaterial;
  steel: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshStandardMaterial;
  accentMetal: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  wood: THREE.MeshStandardMaterial;
  darkTrim: THREE.MeshStandardMaterial;
  extraDisposables: Array<{ dispose: () => void }>;
}

const RARITY_RING_COLOR: Record<NftGiftRarity, number> = {
  Common: 0x9aa4b8,
  Rare: 0x38bdf8,
  Epic: 0xa78bfa,
  Legendary: 0xfbbf24,
  Mythic: 0xe50925,
};

function parseAccentHex(hex: string): number {
  const clean = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!clean) return 0xe50925;
  return parseInt(clean[1], 16);
}

function createNftMaterials(
  accentHex: string,
  rarity: NftGiftRarity,
  isSoftwareGl: boolean
): NftMaterialSet {
  const accentNum = parseAccentHex(accentHex);

  const obsidian = new THREE.MeshPhysicalMaterial({
    color: 0x181c26,
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 0.75,
    clearcoatRoughness: 0.16,
  });

  const matteBase = new THREE.MeshStandardMaterial({
    color: 0x202532,
    metalness: 0.18,
    roughness: 0.72,
  });

  const steel = new THREE.MeshPhysicalMaterial({
    color: 0xd0d7e6,
    metalness: 0.94,
    roughness: 0.18,
    clearcoat: 0.35,
    clearcoatRoughness: 0.14,
  });

  const accent = new THREE.MeshStandardMaterial({
    color: accentNum,
    emissive: accentNum,
    emissiveIntensity: 1.05,
    metalness: 0.32,
    roughness: 0.24,
  });

  const accentMetal = new THREE.MeshPhysicalMaterial({
    color: accentNum,
    metalness: 0.88,
    roughness: 0.2,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: accentNum,
    metalness: 0.05,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 0.88,
    ior: 1.55,
    thickness: 0.45,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const wood = new THREE.MeshStandardMaterial({
    color: 0x6b472b,
    metalness: 0.04,
    roughness: 0.78,
  });

  const darkTrim = new THREE.MeshStandardMaterial({
    color: 0x394152,
    metalness: 0.58,
    roughness: 0.5,
  });

  void rarity;

  return {
    obsidian,
    matteBase,
    steel,
    accent,
    accentMetal,
    glass,
    wood,
    darkTrim,
    extraDisposables: [],
  };
}

function makeBeveledExtrude(
  shape: THREE.Shape,
  depth: number,
  bevelSize = 0.02,
  bevelThickness = 0.02
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

function makeTerminalTexture(accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 176;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#070a10';
  ctx.fillRect(0, 0, 256, 176);

  ctx.strokeStyle = `${accentHex}55`;
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 240, 160);

  // Header bar dots
  ctx.fillStyle = '#E50925';
  ctx.beginPath(); ctx.arc(24, 24, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath(); ctx.arc(38, 24, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#34D399';
  ctx.beginPath(); ctx.arc(52, 24, 4, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 26px monospace';
  ctx.fillText('>_', 24, 72);
  ctx.fillStyle = '#dce3f0';
  ctx.fillRect(66, 56, 118, 9);
  ctx.fillStyle = `${accentHex}aa`;
  ctx.fillRect(24, 92, 164, 7);
  ctx.fillStyle = '#6c778d';
  ctx.fillRect(24, 114, 130, 7);
  ctx.fillRect(24, 136, 90, 7);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChessboardTexture(accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const size = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const dark = (x + y) % 2 === 1;
      ctx.fillStyle = dark ? '#11151e' : '#d2d7e2';
      ctx.fillRect(x * size, y * size, size, size);
    }
  }
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePortalTexture(accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 96, 8, 64, 96, 110);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, accentHex);
  grad.addColorStop(0.7, '#4c1d95');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 192);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(64, 96, 12 + i * 8, 18 + i * 12, i * 0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Shared stepped obsidian exhibition podium sitting flush at y = 0 */
function buildNftPodium(
  mats: NftMaterialSet,
  rarity: NftGiftRarity,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const tierColor = RARITY_RING_COLOR[rarity];
  const ringMat = new THREE.MeshStandardMaterial({
    color: tierColor,
    emissive: tierColor,
    emissiveIntensity: 0.9,
    metalness: 0.4,
    roughness: 0.28,
  });
  mats.extraDisposables.push(ringMat);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.14, 0.14, 8), mats.matteBase);
  base.position.y = 0.07;
  base.receiveShadow = true;
  base.castShadow = castShadow;
  g.add(base);

  const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.94, 0.09, 32), mats.obsidian);
  mid.position.y = 0.185;
  mid.receiveShadow = true;
  g.add(mid);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.018, 10, 48), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.232;
  g.add(ring);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.8, 0.04, 32), mats.obsidian);
  top.position.y = 0.245;
  top.receiveShadow = true;
  g.add(top);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.015, 8, 48), mats.steel);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.264;
  g.add(collar);

  return g;
}

export function buildNft3DModel(options: {
  archetype: Nft3DArchetype;
  accentHex: string;
  rarity: NftGiftRarity;
  castShadow?: boolean;
  isSoftwareGl?: boolean;
  includePodium?: boolean;
}): NftModelRig {
  const {
    archetype,
    accentHex,
    rarity,
    castShadow = false,
    isSoftwareGl = false,
    includePodium = true,
  } = options;

  const mats = createNftMaterials(accentHex, rarity, isSoftwareGl);
  const root = new THREE.Group();

  if (includePodium) {
    root.add(buildNftPodium(mats, rarity, castShadow));
  }

  // Hero subject pivots centered above podium at y ~ 1.05
  const hero = new THREE.Group();
  hero.position.y = includePodium ? 1.08 : 0.85;
  root.add(hero);

  // Parts registered for smooth animation & explode separation
  const animHooks: Array<(t: number, ex: number) => void> = [];

  switch (archetype) {
    case 'core-monolith': {
      const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.accent);
      const outer = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), mats.glass);
      outer.renderOrder = 3;
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.036, 12, 48), mats.steel);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.025, 10, 40), mats.accentMetal);
      const pins: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), mats.obsidian);
        p.position.set(Math.cos(a) * 0.66, 0, Math.sin(a) * 0.66);
        p.rotation.z = Math.PI / 2;
        p.rotation.y = -a;
        hero.add(p);
        pins.push(p);
      }
      hero.add(inner, outer, r1, r2);
      animHooks.push((t, ex) => {
        inner.rotation.y = t * 1.1;
        inner.rotation.x = t * 0.7;
        outer.rotation.y = -t * 0.5;
        outer.scale.setScalar(1 + ex * 0.35);
        r1.rotation.x = 0.7 + t * 0.4;
        r1.rotation.y = t * 0.3;
        r2.rotation.y = -t * 0.65;
        r2.rotation.z = 0.6;
        pins.forEach((p, i) => {
          const a = (i * Math.PI * 2) / 6;
          p.position.set(Math.cos(a) * (0.66 + ex * 0.4), 0, Math.sin(a) * (0.66 + ex * 0.4));
        });
      });
      break;
    }

    case 'terminal-deck': {
      const tex = makeTerminalTexture(accentHex);
      mats.extraDisposables.push(tex);
      const screenMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.1,
      });
      mats.extraDisposables.push(screenMat);

      const casing = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.8, 0.16), mats.obsidian);
      casing.position.set(0, 0.12, -0.06);
      casing.rotation.x = -0.1;
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.66), screenMat);
      screen.position.set(0, 0.12, 0.025);
      screen.rotation.x = -0.1;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 0.2), mats.steel);
      frame.position.set(0, 0.53, -0.1);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.09, 0.58), mats.matteBase);
      base.position.set(0, -0.32, 0.12);
      const keys = new THREE.Group();
      for (let r = 0; r < 2; r++) {
        for (let k = 0; k < 7; k++) {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.12), k === 6 ? mats.accent : mats.darkTrim);
          cap.position.set(-0.42 + k * 0.14, -0.25, 0.04 + r * 0.16);
          keys.add(cap);
        }
      }
      hero.add(casing, screen, frame, base, keys);
      animHooks.push((t, ex) => {
        hero.rotation.y = Math.sin(t * 0.65) * 0.28;
        screen.position.z = 0.025 + ex * 0.35;
        frame.position.y = 0.53 + ex * 0.28;
        keys.position.y = ex * 0.18;
        keys.position.z = ex * 0.28;
      });
      break;
    }

    case 'hex-monolith': {
      const innerCube = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), mats.accentMetal);
      const outerCage = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), mats.glass);
      outerCage.renderOrder = 3;
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.84, 0.84, 0.84)),
        new THREE.LineBasicMaterial({ color: parseAccentHex(accentHex) })
      );
      mats.extraDisposables.push(edges.material as THREE.Material);
      const pillars: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 6), mats.steel);
        p.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62);
        hero.add(p);
        pillars.push(p);
      }
      hero.add(innerCube, outerCage, edges);
      animHooks.push((t, ex) => {
        innerCube.rotation.set(t * 0.5, t * 0.7, 0);
        outerCage.rotation.set(-t * 0.25, t * 0.4, 0);
        edges.rotation.copy(outerCage.rotation);
        pillars.forEach((p, i) => {
          const a = (i * Math.PI * 2) / 6;
          p.position.set(Math.cos(a) * (0.62 + ex * 0.38), 0, Math.sin(a) * (0.62 + ex * 0.38));
        });
      });
      break;
    }

    case 'pulse-visor': {
      const visorShape = new THREE.Shape();
      visorShape.moveTo(-0.56, 0.14);
      visorShape.quadraticCurveTo(0, 0.28, 0.56, 0.14);
      visorShape.lineTo(0.46, -0.18);
      visorShape.quadraticCurveTo(0, -0.04, -0.46, -0.18);
      visorShape.closePath();
      const visorBody = new THREE.Mesh(makeBeveledExtrude(visorShape, 0.24, 0.03, 0.03), mats.obsidian);
      const lensStrip = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.09, 0.06), mats.accent);
      lensStrip.position.set(0, 0.02, 0.16);
      const eyeCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.steel);
      eyeCore.position.set(0, 0.02, 0.21);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.7), mats.steel);
      armL.position.set(-0.54, 0.04, -0.26);
      const armR = armL.clone();
      armR.position.x = 0.54;
      const podL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 16), mats.accentMetal);
      podL.rotation.z = Math.PI / 2;
      podL.position.set(-0.6, 0.03, 0.04);
      const podR = podL.clone();
      podR.position.x = 0.6;
      hero.add(visorBody, lensStrip, eyeCore, armL, armR, podL, podR);
      animHooks.push((t, ex) => {
        hero.rotation.y = Math.sin(t * 0.7) * 0.42;
        lensStrip.position.z = 0.16 + ex * 0.28;
        eyeCore.position.z = 0.21 + ex * 0.46;
        eyeCore.rotation.z = t * 1.4;
        armL.position.x = -0.54 - ex * 0.24;
        armR.position.x = 0.54 + ex * 0.24;
        podL.position.x = -0.6 - ex * 0.34;
        podR.position.x = 0.6 + ex * 0.34;
      });
      break;
    }

    case 'shield-emblem':
    case 'blitz-shield': {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0.68);
      sh.lineTo(0.54, 0.48);
      sh.lineTo(0.46, -0.14);
      sh.quadraticCurveTo(0.24, -0.54, 0, -0.72);
      sh.quadraticCurveTo(-0.24, -0.54, -0.46, -0.14);
      sh.lineTo(-0.54, 0.48);
      sh.closePath();
      const plate = new THREE.Mesh(makeBeveledExtrude(sh, 0.16, 0.035, 0.035), mats.obsidian);
      const innerShape = sh;
      const border = new THREE.Mesh(makeBeveledExtrude(innerShape, 0.08, 0.015, 0.015), mats.steel);
      border.scale.set(1.06, 1.05, 1);
      border.position.z = -0.08;
      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.accent);
      emblem.position.set(0, 0.05, 0.14);
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.06), mats.steel);
      barV.position.set(0, -0.02, 0.11);
      hero.add(border, plate, barV, emblem);

      if (archetype === 'blitz-shield') {
        const dial = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 10, 40), mats.accentMetal);
        dial.position.set(0, 0.06, 0.19);
        const handA = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), mats.steel);
        handA.position.set(0, 0.12, 0.21);
        hero.add(dial, handA);
        animHooks.push((t, ex) => {
          hero.rotation.y = Math.sin(t * 0.65) * 0.35;
          dial.position.z = 0.19 + ex * 0.36;
          handA.position.z = 0.21 + ex * 0.44;
          handA.rotation.z = -t * 2.2;
          border.position.z = -0.08 - ex * 0.28;
          emblem.position.z = 0.14 + ex * 0.2;
        });
      } else {
        animHooks.push((t, ex) => {
          hero.rotation.y = Math.sin(t * 0.6) * 0.35;
          emblem.rotation.y = t * 1.1;
          emblem.position.z = 0.14 + ex * 0.38;
          barV.position.z = 0.11 + ex * 0.22;
          border.position.z = -0.08 - ex * 0.28;
        });
      }
      break;
    }

    case 'cpu-node': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 1.06), mats.matteBase);
      const ihs = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.7), mats.steel);
      ihs.position.y = 0.16;
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.36), mats.accent);
      die.position.y = 0.28;
      const pinGeo = new THREE.BoxGeometry(0.04, 0.18, 0.04);
      const pinsGroup = new THREE.Group();
      for (let i = -3; i <= 3; i++) {
        for (const side of [-0.46, 0.46]) {
          const p1 = new THREE.Mesh(pinGeo, mats.accentMetal);
          p1.position.set(i * 0.13, -0.14, side);
          const p2 = new THREE.Mesh(pinGeo, mats.accentMetal);
          p2.position.set(side, -0.14, i * 0.13);
          pinsGroup.add(p1, p2);
        }
      }
      const mast = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.022, 10, 48), mats.accent);
      mast.rotation.x = Math.PI / 2;
      mast.position.y = 0.38;
      hero.add(pcb, ihs, die, pinsGroup, mast);
      hero.rotation.x = 0.36;
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.48;
        ihs.position.y = 0.16 + ex * 0.28;
        die.position.y = 0.28 + ex * 0.56;
        pinsGroup.position.y = -ex * 0.28;
        mast.position.y = 0.38 + ex * 0.72;
        mast.scale.setScalar(1 + Math.sin(t * 2) * 0.04);
      });
      break;
    }

    case 'cipher-key': {
      const keyGroup = new THREE.Group();
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 14, 32), mats.steel);
      bow.position.set(-0.44, 0, 0);
      const gemInlay = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.accent);
      gemInlay.position.set(-0.44, 0, 0);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.05, 16), mats.steel);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.24, 0, 0);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12), mats.accentMetal);
      collar.rotation.z = Math.PI / 2;
      collar.position.set(-0.14, 0, 0);
      const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.08), mats.accentMetal);
      tooth1.position.set(0.56, -0.14, 0);
      const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.08), mats.steel);
      tooth2.position.set(0.42, -0.11, 0);
      const tooth3 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.08), mats.steel);
      tooth3.position.set(0.7, -0.15, 0);
      keyGroup.add(bow, gemInlay, shaft, collar, tooth1, tooth2, tooth3);
      keyGroup.rotation.z = 0.42;
      hero.add(keyGroup);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.55;
        gemInlay.rotation.y = t * 1.4;
        gemInlay.position.z = ex * 0.36;
        tooth1.position.y = -0.14 - ex * 0.22;
        tooth2.position.y = -0.11 - ex * 0.16;
        tooth3.position.y = -0.15 - ex * 0.28;
      });
      break;
    }

    case 'orbital-glyph': {
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), mats.accentMetal);
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.028, 12, 48), mats.steel);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.024, 12, 48), mats.obsidian);
      const ringC = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.018, 10, 48), mats.accent);
      const satA = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mats.accent);
      satA.position.set(0.52, 0, 0);
      ringA.add(satA);
      const satB = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mats.steel);
      satB.position.set(0, 0.68, 0);
      ringB.add(satB);
      hero.add(core, ringA, ringB, ringC);
      animHooks.push((t, ex) => {
        ringA.rotation.set(t * 0.7, t * 0.5, 0.4);
        ringB.rotation.set(-t * 0.45, t * 0.6, 1.1);
        ringC.rotation.set(0.9, -t * 0.35, t * 0.25);
        ringA.scale.setScalar(1 + ex * 0.18);
        ringB.scale.setScalar(1 + ex * 0.32);
        ringC.scale.setScalar(1 + ex * 0.46);
      });
      break;
    }

    case 'voltage-bolt': {
      const bs = new THREE.Shape();
      bs.moveTo(0.12, 0.72);
      bs.lineTo(-0.32, 0.06);
      bs.lineTo(0.02, 0.06);
      bs.lineTo(-0.18, -0.72);
      bs.lineTo(0.36, 0.02);
      bs.lineTo(0.02, 0.02);
      bs.closePath();
      const bolt = new THREE.Mesh(makeBeveledExtrude(bs, 0.14, 0.025, 0.025), mats.accent);
      const coilTop = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 12, 40), mats.steel);
      coilTop.rotation.x = Math.PI / 2;
      coilTop.position.y = 0.42;
      const coilBot = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 12, 40), mats.steel);
      coilBot.rotation.x = Math.PI / 2;
      coilBot.position.y = -0.42;
      hero.add(bolt, coilTop, coilBot);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.6;
        bolt.position.y = Math.sin(t * 2.4) * 0.04;
        coilTop.position.y = 0.42 + ex * 0.34;
        coilBot.position.y = -0.42 - ex * 0.34;
        coilTop.rotation.z = t * 0.9;
        coilBot.rotation.z = -t * 0.9;
      });
      break;
    }

    case 'crystal-prism': {
      const makeSpire = (h: number, r: number, mat: THREE.Material) => {
        const sg = new THREE.Group();
        const top = new THREE.Mesh(new THREE.ConeGeometry(r, h * 0.6, 6), mat);
        top.position.y = h * 0.3;
        const bot = new THREE.Mesh(new THREE.ConeGeometry(r, h * 0.45, 6), mat);
        bot.rotation.x = Math.PI;
        bot.position.y = -h * 0.225;
        sg.add(top, bot);
        return sg;
      };
      const main = makeSpire(1.25, 0.28, mats.glass);
      main.renderOrder = 3;
      const core = makeSpire(0.68, 0.14, mats.accent);
      const shards: THREE.Group[] = [];
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI * 2) / 4;
        const sh = makeSpire(0.55, 0.11, i % 2 === 0 ? mats.accentMetal : mats.steel);
        sh.position.set(Math.cos(a) * 0.44, -0.14, Math.sin(a) * 0.44);
        sh.rotation.z = Math.cos(a) * -0.28;
        sh.rotation.x = Math.sin(a) * 0.28;
        hero.add(sh);
        shards.push(sh);
      }
      const encRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.02, 8, 6), mats.steel);
      encRing.rotation.x = Math.PI / 2;
      hero.add(main, core, encRing);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.45;
        core.rotation.y = -t * 1.1;
        core.position.y = ex * 0.32;
        encRing.rotation.z = t * 0.55;
        shards.forEach((sh, i) => {
          const a = (i * Math.PI * 2) / 4;
          sh.position.set(Math.cos(a) * (0.44 + ex * 0.38), -0.14 - ex * 0.12, Math.sin(a) * (0.44 + ex * 0.38));
        });
      });
      break;
    }

    case 'binary-lotus': {
      const petalShape = new THREE.Shape();
      petalShape.moveTo(0, 0);
      petalShape.quadraticCurveTo(0.22, 0.25, 0, 0.62);
      petalShape.quadraticCurveTo(-0.22, 0.25, 0, 0);
      const petalGeo = makeBeveledExtrude(petalShape, 0.04, 0.012, 0.012);
      const outerPetals: THREE.Group[] = [];
      for (let i = 0; i < 8; i++) {
        const pg = new THREE.Group();
        const pm = new THREE.Mesh(petalGeo, i % 2 === 0 ? mats.accentMetal : mats.steel);
        pm.position.set(0, 0.28, 0);
        pg.add(pm);
        pg.rotation.y = (i * Math.PI * 2) / 8;
        pg.rotation.x = 0.85;
        hero.add(pg);
        outerPetals.push(pg);
      }
      const seed = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.accent);
      seed.position.y = 0.14;
      hero.add(seed);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.42;
        seed.rotation.y = -t * 1.1;
        seed.position.y = 0.14 + ex * 0.46;
        outerPetals.forEach((pg, i) => {
          pg.rotation.x = 0.82 + ex * 0.42 + Math.sin(t * 1.5 + i) * 0.05;
        });
      });
      break;
    }

    case 'void-eclipse': {
      const disc = new THREE.Mesh(new THREE.SphereGeometry(0.46, 32, 32), mats.obsidian);
      const corona = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.055, 16, 48), mats.accent);
      const crescent = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.045, 12, 48, Math.PI * 1.25),
        mats.steel
      );
      crescent.rotation.z = 0.9;
      const starA = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mats.accent);
      starA.position.set(0.62, 0.46, 0.1);
      const starB = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), mats.steel);
      starB.position.set(-0.66, -0.34, 0.18);
      hero.add(disc, corona, crescent, starA, starB);
      animHooks.push((t, ex) => {
        hero.rotation.y = Math.sin(t * 0.5) * 0.35;
        corona.rotation.z = t * 0.35;
        crescent.rotation.z = 0.9 - t * 0.25;
        crescent.scale.setScalar(1 + ex * 0.32);
        starA.position.y = 0.46 + Math.sin(t * 1.8) * 0.05 + ex * 0.25;
        starB.position.y = -0.34 + Math.cos(t * 1.5) * 0.05 - ex * 0.22;
      });
      break;
    }

    case 'ember-flame': {
      const chalice = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.24, 8), mats.obsidian);
      chalice.position.y = -0.44;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 10, 8), mats.steel);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -0.32;
      const fShape = new THREE.Shape();
      fShape.moveTo(0, -0.35);
      fShape.quadraticCurveTo(0.42, -0.05, 0.16, 0.42);
      fShape.quadraticCurveTo(0.02, 0.65, 0, 0.78);
      fShape.quadraticCurveTo(-0.18, 0.35, -0.38, -0.04);
      fShape.closePath();
      const outerFlame = new THREE.Mesh(makeBeveledExtrude(fShape, 0.16, 0.03, 0.03), mats.accent);
      outerFlame.position.y = 0.14;
      const innerFlame = new THREE.Mesh(makeBeveledExtrude(fShape, 0.24, 0.02, 0.02), mats.steel);
      innerFlame.scale.set(0.48, 0.54, 1);
      innerFlame.position.y = 0.06;
      hero.add(chalice, rim, outerFlame, innerFlame);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.5;
        outerFlame.position.y = 0.14 + Math.sin(t * 3) * 0.04 + ex * 0.28;
        innerFlame.position.y = 0.06 + ex * 0.44;
        innerFlame.rotation.y = -t * 1.1;
      });
      break;
    }

    case 'royal-crown': {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.5, 0.26, 24, 1, true), mats.accentMetal);
      band.material.side = THREE.DoubleSide;
      band.position.y = -0.18;
      const lowerRim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.045, 12, 32), mats.steel);
      lowerRim.rotation.x = Math.PI / 2;
      lowerRim.position.y = -0.3;
      const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.obsidian);
      cushion.position.y = -0.14;
      const prongs: THREE.Group[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const pg = new THREE.Group();
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 4), mats.accentMetal);
        spike.position.y = 0.16;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), mats.steel);
        orb.position.y = 0.44;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), mats.accent);
        gem.position.set(0, -0.16, 0.05);
        pg.add(spike, orb, gem);
        pg.position.set(Math.cos(a) * 0.54, 0, Math.sin(a) * 0.54);
        pg.rotation.y = -a + Math.PI / 2;
        hero.add(pg);
        prongs.push(pg);
      }
      hero.add(band, lowerRim, cushion);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.48;
        cushion.position.y = -0.14 + ex * 0.34;
        prongs.forEach((pg, i) => {
          const a = (i * Math.PI * 2) / 6;
          pg.position.set(Math.cos(a) * (0.54 + ex * 0.28), ex * 0.24, Math.sin(a) * (0.54 + ex * 0.28));
        });
      });
      break;
    }

    case 'apex-star': {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mats.accent);
      const cage = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), mats.glass);
      cage.renderOrder = 3;
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.032, 12, 48), mats.steel);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.022, 12, 48), mats.accentMetal);
      const blades: THREE.Mesh[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        const b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36, 4), i % 2 === 0 ? mats.obsidian : mats.steel);
        b.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0);
        b.rotation.z = a - Math.PI / 2;
        hero.add(b);
        blades.push(b);
      }
      hero.add(core, cage, r1, r2);
      animHooks.push((t, ex) => {
        core.rotation.y = t * 0.9;
        cage.rotation.y = -t * 0.55;
        r1.rotation.x = t * 0.36;
        r2.rotation.y = -t * 0.42;
        blades.forEach((b, i) => {
          const a = (i * Math.PI * 2) / 8 + t * 0.25;
          const r = 0.72 + ex * 0.42;
          b.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
          b.rotation.z = a - Math.PI / 2;
        });
      });
      break;
    }

    case 'chess-king': {
      // Classic Staunton King silhouette via LatheGeometry
      const pts = [
        new THREE.Vector2(0.001, -0.78),
        new THREE.Vector2(0.46, -0.78),
        new THREE.Vector2(0.46, -0.68),
        new THREE.Vector2(0.38, -0.6),
        new THREE.Vector2(0.42, -0.52),
        new THREE.Vector2(0.28, -0.44),
        new THREE.Vector2(0.2, 0.08),
        new THREE.Vector2(0.32, 0.16),
        new THREE.Vector2(0.22, 0.24),
        new THREE.Vector2(0.26, 0.44),
        new THREE.Vector2(0.34, 0.56),
        new THREE.Vector2(0.24, 0.62),
        new THREE.Vector2(0.001, 0.64),
      ];
      const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), mats.obsidian);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.036, 12, 32), mats.accentMetal);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.16;
      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.028, 12, 32), mats.steel);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = -0.6;
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.08), mats.accent);
      crossV.position.y = 0.78;
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), mats.accent);
      crossH.position.y = 0.8;
      hero.add(body, collar, baseRing, crossV, crossH);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.42;
        collar.position.y = 0.16 + ex * 0.24;
        crossV.position.y = 0.78 + ex * 0.36;
        crossH.position.y = 0.8 + ex * 0.36;
        baseRing.position.y = -0.6 - ex * 0.18;
      });
      break;
    }

    case 'crossed-swords': {
      const makeSword = (tilt: number) => {
        const sg = new THREE.Group();
        const bladeShape = new THREE.Shape();
        bladeShape.moveTo(-0.075, -0.18);
        bladeShape.lineTo(0.075, -0.18);
        bladeShape.lineTo(0.05, 0.72);
        bladeShape.lineTo(0, 0.88);
        bladeShape.lineTo(-0.05, 0.72);
        bladeShape.closePath();
        const blade = new THREE.Mesh(makeBeveledExtrude(bladeShape, 0.04, 0.01, 0.01), mats.steel);
        blade.position.y = 0.3;
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.1), mats.accentMetal);
        guard.position.y = -0.18;
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.32, 12), mats.obsidian);
        grip.position.y = -0.36;
        const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), mats.accent);
        pommel.position.y = -0.54;
        sg.add(blade, guard, grip, pommel);
        sg.rotation.z = tilt;
        return sg;
      };
      const s1 = makeSword(0.68);
      s1.position.z = 0.03;
      const s2 = makeSword(-0.68);
      s2.position.z = -0.03;
      const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 10, 32), mats.accent);
      crestRing.position.z = 0.08;
      hero.add(s1, s2, crestRing);
      animHooks.push((t, ex) => {
        hero.rotation.y = Math.sin(t * 0.58) * 0.35;
        s1.position.x = -ex * 0.32;
        s2.position.x = ex * 0.32;
        crestRing.position.z = 0.08 + ex * 0.42;
        crestRing.rotation.z = t * 0.8;
      });
      break;
    }

    case 'chess-rook': {
      const pts = [
        new THREE.Vector2(0.001, -0.74),
        new THREE.Vector2(0.48, -0.74),
        new THREE.Vector2(0.48, -0.62),
        new THREE.Vector2(0.4, -0.52),
        new THREE.Vector2(0.28, -0.36),
        new THREE.Vector2(0.25, 0.24),
        new THREE.Vector2(0.42, 0.34),
        new THREE.Vector2(0.42, 0.52),
        new THREE.Vector2(0.22, 0.52),
        new THREE.Vector2(0.001, 0.5),
      ];
      const tower = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mats.steel);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 10, 32), mats.accent);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.26;
      const merlons: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.14), mats.obsidian);
        m.position.set(Math.cos(a) * 0.35, 0.62, Math.sin(a) * 0.35);
        m.rotation.y = -a;
        hero.add(m);
        merlons.push(m);
      }
      hero.add(tower, collar);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.4;
        collar.position.y = 0.26 + ex * 0.18;
        merlons.forEach((m, i) => {
          const a = (i * Math.PI * 2) / 6;
          m.position.set(Math.cos(a) * (0.35 + ex * 0.22), 0.62 + ex * 0.28, Math.sin(a) * (0.35 + ex * 0.22));
        });
      });
      break;
    }

    case 'opening-compass': {
      const boardTex = makeChessboardTexture(accentHex);
      mats.extraDisposables.push(boardTex);
      const boardMat = new THREE.MeshStandardMaterial({
        map: boardTex,
        roughness: 0.38,
        metalness: 0.28,
      });
      mats.extraDisposables.push(boardMat);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 1.18), [
        mats.obsidian, mats.obsidian, boardMat, mats.obsidian, mats.obsidian, mats.obsidian,
      ]);
      board.position.y = -0.3;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 12, 40), mats.steel);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.06;
      const needleN = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 4), mats.accent);
      needleN.rotation.z = -Math.PI / 2;
      needleN.position.set(0.18, 0.12, 0);
      const needleS = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 4), mats.steel);
      needleS.rotation.z = Math.PI / 2;
      needleS.position.set(-0.18, 0.12, 0);
      const pivot = new THREE.Group();
      pivot.add(needleN, needleS);
      hero.add(board, ring, pivot);
      hero.rotation.x = 0.32;
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.32;
        pivot.rotation.y = Math.sin(t * 1.4) * 0.9 + t * 0.35;
        pivot.position.y = ex * 0.55;
        ring.position.y = 0.06 + ex * 0.28;
      });
      break;
    }

    case 'code-brackets': {
      const makeChevron = (dir: number) => {
        const s = new THREE.Shape();
        s.moveTo(-0.08 * dir, 0.42);
        s.lineTo(0.28 * dir, 0);
        s.lineTo(-0.08 * dir, -0.42);
        s.lineTo(-0.22 * dir, -0.32);
        s.lineTo(0.08 * dir, 0);
        s.lineTo(-0.22 * dir, 0.32);
        s.closePath();
        return new THREE.Mesh(makeBeveledExtrude(s, 0.12, 0.02, 0.02), mats.steel);
      };
      const leftB = makeChevron(-1);
      leftB.position.x = -0.36;
      const rightB = makeChevron(1);
      rightB.position.x = 0.36;
      const slash = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.92, 0.12), mats.accent);
      slash.rotation.z = -0.32;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.025, 10, 48), mats.obsidian);
      hero.add(leftB, rightB, slash, halo);
      animHooks.push((t, ex) => {
        hero.rotation.y = Math.sin(t * 0.6) * 0.38;
        leftB.position.x = -0.36 - ex * 0.32;
        rightB.position.x = 0.36 + ex * 0.32;
        slash.rotation.y = t * 0.7;
        halo.rotation.z = -t * 0.35;
      });
      break;
    }

    case 'database-stack': {
      const disks: THREE.Group[] = [];
      for (let i = 0; i < 3; i++) {
        const dg = new THREE.Group();
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.24, 32), i === 1 ? mats.obsidian : mats.steel);
        const strip = new THREE.Mesh(new THREE.TorusGeometry(0.565, 0.022, 8, 36), mats.accent);
        strip.rotation.x = Math.PI / 2;
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.04), mats.accent);
        led.position.set(0.22, 0, 0.56);
        dg.add(cyl, strip, led);
        dg.position.y = (i - 1) * 0.36;
        hero.add(dg);
        disks.push(dg);
      }
      const lockRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.024, 10, 48), mats.accentMetal);
      lockRing.rotation.x = Math.PI / 2;
      hero.add(lockRing);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.42;
        disks.forEach((dg, i) => {
          dg.position.y = (i - 1) * (0.36 + ex * 0.34) + Math.sin(t * 1.4 + i) * 0.025;
        });
        lockRing.rotation.z = -t * 0.55;
      });
      break;
    }

    case 'shader-layers': {
      const plates: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(
          new THREE.BoxGeometry(0.95 - i * 0.1, 0.055, 0.95 - i * 0.1),
          i % 2 === 0 ? mats.glass : i === 1 ? mats.accentMetal : mats.steel
        );
        if (i % 2 === 0) p.renderOrder = 3 + i;
        p.position.y = (i - 1.5) * 0.24;
        hero.add(p);
        plates.push(p);
      }
      hero.rotation.x = 0.28;
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.45;
        plates.forEach((p, i) => {
          p.position.y = (i - 1.5) * (0.24 + ex * 0.26);
          p.rotation.y = Math.sin(t * 0.8 + i * 0.5) * 0.18;
        });
      });
      break;
    }

    case 'daemon-bot': {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.64, 0.66), mats.obsidian);
      head.position.y = 0.14;
      const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.72), mats.steel);
      helmet.position.y = 0.44;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.2, 0.06), mats.matteBase);
      visor.position.set(0, 0.14, 0.33);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), mats.accent);
      eyeL.position.set(-0.16, 0.14, 0.36);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.16;
      const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8), mats.steel);
      antL.position.set(-0.34, 0.64, 0);
      const tipL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), mats.accent);
      tipL.position.set(-0.34, 0.82, 0);
      const antR = antL.clone();
      antR.position.x = 0.34;
      const tipR = tipL.clone();
      tipR.position.x = 0.34;
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.42), mats.steel);
      torso.position.y = -0.38;
      hero.add(head, helmet, visor, eyeL, eyeR, antL, tipL, antR, tipR, torso);
      animHooks.push((t, ex) => {
        hero.rotation.y = Math.sin(t * 0.7) * 0.38;
        helmet.position.y = 0.44 + ex * 0.28;
        antL.position.y = 0.64 + ex * 0.34;
        tipL.position.y = 0.82 + ex * 0.38;
        antR.position.y = 0.64 + ex * 0.34;
        tipR.position.y = 0.82 + ex * 0.38;
        torso.position.y = -0.38 - ex * 0.2;
      });
      break;
    }

    case 'voxel-pickaxe': {
      const vg = new THREE.BoxGeometry(0.14, 0.14, 0.14);
      const pick = new THREE.Group();
      // Diagonal wooden handle voxels
      for (let i = -4; i <= 2; i++) {
        const b = new THREE.Mesh(vg, mats.wood);
        b.position.set(i * 0.13, i * 0.13, 0);
        pick.add(b);
      }
      // Diamond voxel head arc
      const headCoords: [number, number][] = [
        [-2, 4], [-1, 4], [0, 4], [1, 4], [2, 4],
        [3, 3], [4, 2], [4, 1], [4, 0], [4, -1], [4, -2],
        [3, 2], [2, 3], [3, 4],
      ];
      const headGroup = new THREE.Group();
      headCoords.forEach(([x, y]) => {
        const isEdge = x === 4 || y === 4 || (x === 3 && y === 3);
        const cube = new THREE.Mesh(vg, isEdge ? mats.accent : mats.steel);
        cube.position.set(x * 0.13, y * 0.13, 0);
        headGroup.add(cube);
      });
      pick.add(headGroup);
      pick.position.set(-0.08, -0.06, 0);
      hero.add(pick);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.55;
        pick.rotation.z = Math.sin(t * 1.4) * 0.12;
        headGroup.position.set(ex * 0.25, ex * 0.25, 0);
      });
      break;
    }

    case 'voxel-emerald': {
      const ore = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), mats.obsidian);
      const studs: THREE.Mesh[] = [];
      const offsets: [number, number, number][] = [
        [0.39, 0.14, 0.12], [0.39, -0.18, -0.1],
        [-0.39, 0.1, -0.14], [-0.39, -0.16, 0.16],
        [0.12, 0.18, 0.39], [-0.18, -0.1, 0.39],
        [0.08, 0.39, -0.1], [-0.14, 0.39, 0.16],
      ];
      offsets.forEach(([x, y, z], i) => {
        const st = new THREE.Mesh(
          new THREE.BoxGeometry(i % 2 === 0 ? 0.2 : 0.14, i % 2 === 0 ? 0.2 : 0.14, i % 2 === 0 ? 0.2 : 0.14),
          i % 3 === 0 ? mats.accent : mats.accentMetal
        );
        st.position.set(x, y, z);
        hero.add(st);
        studs.push(st);
      });
      hero.add(ore);
      hero.rotation.set(0.32, 0.48, 0);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.45;
        studs.forEach((st, i) => {
          const [x, y, z] = offsets[i];
          const mul = 1 + ex * 0.55;
          st.position.set(x * mul, y * mul, z * mul);
        });
      });
      break;
    }

    case 'voxel-redstone': {
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.88), mats.matteBase);
      board.position.y = -0.32;
      const torches: THREE.Group[] = [];
      [-0.34, 0, 0.34].forEach((x, idx) => {
        const tg = new THREE.Group();
        const stick = new THREE.Mesh(new THREE.BoxGeometry(0.11, idx === 1 ? 0.52 : 0.38, 0.11), mats.wood);
        stick.position.y = idx === 1 ? -0.02 : -0.08;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), mats.accent);
        head.position.y = idx === 1 ? 0.28 : 0.16;
        tg.add(stick, head);
        tg.position.set(x, 0, idx === 1 ? -0.14 : 0.12);
        hero.add(tg);
        torches.push(tg);
      });
      const wire = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.1), mats.accent);
      wire.position.set(0, -0.23, 0.12);
      hero.add(board, wire);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.45;
        torches.forEach((tg, idx) => {
          tg.position.y = ex * (0.2 + idx * 0.1);
        });
        wire.position.y = -0.23 + ex * 0.16;
      });
      break;
    }

    case 'nether-portal': {
      const tex = makePortalTexture(accentHex);
      mats.extraDisposables.push(tex);
      const sheetMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      mats.extraDisposables.push(sheetMat);
      const frameBlock = new THREE.BoxGeometry(0.24, 0.24, 0.24);
      const frameGroup = new THREE.Group();
      for (let x = -2; x <= 2; x++) {
        for (let y = -3; y <= 2; y++) {
          const isBorder = x === -2 || x === 2 || y === -3 || y === 2;
          if (!isBorder) continue;
          const b = new THREE.Mesh(frameBlock, (x + y) % 2 === 0 ? mats.obsidian : mats.darkTrim);
          b.position.set(x * 0.22, y * 0.22 + 0.1, 0);
          frameGroup.add(b);
        }
      }
      const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.9), sheetMat);
      portalPlane.position.y = -0.02;
      portalPlane.renderOrder = 3;
      const sparkA = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), mats.accent);
      sparkA.position.set(0.32, 0.24, 0.3);
      const sparkB = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), mats.accent);
      sparkB.position.set(-0.3, -0.22, -0.26);
      hero.add(frameGroup, portalPlane, sparkA, sparkB);
      animHooks.push((t, ex) => {
        hero.rotation.y = Math.sin(t * 0.58) * 0.38;
        portalPlane.scale.setScalar(1 + Math.sin(t * 2.5) * 0.03);
        portalPlane.position.z = ex * 0.35;
        sparkA.position.y = 0.24 + Math.sin(t * 2.1) * 0.1;
        sparkB.position.y = -0.22 + Math.cos(t * 1.9) * 0.1;
      });
      break;
    }

    case 'orbital-rocket': {
      const pts = [
        new THREE.Vector2(0.001, -0.58),
        new THREE.Vector2(0.24, -0.52),
        new THREE.Vector2(0.26, 0.18),
        new THREE.Vector2(0.2, 0.44),
        new THREE.Vector2(0.08, 0.68),
        new THREE.Vector2(0.001, 0.78),
      ];
      const fuselage = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mats.steel);
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.268, 0.14, 24), mats.accent);
      stripe.position.y = 0.04;
      const porthole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16), mats.obsidian);
      porthole.rotation.x = Math.PI / 2;
      porthole.position.set(0, 0.24, 0.22);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.16, 16), mats.obsidian);
      nozzle.position.y = -0.62;
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.38, 12), mats.accent);
      plume.rotation.x = Math.PI;
      plume.position.y = -0.84;
      const finShape = new THREE.Shape();
      finShape.moveTo(0, 0);
      finShape.lineTo(0.28, -0.18);
      finShape.lineTo(0.24, -0.44);
      finShape.lineTo(0, -0.34);
      finShape.closePath();
      const finGeo = makeBeveledExtrude(finShape, 0.035, 0.01, 0.01);
      const fins: THREE.Group[] = [];
      for (let i = 0; i < 4; i++) {
        const fg = new THREE.Group();
        const fm = new THREE.Mesh(finGeo, mats.accentMetal);
        fm.position.set(0.32, -0.32, 0);
        fg.add(fm);
        fg.rotation.y = (i * Math.PI * 2) / 4;
        hero.add(fg);
        fins.push(fg);
      }
      hero.add(fuselage, stripe, porthole, nozzle, plume);
      hero.rotation.z = -0.18;
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.55;
        plume.scale.y = 0.9 + Math.sin(t * 14) * 0.18;
        plume.position.y = -0.84 - ex * 0.3;
        nozzle.position.y = -0.62 - ex * 0.18;
        fins.forEach((fg) => {
          fg.children[0].position.x = 0.32 + ex * 0.24;
        });
      });
      break;
    }

    case 'signal-beacon': {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 1.15, 4), mats.steel);
      mast.position.y = -0.14;
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), mats.obsidian);
      dish.rotation.x = 0.85;
      dish.position.set(0, 0.12, 0.12);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), mats.accent);
      orb.position.y = 0.5;
      const waveA = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 10, 32), mats.accent);
      waveA.rotation.x = Math.PI / 2;
      waveA.position.y = 0.5;
      const waveB = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.016, 10, 32), mats.accentMetal);
      waveB.rotation.x = Math.PI / 2;
      waveB.position.y = 0.5;
      hero.add(mast, dish, orb, waveA, waveB);
      animHooks.push((t, ex) => {
        hero.rotation.y = t * 0.5;
        const pA = 0.9 + ((t * 0.8) % 0.8) * 0.35 + ex * 0.25;
        const pB = 0.9 + (((t * 0.8) + 0.4) % 0.8) * 0.35 + ex * 0.4;
        waveA.scale.setScalar(pA);
        waveB.scale.setScalar(pB);
        dish.position.z = 0.12 + ex * 0.24;
      });
      break;
    }

    case 'quantum-die': {
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), mats.steel);
      const pipGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.03, 14);
      const addPip = (x: number, y: number, z: number, rx = 0, rz = 0) => {
        const p = new THREE.Mesh(pipGeo, mats.accent);
        p.position.set(x, y, z);
        p.rotation.set(rx, 0, rz);
        die.add(p);
      };
      // Front face (1)
      addPip(0, 0, 0.385, Math.PI / 2);
      // Back face (6)
      [-0.2, 0.2].forEach((x) => [-0.2, 0, 0.2].forEach((y) => addPip(x, y, -0.385, Math.PI / 2)));
      // Top face (2)
      addPip(-0.18, 0.385, -0.18);
      addPip(0.18, 0.385, 0.18);
      // Right face (3)
      addPip(0.385, -0.18, -0.18, 0, Math.PI / 2);
      addPip(0.385, 0, 0, 0, Math.PI / 2);
      addPip(0.385, 0.18, 0.18, 0, Math.PI / 2);
      // Left face (4)
      [-0.18, 0.18].forEach((y) => [-0.18, 0.18].forEach((z) => addPip(-0.385, y, z, 0, Math.PI / 2)));
      const qRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.022, 10, 48), mats.accentMetal);
      hero.add(die, qRing);
      animHooks.push((t, ex) => {
        die.rotation.set(t * 0.48, t * 0.65, 0.2);
        qRing.rotation.set(-t * 0.35, t * 0.5, 0.8);
        qRing.scale.setScalar(1 + ex * 0.42);
      });
      break;
    }
  }

  // Initial pose
  animHooks.forEach((fn) => fn(0.55, 0));

  const update = (elapsed: number, exploded: number) => {
    hero.position.y = (includePodium ? 1.08 : 0.85) + Math.sin(elapsed * 1.4) * 0.04;
    animHooks.forEach((fn) => fn(elapsed, exploded));
  };

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
      }
    });
    mats.obsidian.dispose();
    mats.matteBase.dispose();
    mats.steel.dispose();
    mats.accent.dispose();
    mats.accentMetal.dispose();
    mats.glass.dispose();
    mats.wood.dispose();
    mats.darkTrim.dispose();
    mats.extraDisposables.forEach((d) => d.dispose());
  };

  return { group: root, update, dispose };
}
