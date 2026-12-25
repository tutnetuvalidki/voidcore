import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { WOW_COPY } from '../data/wowI18n';
import { buildUniverseGraph, type UniverseNode } from '../utils/wowLogic';
import type { DeveloperTeam, Language, PageRoute, PublicProfile, SoftwareProduct } from '../types';

interface UniverseGraph3DProps {
  language: Language;
  developers: PublicProfile[];
  teams: DeveloperTeam[];
  software: SoftwareProduct[];
  onNavigate: (route: PageRoute, param?: string) => void;
}

export function UniverseGraph3D({
  language,
  developers,
  teams,
  software,
  onNavigate,
}: UniverseGraph3DProps) {
  const wc = WOW_COPY[language];
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<UniverseNode | null>(null);

  const graph = useMemo(
    () => buildUniverseGraph({ developers, teams, software }),
    [developers, teams, software]
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const width = Math.max(320, host.clientWidth);
    const height = Math.max(360, host.clientHeight || 480);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#05070c');
    scene.fog = new THREE.FogExp2('#05070c', 0.032);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 120);
    camera.position.set(0, 7.2, 16.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5;
    controls.maxDistance = 32;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.45;

    // Lights
    scene.add(new THREE.AmbientLight('#cbd5e1', 0.55));
    const keyLight = new THREE.PointLight('#7DD3FC', 42, 40, 1.4);
    keyLight.position.set(0, 4, 0);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.2);
    rimLight.position.set(-10, 12, -8);
    scene.add(rimLight);

    // Core glowing singularity
    const coreGeo = new THREE.OctahedronGeometry(0.9, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: '#7DD3FC',
      emissive: '#7DD3FC',
      emissiveIntensity: 1.4,
      metalness: 0.85,
      roughness: 0.18,
      wireframe: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    scene.add(coreMesh);

    // Orbital reference rings
    const ringGeos: THREE.BufferGeometry[] = [];
    const ringMats: THREE.Material[] = [];
    [2.4, 5.2, 8.8].forEach((r, idx) => {
      const rg = new THREE.TorusGeometry(r, 0.014, 8, 96);
      const rm = new THREE.MeshBasicMaterial({
        color: idx === 0 ? '#F59E0B' : idx === 1 ? '#06B6D4' : '#7DD3FC',
        transparent: true,
        opacity: 0.22,
      });
      const ring = new THREE.Mesh(rg, rm);
      ring.rotation.x = Math.PI / 2;
      scene.add(ring);
      ringGeos.push(rg);
      ringMats.push(rm);
    });

    // Ambient starfield
    const starCount = 420;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const rad = 16 + Math.random() * 28;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = rad * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = rad * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: '#e2e8f0', size: 0.08, transparent: true, opacity: 0.65 });
    scene.add(new THREE.Points(starGeo, starMat));

    // Nodes
    const nodeById = new Map<string, UniverseNode>();
    const pickableMeshes: THREE.Mesh[] = [];
    const nodeGeos: THREE.BufferGeometry[] = [];
    const nodeMats: THREE.Material[] = [];

    graph.nodes.forEach((node) => {
      nodeById.set(node.id, node);
      const geo =
        node.kind === 'team'
          ? new THREE.OctahedronGeometry(node.radius, 0)
          : node.kind === 'software'
            ? new THREE.BoxGeometry(node.radius * 1.6, node.radius * 1.6, node.radius * 1.6)
            : new THREE.SphereGeometry(node.radius, 20, 20);
      const mat = new THREE.MeshStandardMaterial({
        color: node.colorHex,
        emissive: node.colorHex,
        emissiveIntensity: 0.55,
        metalness: 0.4,
        roughness: 0.25,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(node.x, node.y, node.z);
      mesh.userData = { nodeId: node.id };
      scene.add(mesh);
      pickableMeshes.push(mesh);
      nodeGeos.push(geo);
      nodeMats.push(mat);
    });

    // Edges
    const lineGeos: THREE.BufferGeometry[] = [];
    const lineMats: THREE.Material[] = [];
    graph.edges.forEach((edge) => {
      const a = nodeById.get(edge.fromId);
      const b = nodeById.get(edge.toId);
      if (!a || !b) return;
      const lg = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(a.x, a.y, a.z),
        new THREE.Vector3(b.x, b.y, b.z),
      ]);
      const lm = new THREE.LineBasicMaterial({ color: edge.colorHex, transparent: true, opacity: 0.35 });
      scene.add(new THREE.Line(lg, lm));
      lineGeos.push(lg);
      lineMats.push(lm);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickableMeshes);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.nodeId as string;
        const found = nodeById.get(hitId) || null;
        setSelected(found);
        controls.autoRotate = false;
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const onResize = () => {
      if (!host) return;
      const w = Math.max(320, host.clientWidth);
      const h = Math.max(360, host.clientHeight || 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const startTime = performance.now();
    let rafId = 0;
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const t = (now - startTime) * 0.001;
      coreMesh.rotation.y = t * 0.5;
      coreMesh.rotation.x = t * 0.25;
      pickableMeshes.forEach((m, idx) => {
        m.rotation.y = t * 0.4 + idx * 0.1;
      });
      controls.update();
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      ringGeos.forEach((g) => g.dispose());
      ringMats.forEach((m) => m.dispose());
      nodeGeos.forEach((g) => g.dispose());
      nodeMats.forEach((m) => m.dispose());
      lineGeos.forEach((g) => g.dispose());
      lineMats.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [graph]);

  const handleJump = (node: UniverseNode) => {
    if (node.kind === 'developer') onNavigate('developer-profile', node.refId);
    else if (node.kind === 'software') onNavigate('software-detail', node.refId);
    else onNavigate('developers');
  };

  return (
    <div className="space-y-4">
      <div className="vc-surface rounded-2xl overflow-hidden border border-white/[0.1] relative">
        <div ref={hostRef} className="w-full h-[460px] md:h-[520px] bg-[#05070c]" />

        <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="px-3 py-1.5 rounded-lg bg-[#0E1116]/90 border border-white/[0.1] text-[11px] font-mono text-[#E6E9F0] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#7DD3FC]" />
            <span>{wc.universeHint}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg bg-[#0E1116]/90 border border-white/[0.1] text-[11px] font-mono text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              {wc.universeLegendDev}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 rotate-45" />
              {wc.universeLegendTeam}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0284C7]" />
              {wc.universeLegendSw}
            </span>
          </div>
        </div>

        {selected && (
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:min-w-[280px] p-4 rounded-xl bg-[#131821]/95 border border-white/[0.14] flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider" style={{ color: selected.colorHex }}>
                {selected.kind}
              </div>
              <div className="font-display text-base font-semibold text-[#F1F5F9] truncate">{selected.label}</div>
              <div className="text-xs text-[#94A3B8] truncate">{selected.subtitle}</div>
            </div>
            <button
              type="button"
              onClick={() => handleJump(selected)}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>{wc.universeOpen}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
