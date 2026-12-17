import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

/**
 * Mutable non-reactive scroll progress shared between GSAP ScrollTrigger and R3F useFrame.
 * Keeps frame-by-frame scroll reads completely free of React state updates.
 */
export const heroScrollProgress = {
  current: 0,
};

export interface ScrollBridgeSnapshot {
  refCount: number;
  hasLenisInstance: boolean;
  tickerCallbackCount: number;
  isStopped: boolean;
  reducedMotion: boolean;
  totalInitializations: number;
  totalDestructions: number;
}

let pluginRegistered = false;
let bridgeRefCount = 0;
let activeLenis: Lenis | null = null;
let tickerCallback: ((time: number) => void) | null = null;
let tickerCallbackCount = 0;
let isStopped = false;
let reducedMotion = false;
let mediaQuery: MediaQueryList | null = null;
let mediaChangeHandler: ((e: MediaQueryListEvent) => void) | null = null;
let totalInitializations = 0;
let totalDestructions = 0;

export function ensureGsapScrollTrigger(): void {
  if (typeof window === 'undefined' || pluginRegistered) return;
  gsap.registerPlugin(ScrollTrigger);
  pluginRegistered = true;
}

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function destroyLenisInstance(): void {
  if (tickerCallback) {
    gsap.ticker.remove(tickerCallback);
    tickerCallback = null;
    tickerCallbackCount = 0;
  }
  if (activeLenis) {
    activeLenis.off('scroll', ScrollTrigger.update);
    activeLenis.destroy();
    activeLenis = null;
    totalDestructions += 1;
  }
}

function createLenisInstance(): void {
  if (typeof window === 'undefined') return;
  if (reducedMotion || activeLenis) return;

  ensureGsapScrollTrigger();

  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    syncTouch: false,
  });

  lenis.on('scroll', ScrollTrigger.update);

  const onTick = (time: number) => {
    lenis.raf(time * 1000);
  };

  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);

  activeLenis = lenis;
  tickerCallback = onTick;
  tickerCallbackCount = 1;
  totalInitializations += 1;

  if (isStopped) {
    activeLenis.stop();
  }
}

function syncReducedMotionMode(): void {
  reducedMotion = readReducedMotion();
  if (bridgeRefCount <= 0) return;

  if (reducedMotion) {
    destroyLenisInstance();
    if (isStopped && typeof document !== 'undefined') {
      document.documentElement.style.overflow = 'hidden';
    }
  } else {
    if (typeof document !== 'undefined') {
      document.documentElement.style.overflow = '';
    }
    createLenisInstance();
  }
}

/**
 * Acquires the single managed Lenis + GSAP ticker bridge.
 * Reference-counted so React Strict Mode double-mount/unmount and concurrent
 * callers never create duplicate Lenis instances or duplicate ticker callbacks.
 */
export function acquireScrollBridge(): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  ensureGsapScrollTrigger();
  bridgeRefCount += 1;

  if (bridgeRefCount === 1) {
    reducedMotion = readReducedMotion();
    if (!reducedMotion) {
      createLenisInstance();
    }

    if (window.matchMedia && !mediaQuery) {
      mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      mediaChangeHandler = () => {
        syncReducedMotionMode();
      };
      mediaQuery.addEventListener('change', mediaChangeHandler);
    }
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;

    bridgeRefCount = Math.max(0, bridgeRefCount - 1);
    if (bridgeRefCount === 0) {
      destroyLenisInstance();
      if (mediaQuery && mediaChangeHandler) {
        mediaQuery.removeEventListener('change', mediaChangeHandler);
      }
      mediaQuery = null;
      mediaChangeHandler = null;
      isStopped = false;
      if (typeof document !== 'undefined') {
        document.documentElement.style.overflow = '';
      }
    }
  };
}

export function stopScroll(): void {
  isStopped = true;
  if (activeLenis) {
    activeLenis.stop();
  } else if (typeof document !== 'undefined') {
    document.documentElement.style.overflow = 'hidden';
  }
}

export function startScroll(): void {
  isStopped = false;
  if (typeof document !== 'undefined') {
    document.documentElement.style.overflow = '';
  }
  if (activeLenis) {
    activeLenis.start();
  }
}

export function resetScroll(immediate = true): void {
  heroScrollProgress.current = 0;
  if (typeof window === 'undefined') return;

  if (activeLenis) {
    activeLenis.scrollTo(0, { immediate, force: true });
  } else {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }

  if (pluginRegistered) {
    ScrollTrigger.refresh();
  }
}

export function getScrollBridgeSnapshot(): ScrollBridgeSnapshot {
  return {
    refCount: bridgeRefCount,
    hasLenisInstance: activeLenis !== null,
    tickerCallbackCount,
    isStopped,
    reducedMotion,
    totalInitializations,
    totalDestructions,
  };
}
