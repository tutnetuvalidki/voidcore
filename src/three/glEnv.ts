import * as THREE from 'three';

/**
 * Detect software WebGL (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
 * Used strictly for rendering cost (pixel ratio, antialiasing, shadows, pacing)
 * while keeping scene geometry, lighting, and UI identical on every device.
 */
export function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface PacedScheduler {
  afterDraw: (cb: () => void) => void;
  cancel: () => void;
  getFrameId: () => number;
  setFrameId: (id: number) => void;
}

/**
 * Schedules the next software-WebGL frame only after the GPU fence completes,
 * plus an 80ms breathing gap so the main thread and DOM stay responsive.
 */
export function createPacedScheduler(renderer: THREE.WebGLRenderer): PacedScheduler {
  let frameId = 0;
  let timerId = 0;
  let disposed = false;

  const afterDraw = (cb: () => void) => {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      timerId = window.setTimeout(() => {
        if (!disposed) cb();
      }, 95);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        timerId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        timerId = window.setTimeout(() => {
          if (!disposed) cb();
        }, 80);
      }
    };
    timerId = window.setTimeout(poll, 6);
  };

  const cancel = () => {
    disposed = true;
    if (frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    if (timerId) {
      clearTimeout(timerId);
      timerId = 0;
    }
  };

  return {
    afterDraw,
    cancel,
    getFrameId: () => frameId,
    setFrameId: (id: number) => {
      frameId = id;
    },
  };
}
