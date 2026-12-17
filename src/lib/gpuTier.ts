import type { QualityTier } from '@/config/quality';

export interface WebGLProbeResult {
  supported: boolean;
  rendererLabel: string;
}

export interface HardwareCapabilities {
  initialTier: QualityTier;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  rendererLabel: string;
  webglSupported: boolean;
}

/**
 * Probes WebGL2/WebGL1 availability using a disposable offscreen canvas.
 * Single shared probe consumed by both PersistentCanvas pre-flight and GPU tiering.
 */
export function probeWebGLSupport(): WebGLProbeResult {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { supported: false, rendererLabel: 'ssr' };
  }

  let probeCanvas: HTMLCanvasElement | null = null;
  try {
    probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ??
      probeCanvas.getContext('webgl') ??
      probeCanvas.getContext('experimental-webgl');

    if (!gl || !('getParameter' in gl)) {
      return { supported: false, rendererLabel: 'unavailable' };
    }

    let rendererLabel = 'unknown';
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugExt) {
      rendererLabel = String(
        gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) ?? 'unknown'
      );
    }

    // Release temporary probe context immediately so no extra GPU context lingers
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { supported: true, rendererLabel };
  } catch {
    return { supported: false, rendererLabel: 'probe-error' };
  } finally {
    probeCanvas = null;
  }
}

export function detectHardwareCapabilities(): HardwareCapabilities {
  if (typeof window === 'undefined') {
    return {
      initialTier: 'balanced',
      isMobile: false,
      prefersReducedMotion: false,
      rendererLabel: 'ssr',
      webglSupported: false,
    };
  }

  const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const isSmallViewport = window.innerWidth < 768;
  const isMobile = isCoarsePointer || isSmallViewport;
  const prefersReducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 4;
  const { supported: webglSupported, rendererLabel } = probeWebGLSupport();

  const lowerRenderer = rendererLabel.toLowerCase();
  const isSoftwareOrLow =
    !webglSupported ||
    lowerRenderer.includes('swiftshader') ||
    lowerRenderer.includes('llvmpipe') ||
    deviceMemory <= 2 ||
    cores <= 2;

  let initialTier: QualityTier = 'high';
  if (isSoftwareOrLow) {
    initialTier = 'low';
  } else if (isMobile || deviceMemory <= 4 || cores <= 4) {
    initialTier = 'balanced';
  }

  return {
    initialTier,
    isMobile,
    prefersReducedMotion,
    rendererLabel,
    webglSupported,
  };
}
