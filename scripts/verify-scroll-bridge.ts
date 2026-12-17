import assert from 'node:assert/strict';
import gsap from 'gsap';

/**
 * Node verification of src/lib/scroll/lenisGsap.ts under:
 * 1. Normal initialization & GSAP ticker registration
 * 2. React Strict Mode double-mount/unmount/remount lifecycle
 * 3. Concurrent acquire preventing duplicate Lenis / ticker callbacks
 * 4. stopScroll / startScroll / resetScroll
 * 5. Dynamic prefers-reduced-motion toggling
 * 6. Full cleanup leaving 0 instances and 0 ticker callbacks
 */
function installBrowserEnvMock() {
  let reducedMotion = false;
  let mediaListener: ((e: { matches: boolean }) => void) | null = null;
  let scrollCalls = 0;

  const docElement = {
    style: { overflow: '' },
    classList: {
      classes: new Set<string>(),
      add(...items: string[]) {
        items.forEach((c) => this.classes.add(c));
      },
      remove(...items: string[]) {
        items.forEach((c) => this.classes.delete(c));
      },
      toggle(c: string, force?: boolean) {
        if (force === undefined) {
          if (this.classes.has(c)) this.classes.delete(c);
          else this.classes.add(c);
        } else if (force) this.classes.add(c);
        else this.classes.delete(c);
      },
      contains(c: string) {
        return this.classes.has(c);
      },
    },
    scrollTop: 0,
    scrollLeft: 0,
    scrollHeight: 2000,
    clientHeight: 800,
    scrollWidth: 1280,
    clientWidth: 1280,
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  const listeners = new Map<string, Set<(...args: unknown[]) => void>>();
  const addListener = (type: string, fn: (...args: unknown[]) => void) => {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type)!.add(fn);
  };
  const removeListener = (type: string, fn: (...args: unknown[]) => void) => {
    listeners.get(type)?.delete(fn);
  };

  class MockWindow {}
  const fakeWindow = Object.assign(new MockWindow(), {
    innerWidth: 1280,
    innerHeight: 800,
    scrollY: 0,
    scrollX: 0,
    addEventListener: addListener,
    removeEventListener: removeListener,
    scrollTo: () => {
      scrollCalls += 1;
    },
    requestAnimationFrame: (cb: FrameRequestCallback) =>
      setTimeout(() => cb(performance.now()), 16),
    cancelAnimationFrame: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
    matchMedia: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reducedMotion : false,
      media: query,
      addEventListener: (_ev: string, fn: (e: { matches: boolean }) => void) => {
        mediaListener = fn;
      },
      removeEventListener: () => {
        mediaListener = null;
      },
    }),
    getComputedStyle: () => ({ overflowY: 'auto', overflowX: 'hidden' }),
  }) as unknown as Record<string, unknown>;

  const fakeDocument: Record<string, unknown> = {
    documentElement: docElement,
    body: {
      style: { overflow: '' },
      addEventListener: () => {},
      removeEventListener: () => {},
    },
    addEventListener: addListener,
    removeEventListener: removeListener,
    querySelectorAll: () => [],
  };

  (globalThis as Record<string, unknown>).Window = MockWindow;
  (globalThis as Record<string, unknown>).window = fakeWindow;
  (globalThis as Record<string, unknown>).document = fakeDocument;
  (globalThis as Record<string, unknown>).Element = class {};
  (globalThis as Record<string, unknown>).HTMLElement = class {};
  (globalThis as Record<string, unknown>).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  return {
    docElement,
    getScrollCalls: () => scrollCalls,
    setReducedMotion: (next: boolean) => {
      reducedMotion = next;
      mediaListener?.({ matches: next });
    },
  };
}

function getGsapTickerListenerCount(): number {
  return (gsap.ticker as unknown as { _listeners: unknown[] })._listeners.length;
}

async function run() {
  const env = installBrowserEnvMock();
  const {
    acquireScrollBridge,
    ensureGsapScrollTrigger,
    getScrollBridgeSnapshot,
    heroScrollProgress,
    resetScroll,
    startScroll,
    stopScroll,
  } = await import('@/lib/scroll/lenisGsap');

  ensureGsapScrollTrigger();
  const baselineTickerListeners = getGsapTickerListenerCount();

  // 1. Simulate React Strict Mode: mount -> unmount -> remount
  const rel1 = acquireScrollBridge();
  let snap = getScrollBridgeSnapshot();
  assert.equal(snap.refCount, 1);
  assert.equal(snap.hasLenisInstance, true);
  assert.equal(snap.tickerCallbackCount, 1);
  assert.equal(getGsapTickerListenerCount(), baselineTickerListeners + 1);

  rel1();
  snap = getScrollBridgeSnapshot();
  assert.equal(snap.refCount, 0);
  assert.equal(snap.hasLenisInstance, false);
  assert.equal(snap.tickerCallbackCount, 0);
  assert.equal(getGsapTickerListenerCount(), baselineTickerListeners);

  // Strict mode remount + concurrent caller
  const rel2 = acquireScrollBridge();
  const rel3 = acquireScrollBridge();
  snap = getScrollBridgeSnapshot();
  assert.equal(snap.refCount, 2);
  assert.equal(snap.hasLenisInstance, true);
  assert.equal(snap.tickerCallbackCount, 1);
  assert.equal(
    getGsapTickerListenerCount(),
    baselineTickerListeners + 1,
    'Concurrent acquire must NOT add duplicate GSAP ticker'
  );

  // 2. Scroll stop / start / reset
  stopScroll();
  assert.equal(getScrollBridgeSnapshot().isStopped, true);
  startScroll();
  assert.equal(getScrollBridgeSnapshot().isStopped, false);
  heroScrollProgress.current = 0.75;
  resetScroll(true);
  assert.equal(heroScrollProgress.current, 0);

  // 3. Dynamic prefers-reduced-motion toggle -> destroys Lenis & removes GSAP ticker
  env.setReducedMotion(true);
  snap = getScrollBridgeSnapshot();
  assert.equal(snap.reducedMotion, true);
  assert.equal(snap.hasLenisInstance, false);
  assert.equal(snap.tickerCallbackCount, 0);
  assert.equal(getGsapTickerListenerCount(), baselineTickerListeners);

  stopScroll();
  assert.equal(env.docElement.style.overflow, 'hidden');
  startScroll();
  assert.equal(env.docElement.style.overflow, '');
  resetScroll(true);
  assert.ok(env.getScrollCalls() >= 1);

  env.setReducedMotion(false);
  snap = getScrollBridgeSnapshot();
  assert.equal(snap.reducedMotion, false);
  assert.equal(snap.hasLenisInstance, true);
  assert.equal(snap.tickerCallbackCount, 1);
  assert.equal(getGsapTickerListenerCount(), baselineTickerListeners + 1);

  // 4. Idempotent release cleanup -> back to zero
  rel2();
  rel2();
  assert.equal(getScrollBridgeSnapshot().refCount, 1);
  rel3();
  snap = getScrollBridgeSnapshot();
  assert.equal(snap.refCount, 0);
  assert.equal(snap.hasLenisInstance, false);
  assert.equal(snap.tickerCallbackCount, 0);
  assert.equal(getGsapTickerListenerCount(), baselineTickerListeners);
  assert.equal(snap.totalInitializations, snap.totalDestructions);

  console.log('Lenis + GSAP Bridge StrictMode & Reduced-Motion Test PASSED:', snap);
}

run().catch((err) => {
  console.error('Scroll bridge test FAILED:', err);
  process.exit(1);
});
