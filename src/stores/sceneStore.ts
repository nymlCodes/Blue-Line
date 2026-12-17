import { create } from 'zustand';

export type RouteMode = 'home' | 'explore' | 'car-detail';
export type WebGLStatus = 'pending' | 'active' | 'unsupported' | 'error';
export type TransitionPhase = 'idle' | 'exiting' | 'entering';

export function resolveRouteFromLocation(
  pathname: string | null | undefined,
  rawSlug: string | string[] | undefined
): { routeMode: RouteMode; slug: string | null } {
  const slug = Array.isArray(rawSlug) ? rawSlug[0] ?? null : rawSlug ?? null;
  if (pathname?.startsWith('/explore')) {
    return { routeMode: 'explore', slug };
  }
  if (pathname?.startsWith('/cars/') && slug) {
    return { routeMode: 'car-detail', slug };
  }
  return { routeMode: 'home', slug };
}

export interface RendererMemoryStats {
  geometries: number;
  textures: number;
  programs: number;
  calls: number;
  triangles: number;
  jsHeapMb: number | null;
}

interface SceneState {
  routeMode: RouteMode;
  activeSlug: string | null;
  transitionPhase: TransitionPhase;
  transitionTarget: string | null;
  webglStatus: WebGLStatus;
  webglFailureReason: string | null;
  contextLost: boolean;
  canvasMountCount: number;
  canvasDomId: string | null;
  hoveredVehicle: boolean;
  motionPaused: boolean;
  focusMode: boolean;
  debugHudOpen: boolean;
  cloneTestEnabled: boolean;
  rendererMemory: RendererMemoryStats;
  setRouteState: (routeMode: RouteMode, activeSlug: string | null) => void;
  setTransitionPhase: (phase: TransitionPhase, target?: string | null) => void;
  registerCanvasMount: (domId: string) => void;
  setWebGLFallback: (status: 'unsupported' | 'error', reason: string) => void;
  setContextLost: (lost: boolean) => void;
  setHoveredVehicle: (hovered: boolean) => void;
  setMotionPaused: (paused: boolean) => void;
  setFocusMode: (focused: boolean) => void;
  setDebugHudOpen: (open: boolean) => void;
  setCloneTestEnabled: (enabled: boolean) => void;
  updateRendererMemory: (stats: RendererMemoryStats) => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  routeMode: 'home',
  activeSlug: null,
  transitionPhase: 'idle',
  transitionTarget: null,
  webglStatus: 'pending',
  webglFailureReason: null,
  contextLost: false,
  canvasMountCount: 0,
  canvasDomId: null,
  hoveredVehicle: false,
  motionPaused: false,
  focusMode: false,
  debugHudOpen: true,
  cloneTestEnabled: false,
  rendererMemory: {
    geometries: 0,
    textures: 0,
    programs: 0,
    calls: 0,
    triangles: 0,
    jsHeapMb: null,
  },

  setRouteState: (routeMode, activeSlug) =>
    set({
      routeMode,
      activeSlug,
      hoveredVehicle: false,
      motionPaused: false,
      focusMode: false,
      cloneTestEnabled: false,
    }),

  setTransitionPhase: (transitionPhase, transitionTarget = null) =>
    set({
      transitionPhase,
      transitionTarget,
    }),

  registerCanvasMount: (domId) =>
    set((state) => ({
      webglStatus: 'active',
      webglFailureReason: null,
      canvasMountCount: state.canvasMountCount + 1,
      canvasDomId: domId,
    })),

  setWebGLFallback: (webglStatus, webglFailureReason) =>
    set({
      webglStatus,
      webglFailureReason,
    }),

  setContextLost: (contextLost) => set({ contextLost }),
  setHoveredVehicle: (hoveredVehicle) => set({ hoveredVehicle }),
  setMotionPaused: (motionPaused) => set({ motionPaused }),
  setFocusMode: (focusMode) => set({ focusMode }),
  setDebugHudOpen: (debugHudOpen) => set({ debugHudOpen }),
  setCloneTestEnabled: (cloneTestEnabled) => set({ cloneTestEnabled }),
  updateRendererMemory: (rendererMemory) => set({ rendererMemory }),
}));
