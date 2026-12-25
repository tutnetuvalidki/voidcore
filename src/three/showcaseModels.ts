import * as THREE from 'three';
import type { ExhibitId, MaterialFinish } from './types';
import type { ProceduralTextureSet } from './proceduralTextures';

export interface ShowcaseMaterialLibrary {
  primaryBody: THREE.MeshPhysicalMaterial;
  matteFrame: THREE.MeshStandardMaterial;
  brushedMetal: THREE.MeshPhysicalMaterial;
  accentEmissive: THREE.MeshStandardMaterial;
  glassShell: THREE.MeshPhysicalMaterial;
  secondaryTrim: THREE.MeshStandardMaterial;
  applyFinish: (finish: MaterialFinish) => void;
  dispose: () => void;
}

const FINISH_PALETTES: Record<
  MaterialFinish,
  {
    primaryColor: number;
    primaryMetal: number;
    primaryRough: number;
    matteColor: number;
    metalColor: number;
    trimColor: number;
    accentColor: number;
    accentEmissive: number;
    glassTint: number;
  }
> = {
  obsidian: {
    primaryColor: 0x161923,
    primaryMetal: 0.78,
    primaryRough: 0.22,
    matteColor: 0x1e222e,
    metalColor: 0x9aa4b8,
    trimColor: 0x3b4252,
    accentColor: 0x94a3b8,
    accentEmissive: 0x64748b,
    glassTint: 0xe2e8f0,
  },
  titanium: {
    primaryColor: 0x9aa6bc,
    primaryMetal: 0.92,
    primaryRough: 0.16,
    matteColor: 0x262e3d,
    metalColor: 0xe2e8f0,
    trimColor: 0x526078,
    accentColor: 0x7dd3fc,
    accentEmissive: 0x38bdf8,
    glassTint: 0xe0f2fe,
  },
  bronze: {
    primaryColor: 0x9f7144,
    primaryMetal: 0.9,
    primaryRough: 0.24,
    matteColor: 0x241d19,
    metalColor: 0xd9b384,
    trimColor: 0x5c4636,
    accentColor: 0xf59e0b,
    accentEmissive: 0xd97706,
    glassTint: 0xfef3c7,
  },
};

export function createMaterialLibrary(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): ShowcaseMaterialLibrary {
  const init = FINISH_PALETTES.obsidian;

  // Adjacent parts intentionally vary roughness by >= 0.25 and metalness for crisp PBR readability
  const primaryBody = new THREE.MeshPhysicalMaterial({
    color: init.primaryColor,
    metalness: init.primaryMetal,
    roughness: init.primaryRough,
    roughnessMap: textures.brushedMetalRoughness,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
  });

  const matteFrame = new THREE.MeshStandardMaterial({
    color: init.matteColor,
    metalness: 0.22,
    roughness: 0.68,
  });

  const brushedMetal = new THREE.MeshPhysicalMaterial({
    color: init.metalColor,
    metalness: 0.95,
    roughness: 0.16,
    roughnessMap: textures.brushedMetalRoughness,
    clearcoat: 0.4,
    clearcoatRoughness: 0.12,
  });

  const secondaryTrim = new THREE.MeshStandardMaterial({
    color: init.trimColor,
    metalness: 0.6,
    roughness: 0.48,
  });

  const accentEmissive = new THREE.MeshStandardMaterial({
    color: init.accentColor,
    emissive: init.accentEmissive,
    emissiveIntensity: 1.55,
    metalness: 0.35,
    roughness: 0.25,
  });

  const glassShell = new THREE.MeshPhysicalMaterial({
    color: init.glassTint,
    metalness: 0.05,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.92,
    ior: 1.55,
    thickness: 0.6,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const applyFinish = (finish: MaterialFinish) => {
    const p = FINISH_PALETTES[finish];
    primaryBody.color.setHex(p.primaryColor);
    primaryBody.metalness = p.primaryMetal;
    primaryBody.roughness = p.primaryRough;
    matteFrame.color.setHex(p.matteColor);
    brushedMetal.color.setHex(p.metalColor);
    secondaryTrim.color.setHex(p.trimColor);
    accentEmissive.color.setHex(p.accentColor);
    accentEmissive.emissive.setHex(p.accentEmissive);
    glassShell.color.setHex(p.glassTint);
  };

  return {
    primaryBody,
    matteFrame,
    brushedMetal,
    accentEmissive,
    glassShell,
    secondaryTrim,
    applyFinish,
    dispose: () => {
      primaryBody.dispose();
      matteFrame.dispose();
      brushedMetal.dispose();
      secondaryTrim.dispose();
      accentEmissive.dispose();
      glassShell.dispose();
    },
  };
}

/** Helper to create an extruded precision gear shape */
function createGearGeometry(
  teeth: number,
  innerRadius: number,
  rootRadius: number,
  outerRadius: number,
  depth: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.74;
    const p0x = Math.cos(a0) * rootRadius;
    const p0y = Math.sin(a0) * rootRadius;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);
    shape.lineTo(Math.cos(a1) * rootRadius, Math.sin(a1) * rootRadius);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * rootRadius, Math.sin(a4) * rootRadius);
  }
  shape.closePath();

  if (innerRadius > 0.05) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

/** Shared bottom-center stepped exhibition pedestal sitting flush at y = 0 */
function buildPedestal(mats: ShowcaseMaterialLibrary, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();

  const lower = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.24, 0.22, 8), mats.matteFrame);
  lower.position.y = 0.11;
  lower.receiveShadow = true;
  lower.castShadow = castShadow;
  g.add(lower);

  const mid = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.88, 0.14, 8), mats.primaryBody);
  mid.position.y = 0.29;
  mid.receiveShadow = true;
  mid.castShadow = castShadow;
  g.add(mid);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.024, 12, 64), mats.accentEmissive);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.365;
  g.add(trimRing);

  const topPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.54, 0.08, 32), mats.brushedMetal);
  topPlate.position.y = 0.4;
  topPlate.receiveShadow = true;
  topPlate.castShadow = castShadow;
  g.add(topPlate);

  // Subtle recessed dark inlay ring (offset >= 0.02 on Y to prevent Z-fighting)
  const inlay = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.18, 48), mats.matteFrame);
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.y = 0.448;
  inlay.material.polygonOffset = true;
  inlay.material.polygonOffsetFactor = -1;
  inlay.material.polygonOffsetUnits = -1;
  g.add(inlay);

  return g;
}

export interface ExhibitRig {
  group: THREE.Group;
  update: (elapsed: number, dt: number, exploded: number) => void;
}

/** 01. Core Monolith: stepped plinth, 3 counter-rotating gimbal rings, 8 exploding pylons, faceted core prism */
export function buildCoreMonolith(mats: ShowcaseMaterialLibrary, castShadow: boolean): ExhibitRig {
  const root = new THREE.Group();
  root.add(buildPedestal(mats, castShadow));

  const ringOuter = new THREE.Group();
  ringOuter.position.y = 1.95;
  const torus1 = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.055, 16, 72), mats.brushedMetal);
  torus1.castShadow = castShadow;
  ringOuter.add(torus1);
  // Machined cardinal bracket clamps
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), mats.primaryBody);
    clamp.position.set(Math.cos(angle) * 1.38, Math.sin(angle) * 1.38, 0);
    clamp.rotation.z = angle;
    ringOuter.add(clamp);
  }
  root.add(ringOuter);

  const ringMid = new THREE.Group();
  ringMid.position.y = 1.95;
  const torus2 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.036, 16, 64), mats.primaryBody);
  ringMid.add(torus2);
  const accentArc = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.015, 10, 64), mats.accentEmissive);
  ringMid.add(accentArc);
  root.add(ringMid);

  const ringInner = new THREE.Group();
  ringInner.position.y = 1.95;
  const torus3 = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.025, 12, 56), mats.brushedMetal);
  ringInner.add(torus3);
  root.add(ringInner);

  // Central dual faceted obsidian core crystal + glass outer cage
  const coreGroup = new THREE.Group();
  coreGroup.position.y = 1.95;
  const innerEnergy = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mats.accentEmissive);
  coreGroup.add(innerEnergy);

  const crystalShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), mats.glassShell);
  crystalShell.renderOrder = 3;
  coreGroup.add(crystalShell);

  const wireEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.62, 0)),
    new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65 })
  );
  coreGroup.add(wireEdges);
  root.add(coreGroup);

  // 8 precision beveled orbital pylon fins that separate outward in Exploded View
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.24, 0.08);
  finShape.lineTo(0.18, 0.95);
  finShape.lineTo(0, 1.15);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  finGeo.center();

  const pylons: { mesh: THREE.Group; angle: number }[] = [];
  const pylonHolder = new THREE.Group();
  pylonHolder.position.y = 1.12;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI * 2) / 8;
    const pg = new THREE.Group();
    const blade = new THREE.Mesh(finGeo, i % 2 === 0 ? mats.primaryBody : mats.matteFrame);
    blade.castShadow = castShadow;
    blade.rotation.y = Math.PI / 2;
    pg.add(blade);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 0.03), mats.accentEmissive);
    tip.position.set(0.05, 0.1, 0);
    pg.add(tip);
    pg.position.set(Math.cos(angle) * 1.18, 0, Math.sin(angle) * 1.18);
    pg.rotation.y = -angle;
    pylonHolder.add(pg);
    pylons.push({ mesh: pg, angle });
  }
  root.add(pylonHolder);

  return {
    group: root,
    update: (elapsed, _dt, exploded) => {
      const bob = Math.sin(elapsed * 1.4) * 0.06;
      coreGroup.position.y = 1.95 + bob + exploded * 0.65;
      coreGroup.rotation.y = elapsed * 0.65;
      innerEnergy.rotation.x = -elapsed * 0.9;
      crystalShell.rotation.y = -elapsed * 0.35;

      ringOuter.position.y = 1.95 + bob * 0.5;
      ringOuter.rotation.x = Math.sin(elapsed * 0.35) * 0.32 + 0.45;
      ringOuter.rotation.y = elapsed * 0.24;

      ringMid.position.y = 1.95 + bob * 0.7 + exploded * 0.28;
      ringMid.rotation.x = -elapsed * 0.38;
      ringMid.rotation.z = 0.6 + elapsed * 0.16;

      ringInner.position.y = 1.95 + bob + exploded * 0.46;
      ringInner.rotation.y = -elapsed * 0.75;
      ringInner.rotation.x = 1.1 + Math.cos(elapsed * 0.5) * 0.3;

      const rScale = 1.18 + exploded * 0.85;
      pylonHolder.rotation.y = -elapsed * 0.12;
      pylons.forEach(({ mesh, angle }, idx) => {
        mesh.position.x = Math.cos(angle) * rScale;
        mesh.position.z = Math.sin(angle) * rScale;
        mesh.position.y = (idx % 2 === 0 ? 0.08 : -0.05) + exploded * 0.35;
      });
    },
  };
}

/** 02. Software Stack: 4 layered beveled titanium & glass software chassis blades */
export function buildSoftwareStack(mats: ShowcaseMaterialLibrary, castShadow: boolean): ExhibitRig {
  const root = new THREE.Group();
  root.add(buildPedestal(mats, castShadow));

  const stackGroup = new THREE.Group();
  stackGroup.position.y = 0.72;
  const layers: { g: THREE.Group; baseY: number }[] = [];

  for (let i = 0; i < 4; i++) {
    const lg = new THREE.Group();
    const w = 2.05 - i * 0.16;
    const d = 1.48 - i * 0.1;

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.12, d),
      i === 3 ? mats.glassShell : i % 2 === 0 ? mats.primaryBody : mats.matteFrame
    );
    plate.castShadow = castShadow;
    plate.receiveShadow = true;
    lg.add(plate);

    // Metallic rail frame edge
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, d + 0.04), mats.brushedMetal);
    railL.position.x = -w / 2 - 0.01;
    lg.add(railL);
    const railR = railL.clone();
    railR.position.x = w / 2 + 0.01;
    lg.add(railR);

    // Subtle accent status light bar on front edge
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, 0.028, 0.03), mats.accentEmissive);
    bar.position.set(-w * 0.2, 0.01, d / 2 + 0.01);
    lg.add(bar);

    // Top microchip module block
    if (i < 3) {
      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.08, 0.42),
        i === 1 ? mats.brushedMetal : mats.secondaryTrim
      );
      chip.position.set(0.24 - i * 0.12, 0.1, 0);
      lg.add(chip);
    }

    const baseY = i * 0.38;
    lg.position.y = baseY;
    stackGroup.add(lg);
    layers.push({ g: lg, baseY });
  }

  // Four corner alignment vertical guide rods
  const rodGeo = new THREE.CylinderGeometry(0.028, 0.028, 2.25, 16);
  [
    [-0.98, -0.68],
    [0.98, -0.68],
    [-0.98, 0.68],
    [0.98, 0.68],
  ].forEach(([rx, rz]) => {
    const rod = new THREE.Mesh(rodGeo, mats.brushedMetal);
    rod.position.set(rx, 0.85, rz);
    stackGroup.add(rod);
  });

  root.add(stackGroup);

  return {
    group: root,
    update: (elapsed, _dt, exploded) => {
      stackGroup.rotation.y = elapsed * 0.22;
      layers.forEach(({ g, baseY }, i) => {
        g.position.y = baseY + exploded * i * 0.42 + Math.sin(elapsed * 1.4 + i * 0.7) * 0.03;
      });
    },
  };
}

/** 03. Precision Forge: interlocking extruded mechanical gear train */
export function buildServicesForge(mats: ShowcaseMaterialLibrary, castShadow: boolean): ExhibitRig {
  const root = new THREE.Group();
  root.add(buildPedestal(mats, castShadow));

  const assembly = new THREE.Group();
  assembly.position.y = 2.02;

  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 0.14), mats.matteFrame);
  backPlate.position.set(0, 0, -0.35);
  backPlate.castShadow = castShadow;
  assembly.add(backPlate);

  const g1Geo = createGearGeometry(18, 0.32, 0.76, 0.94, 0.22);
  const g1 = new THREE.Mesh(g1Geo, mats.brushedMetal);
  g1.position.set(-0.52, -0.1, 0);
  g1.castShadow = castShadow;
  assembly.add(g1);

  const g1Hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 24), mats.accentEmissive);
  g1Hub.rotation.x = Math.PI / 2;
  g1Hub.position.copy(g1.position);
  assembly.add(g1Hub);

  const g2Geo = createGearGeometry(12, 0.2, 0.5, 0.66, 0.2);
  const g2 = new THREE.Mesh(g2Geo, mats.primaryBody);
  g2.position.set(0.84, 0.32, 0);
  g2.castShadow = castShadow;
  assembly.add(g2);

  const g3Geo = createGearGeometry(10, 0.16, 0.38, 0.52, 0.24);
  const g3 = new THREE.Mesh(g3Geo, mats.secondaryTrim);
  g3.position.set(0.55, -0.68, 0.08);
  g3.castShadow = castShadow;
  assembly.add(g3);

  const outerFrame = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.04, 14, 64), mats.brushedMetal);
  outerFrame.position.z = 0.2;
  assembly.add(outerFrame);

  root.add(assembly);

  return {
    group: root,
    update: (elapsed, _dt, exploded) => {
      assembly.rotation.y = Math.sin(elapsed * 0.28) * 0.26;
      g1.rotation.z = elapsed * 0.45;
      g2.rotation.z = -elapsed * 0.45 * (18 / 12) + 0.2;
      g3.rotation.z = elapsed * 0.45 * (18 / 10);

      g1.position.z = exploded * 0.42;
      g1Hub.position.z = exploded * 0.68;
      g2.position.z = exploded * 0.56;
      g3.position.z = 0.08 + exploded * 0.78;
      backPlate.position.z = -0.35 - exploded * 0.55;
      outerFrame.position.z = 0.2 + exploded * 0.92;
    },
  };
}

/** 04. Arcade Matrix: floating voxel cube core with orbital energy rings */
export function buildArcadeMatrix(mats: ShowcaseMaterialLibrary, castShadow: boolean): ExhibitRig {
  const root = new THREE.Group();
  root.add(buildPedestal(mats, castShadow));

  const matrixGroup = new THREE.Group();
  matrixGroup.position.y = 1.9;

  const voxelGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  const voxels: { mesh: THREE.Mesh; base: THREE.Vector3 }[] = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        const isCenter = x === 0 && y === 0 && z === 0;
        const isCorner = Math.abs(x) + Math.abs(y) + Math.abs(z) === 3;
        if (Math.abs(x) + Math.abs(y) + Math.abs(z) === 2) continue;
        const mat = isCenter
          ? mats.accentEmissive
          : isCorner
          ? mats.brushedMetal
          : mats.primaryBody;
        const m = new THREE.Mesh(voxelGeo, mat);
        const base = new THREE.Vector3(x * 0.42, y * 0.42, z * 0.42);
        m.position.copy(base);
        m.castShadow = castShadow;
        matrixGroup.add(m);
        voxels.push({ mesh: m, base });
      }
    }
  }

  const orbitA = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.028, 12, 64), mats.accentEmissive);
  orbitA.rotation.x = Math.PI / 3;
  matrixGroup.add(orbitA);

  const orbitB = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.022, 12, 64), mats.brushedMetal);
  orbitB.rotation.y = Math.PI / 4;
  orbitB.rotation.x = -Math.PI / 5;
  matrixGroup.add(orbitB);

  root.add(matrixGroup);

  return {
    group: root,
    update: (elapsed, _dt, exploded) => {
      matrixGroup.position.y = 1.9 + Math.sin(elapsed * 1.6) * 0.08;
      matrixGroup.rotation.y = elapsed * 0.35;
      orbitA.rotation.z = elapsed * 0.7;
      orbitB.rotation.z = -elapsed * 0.5;
      const spread = 1 + exploded * 0.95;
      voxels.forEach(({ mesh, base }) => {
        mesh.position.set(base.x * spread, base.y * spread, base.z * spread);
      });
    },
  };
}

/** 05. NFT Vault: museum display plinth holding a beveled crown crystal inside a dome ring */
export function buildNftGallery(mats: ShowcaseMaterialLibrary, castShadow: boolean): ExhibitRig {
  const root = new THREE.Group();
  root.add(buildPedestal(mats, castShadow));

  const trophy = new THREE.Group();
  trophy.position.y = 1.75;

  const baseCup = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.85, 0.28, 6), mats.primaryBody);
  baseCup.position.y = -0.95;
  baseCup.castShadow = castShadow;
  trophy.add(baseCup);

  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 0), mats.glassShell);
  gem.renderOrder = 3;
  trophy.add(gem);

  const innerCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mats.accentEmissive);
  trophy.add(innerCore);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 14, 64), mats.brushedMetal);
  halo.rotation.x = Math.PI / 2;
  trophy.add(halo);

  const domeFrame = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.024, 12, 64), mats.secondaryTrim);
  trophy.add(domeFrame);

  // Subtle vertical crystal spires
  const spireGeo = new THREE.ConeGeometry(0.11, 0.55, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const s = new THREE.Mesh(spireGeo, mats.brushedMetal);
    s.position.set(Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95);
    trophy.add(s);
  }

  root.add(trophy);

  return {
    group: root,
    update: (elapsed, _dt, exploded) => {
      trophy.rotation.y = elapsed * 0.34;
      gem.position.y = Math.sin(elapsed * 1.5) * 0.08 + exploded * 0.35;
      innerCore.position.y = gem.position.y;
      innerCore.rotation.x = -elapsed * 0.8;
      halo.position.y = -0.15 - exploded * 0.25;
      domeFrame.rotation.z = elapsed * 0.25;
      domeFrame.scale.setScalar(1 + exploded * 0.35);
    },
  };
}

/** 06. Ledger Safe: cryptographic hardware lock ring & layered tumbler core */
export function buildLedgerVault(mats: ShowcaseMaterialLibrary, castShadow: boolean): ExhibitRig {
  const root = new THREE.Group();
  root.add(buildPedestal(mats, castShadow));

  const vault = new THREE.Group();
  vault.position.y = 1.82;

  const casing = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.38, 32), mats.primaryBody);
  casing.rotation.x = Math.PI / 2;
  casing.castShadow = castShadow;
  vault.add(casing);

  const dialOuter = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.08, 16, 48), mats.brushedMetal);
  dialOuter.position.z = 0.22;
  vault.add(dialOuter);

  const dialInner = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.16, 8), mats.matteFrame);
  dialInner.rotation.x = Math.PI / 2;
  dialInner.position.z = 0.26;
  vault.add(dialInner);

  const keyBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.1), mats.accentEmissive);
  keyBar.position.z = 0.34;
  vault.add(keyBar);

  // Locking radial spokes
  const spokes = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 12), mats.brushedMetal);
    spoke.position.set(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0.2);
    spoke.rotation.z = a - Math.PI / 2;
    spokes.add(spoke);
  }
  vault.add(spokes);

  root.add(vault);

  return {
    group: root,
    update: (elapsed, _dt, exploded) => {
      vault.rotation.y = Math.sin(elapsed * 0.3) * 0.32;
      dialOuter.rotation.z = elapsed * 0.28;
      dialInner.rotation.z = -elapsed * 0.5;
      keyBar.rotation.z = -elapsed * 0.5;
      spokes.rotation.z = elapsed * 0.18;

      dialOuter.position.z = 0.22 + exploded * 0.35;
      spokes.position.z = exploded * 0.5;
      dialInner.position.z = 0.26 + exploded * 0.65;
      keyBar.position.z = 0.34 + exploded * 0.85;
    },
  };
}

export function buildAllExhibits(
  mats: ShowcaseMaterialLibrary,
  castShadow: boolean
): Record<ExhibitId, ExhibitRig> {
  return {
    core: buildCoreMonolith(mats, castShadow),
    marketplace: buildSoftwareStack(mats, castShadow),
    services: buildServicesForge(mats, castShadow),
    games: buildArcadeMatrix(mats, castShadow),
    gallery: buildNftGallery(mats, castShadow),
    vault: buildLedgerVault(mats, castShadow),
  };
}

/** Architectural exhibition floor + distant perimeter fins + instanced floating orbital shards */
export function buildExhibitionEnvironment(
  textures: ProceduralTextureSet,
  mats: ShowcaseMaterialLibrary
): {
  group: THREE.Group;
  update: (elapsed: number) => void;
  dispose: () => void;
} {
  const env = new THREE.Group();

  // Wide exhibition floor (horizon-matched fog fades edges smoothly)
  const floorGeo = new THREE.CircleGeometry(36, 72);
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.floorColor,
    metalness: 0.42,
    roughness: 0.58,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  env.add(floor);

  // Soft contact shadow directly under pedestal (offset >= 0.015 to avoid Z-fighting)
  const shadowGeo = new THREE.PlaneGeometry(6.8, 6.8);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  env.add(shadowPlane);

  // 8 architectural showroom perimeter fin columns framing the distant space
  const finCount = 8;
  const finGeo = new THREE.BoxGeometry(0.32, 9.5, 1.35);
  const stripGeo = new THREE.BoxGeometry(0.05, 7.6, 0.05);
  for (let i = 0; i < finCount; i++) {
    const angle = (i * Math.PI * 2) / finCount + Math.PI / 6;
    const radius = 14.5;
    const colGroup = new THREE.Group();
    const col = new THREE.Mesh(finGeo, mats.matteFrame);
    col.position.y = 4.75;
    colGroup.add(col);
    const strip = new THREE.Mesh(stripGeo, mats.accentEmissive);
    strip.position.set(0, 4.4, -0.69);
    colGroup.add(strip);
    colGroup.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    colGroup.lookAt(0, 0, 0);
    env.add(colGroup);
  }

  // Instanced ambient architectural shards floating gracefully around the showroom
  const shardCount = 64;
  const shardGeo = new THREE.OctahedronGeometry(0.065, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7e6,
    metalness: 0.85,
    roughness: 0.2,
  });
  const shards = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  const dummy = new THREE.Object3D();
  const shardData = Array.from({ length: shardCount }, (_, i) => {
    const seed = (i + 1) * 1.6180339;
    return {
      radius: 3.1 + (seed % 5.4),
      angle: (i / shardCount) * Math.PI * 2,
      height: 0.8 + ((i * 0.73) % 4.6),
      speed: 0.08 + ((i * 0.13) % 0.16),
      scale: 0.6 + ((i * 0.29) % 1.1),
      phase: i * 0.62,
    };
  });
  const tint = new THREE.Color();
  shardData.forEach((_, i) => {
    tint.setHex(i % 6 === 0 ? 0x7dd3fc : 0x94a3b8);
    shards.setColorAt(i, tint);
  });
  if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
  shards.frustumCulled = false;
  env.add(shards);

  const update = (elapsed: number) => {
    for (let i = 0; i < shardCount; i++) {
      const s = shardData[i];
      const a = s.angle + elapsed * s.speed;
      dummy.position.set(
        Math.cos(a) * s.radius,
        s.height + Math.sin(elapsed * 0.9 + s.phase) * 0.28,
        Math.sin(a) * s.radius
      );
      dummy.rotation.set(elapsed * 0.4 + s.phase, elapsed * 0.6, 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
  };

  update(0);
  shards.computeBoundingSphere();

  return {
    group: env,
    update,
    dispose: () => {
      floorGeo.dispose();
      floorMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      finGeo.dispose();
      stripGeo.dispose();
      shardGeo.dispose();
      shardMat.dispose();
    },
  };
}
