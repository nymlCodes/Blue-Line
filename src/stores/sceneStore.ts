import { create } from 'zustand';

export type RouteMode = 'home' | 'explore' | 'car-detail';
export type WebGLStatus = 'pending' | 'active' | 'unsupported' | 'error';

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
  webglStatus: WebGLStatus;
  webglFailureReason: string | null;
  contextLost: boolean;
  canvasMountCount: number;
  canvasDomId: string | null;
  hoveredVehicle: boolean;
  focusMode: boolean;
  cloneTestEnabled: boolean;
  rendererMemory: RendererMemoryStats;
  setRouteState: (routeMode: RouteMode, activeSlug: string | null) => void;
  registerCanvasMount: (domId: string) => void;
  setWebGLFallback: (status: 'unsupported' | 'error', reason: string) => void;
  setContextLost: (lost: boolean) => void;
  setHoveredVehicle: (hovered: boolean) => void;
  setFocusMode: (focused: boolean) => void;
  setCloneTestEnabled: (enabled: boolean) => void;
  updateRendererMemory: (stats: RendererMemoryStats) => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  routeMode: 'home',
  activeSlug: null,
  webglStatus: 'pending',
  webglFailureReason: null,
  contextLost: false,
  canvasMountCount: 0,
  canvasDomId: null,
  hoveredVehicle: false,
  focusMode: false,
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
      focusMode: false,
      cloneTestEnabled: false,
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
  setFocusMode: (focusMode) => set({ focusMode }),
  setCloneTestEnabled: (cloneTestEnabled) => set({ cloneTestEnabled }),
  updateRendererMemory: (rendererMemory) => set({ rendererMemory }),
}));
