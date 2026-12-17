/**
 * Centralized BLUE LINE Design & Motion Tokens.
 * Single source of truth shared across Tailwind CSS variables, Framer Motion,
 * GSAP timelines, and Three.js materials/lighting.
 */

export const BRAND_IDENTITY = {
  name: 'BLUE LINE',
  tagline: 'BEYOND THE DRIVE.',
  heroVehicleSlug: 'bugatti-veyron-grand-sport',
} as const;

export const COLOR_TOKENS = {
  // Core Brand Palette
  deepBlack: '#04060A',
  obsidianSurface: '#090D16',
  carbonSurface: '#111827',
  electricBlue: '#0088FF',
  electricBlueBright: '#38A8FF',
  electricBlueGlow: '#0055CC',
  metallicSilver: '#C8D1DC',
  silverMuted: '#7B8798',
  pureWhite: '#F4F7FB',

  // UI Borders & Overlays
  hairlineBorder: 'rgba(200, 209, 220, 0.14)',
  blueBorder: 'rgba(0, 136, 255, 0.38)',
  glassSurface: 'rgba(9, 13, 22, 0.72)',
} as const;

export const MOTION_TOKENS = {
  durations: {
    fast: 0.25,
    normal: 0.45,
    cinematic: 0.85,
    routeTransition: 0.4,
  },
  easings: {
    // Smooth architectural deceleration
    cinematicCss: 'cubic-bezier(0.22, 1, 0.36, 1)',
    cinematicTuple: [0.22, 1, 0.36, 1] as const,
    gsapDefault: 'power3.out',
  },
  damping: {
    camera: 4.5,
    hoverPause: 5.0,
    wheelSpin: 6.0,
  },
} as const;

export const Z_INDEX_TOKENS = {
  canvas: 0,
  routeDom: 10,
  hudOverlay: 20,
  topBar: 30,
  transitionCurtain: 40,
  modalOrSkip: 50,
} as const;
