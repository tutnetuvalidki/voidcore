import * as THREE from 'three';

export interface ProceduralTextureSet {
  floorColor: THREE.CanvasTexture;
  brushedMetalRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates zero-404 procedural studio textures on Canvas2D.
 * Color textures use SRGBColorSpace; data/roughness maps remain linear.
 */
export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(maxAnisotropy || 1, 8));

  // 1. Exhibition showroom floor texture (radial precision ticks + subtle architectural rings)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 1024;
  floorCanvas.height = 1024;
  const fCtx = floorCanvas.getContext('2d')!;
  const fc = 512;

  const baseGrad = fCtx.createRadialGradient(fc, fc, 30, fc, fc, 512);
  baseGrad.addColorStop(0, '#1C2331');
  baseGrad.addColorStop(0.32, '#141923');
  baseGrad.addColorStop(0.7, '#10141C');
  baseGrad.addColorStop(1, '#0E1116');
  fCtx.fillStyle = baseGrad;
  fCtx.fillRect(0, 0, 1024, 1024);

  // Subtle architectural tile grid
  fCtx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
  fCtx.lineWidth = 1;
  const step = 64;
  for (let i = 0; i <= 1024; i += step) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i, 1024);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, i);
    fCtx.lineTo(1024, i);
    fCtx.stroke();
  }

  // Concentric calibrated exhibition stage rings
  const ringRadii = [120, 185, 260, 345, 430];
  ringRadii.forEach((r, idx) => {
    fCtx.beginPath();
    fCtx.arc(fc, fc, r, 0, Math.PI * 2);
    fCtx.strokeStyle = idx === 1 ? 'rgba(125, 211, 252, 0.24)' : 'rgba(226, 232, 240, 0.065)';
    fCtx.lineWidth = idx === 1 ? 2 : 1;
    fCtx.stroke();
  });

  // Fine radial compass degree ticks
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const r0 = isMajor ? 172 : 180;
    const r1 = 192;
    fCtx.beginPath();
    fCtx.moveTo(fc + Math.cos(rad) * r0, fc + Math.sin(rad) * r0);
    fCtx.lineTo(fc + Math.cos(rad) * r1, fc + Math.sin(rad) * r1);
    fCtx.strokeStyle = isMajor ? 'rgba(244, 246, 250, 0.16)' : 'rgba(255, 255, 255, 0.055)';
    fCtx.lineWidth = isMajor ? 1.5 : 1;
    fCtx.stroke();
  }

  const floorColor = new THREE.CanvasTexture(floorCanvas);
  floorColor.colorSpace = THREE.SRGBColorSpace;
  floorColor.anisotropy = aniso;

  // 2. Brushed anisotropic metal roughness grain (linear space)
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 256;
  metalCanvas.height = 256;
  const mCtx = metalCanvas.getContext('2d')!;
  mCtx.fillStyle = '#4A4A4A';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 1) {
    const shade = 52 + Math.floor(Math.sin(y * 1.7) * 14 + ((y * 37) % 23));
    mCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    mCtx.fillRect(0, y, 256, 1);
  }
  const brushedMetalRoughness = new THREE.CanvasTexture(metalCanvas);
  brushedMetalRoughness.wrapS = THREE.RepeatWrapping;
  brushedMetalRoughness.wrapT = THREE.RepeatWrapping;
  brushedMetalRoughness.repeat.set(2, 2);
  brushedMetalRoughness.anisotropy = aniso;

  // 3. Soft radial contact shadow decal
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sg = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
  sg.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  sg.addColorStop(0.45, 'rgba(0, 0, 0, 0.34)');
  sg.addColorStop(0.75, 'rgba(0, 0, 0, 0.1)');
  sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  return {
    floorColor,
    brushedMetalRoughness,
    contactShadow,
    dispose: () => {
      floorColor.dispose();
      brushedMetalRoughness.dispose();
      contactShadow.dispose();
    },
  };
}
