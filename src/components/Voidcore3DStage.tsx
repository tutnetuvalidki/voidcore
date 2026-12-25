import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createPacedScheduler, detectSoftwareGl } from '../three/glEnv';
import { createProceduralTextures } from '../three/proceduralTextures';
import {
  buildAllExhibits,
  buildExhibitionEnvironment,
  createMaterialLibrary,
} from '../three/showcaseModels';
import { EXHIBIT_DEFINITIONS, type ExhibitId, type MaterialFinish } from '../three/types';

interface Voidcore3DStageProps {
  activeExhibit: ExhibitId;
  finish: MaterialFinish;
  exploded: number;
  autoRotate: boolean;
  interactive: boolean;
  resetSignal: number;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

/**
 * Full-viewport real-time Three.js PBR Exhibition Stage.
 * Isolated WebGL canvas lifecycle: React state changes flow through refs so
 * the renderer is never torn down or re-created during navigation.
 */
export function Voidcore3DStage({
  activeExhibit,
  finish,
  exploded,
  autoRotate,
  interactive,
  resetSignal,
}: Voidcore3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({
    activeExhibit,
    finish,
    exploded,
    autoRotate,
    interactive,
    cameraGoalActive: true,
    lastExhibit: activeExhibit,
    lastInteractive: interactive,
    lastReset: resetSignal,
    scrollFactor: 0,
  });

  useEffect(() => {
    const s = stateRef.current;
    if (
      s.lastExhibit !== activeExhibit ||
      s.lastInteractive !== interactive ||
      s.lastReset !== resetSignal
    ) {
      s.cameraGoalActive = true;
      s.lastExhibit = activeExhibit;
      s.lastInteractive = interactive;
      s.lastReset = resetSignal;
    }
    s.activeExhibit = activeExhibit;
    s.finish = finish;
    s.exploded = exploded;
    s.autoRotate = autoRotate;
    s.interactive = interactive;
  }, [activeExhibit, finish, exploded, autoRotate, interactive, resetSignal]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090e);
    scene.fog = new THREE.FogExp2(0x07090e, 0.036);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      100
    );
    const initialDef = EXHIBIT_DEFINITIONS.find((d) => d.id === stateRef.current.activeExhibit) || EXHIBIT_DEFINITIONS[0];
    const initCam = stateRef.current.interactive ? initialDef.camera : initialDef.ambientCamera;
    camera.position.set(...initCam.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initCam.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = 0.22;
    controls.autoRotate = !isSoftwareGl && stateRef.current.autoRotate;
    controls.autoRotateSpeed = 0.55;
    controls.addEventListener('start', () => {
      stateRef.current.cameraGoalActive = false;
    });
    controls.update();

    // Balanced warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xaecbff, 0x0a0d14, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff0e0, 2.55);
    keyLight.position.set(6.5, 9.5, 6.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      const d = 6;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Focused rim backlight separating dark obsidian silhouettes from horizon
    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.45);
    rimLight.position.set(-4.8, 3.8, -6.5);
    scene.add(rimLight);

    const fillRim = new THREE.DirectionalLight(0x74a5ff, 1.15);
    fillRim.position.set(-6.0, 2.8, 4.5);
    scene.add(fillRim);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxA = new THREE.RectAreaLight(0xffffff, 2.4, 5, 2);
      softboxA.position.set(4.5, 5.2, 1.5);
      softboxA.lookAt(0, 1.4, 0);
      scene.add(softboxA);
    }

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const mats = createMaterialLibrary(textures, isSoftwareGl);
    mats.applyFinish(stateRef.current.finish);

    const environment = buildExhibitionEnvironment(textures, mats);
    scene.add(environment.group);

    const exhibits = buildAllExhibits(mats, !isSoftwareGl);
    const exhibitScales: Record<ExhibitId, number> = {
      core: 1,
      marketplace: 0.001,
      services: 0.001,
      games: 0.001,
      gallery: 0.001,
      vault: 0.001,
    };

    (Object.keys(exhibits) as ExhibitId[]).forEach((id) => {
      const active = id === stateRef.current.activeExhibit;
      exhibits[id].group.visible = active;
      exhibitScales[id] = active ? 1 : 0.001;
      exhibits[id].group.scale.setScalar(exhibitScales[id]);
      scene.add(exhibits[id].group);
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let appliedFinish = stateRef.current.finish;
    let currentExploded = stateRef.current.exploded;
    let elapsed = 0;
    let lastNow = performance.now();
    let paused = document.hidden;

    const onVisibility = () => {
      paused = document.hidden;
    };
    const onScroll = () => {
      stateRef.current.scrollFactor = Math.min(1, window.scrollY / 900);
    };
    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    const scheduler = createPacedScheduler(renderer);

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      if (!paused) {
        if (!prefersReduced) {
          elapsed += dt;
        }

        const st = stateRef.current;

        // Live PBR material finish switch
        if (appliedFinish !== st.finish) {
          mats.applyFinish(st.finish);
          appliedFinish = st.finish;
        }

        // Update rim accent light to complement selected material finish
        if (st.finish === 'titanium') rimLight.color.setHex(0x7dd3fc);
        else if (st.finish === 'bronze') rimLight.color.setHex(0xf59e0b);
        else rimLight.color.setHex(0x94a3b8);

        currentExploded = THREE.MathUtils.damp(currentExploded, st.exploded, 5.5, dt);

        // Smooth exhibit scale swap
        (Object.keys(exhibits) as ExhibitId[]).forEach((id) => {
          const isTarget = id === st.activeExhibit;
          const next = THREE.MathUtils.damp(exhibitScales[id], isTarget ? 1 : 0, 7.5, dt);
          exhibitScales[id] = next;
          const g = exhibits[id].group;
          if (next > 0.01) {
            g.visible = true;
            g.scale.setScalar(next);
            exhibits[id].update(elapsed, dt, currentExploded);
          } else {
            g.visible = false;
          }
        });

        environment.update(elapsed);

        controls.autoRotate = !isSoftwareGl && !prefersReduced && st.autoRotate;
        controls.enabled = st.interactive;

        if (st.cameraGoalActive) {
          const def = EXHIBIT_DEFINITIONS.find((d) => d.id === st.activeExhibit) || EXHIBIT_DEFINITIONS[0];
          const camCfg = st.interactive ? def.camera : def.ambientCamera;
          const scrollDrift = st.interactive ? 0 : st.scrollFactor * 0.9;
          _targetPos.set(camCfg.pos[0], camCfg.pos[1] + scrollDrift * 0.65, camCfg.pos[2] + scrollDrift);
          _targetLook.set(camCfg.target[0], camCfg.target[1], camCfg.target[2]);

          const dampRate = isSoftwareGl ? 12 : 4.2;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, dampRate, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, dampRate, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, dampRate, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, dampRate, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, dampRate, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, dampRate, dt);

          if (camera.position.distanceTo(_targetPos) < 0.025) {
            st.cameraGoalActive = false;
          }
        }

        controls.update();
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        scheduler.afterDraw(tick);
      } else {
        scheduler.setFrameId(requestAnimationFrame(tick));
      }
    };

    // Kick off first render frame cleanly
    if (isSoftwareGl) {
      renderer.render(scene, camera);
      scheduler.afterDraw(tick);
    } else {
      scheduler.setFrameId(requestAnimationFrame(tick));
    }

    return () => {
      scheduler.cancel();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      environment.dispose();
      mats.dispose();
      textures.dispose();
      envTarget.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 72% 38%, rgba(125, 211, 252, 0.14), transparent 65%), #0E1116',
        }}
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      className={`fixed inset-0 ${
        interactive ? 'z-20 cursor-grab active:cursor-grabbing' : 'z-0 pointer-events-none'
      }`}
      aria-label="Interactive 3D VOIDCORE exhibition"
    >
      <div ref={mountRef} className="w-full h-full" />
      {/* Subtle directional scrim only when 2D page overlay is visible for crisp AA text legibility */}
      {!interactive && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(7, 9, 14, 0.72) 0%, rgba(7, 9, 14, 0.28) 46%, rgba(7, 9, 14, 0.12) 100%)',
          }}
        />
      )}
    </div>
  );
}
