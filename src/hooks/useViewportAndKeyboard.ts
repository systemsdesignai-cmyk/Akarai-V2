import { useEffect, useState } from 'react';

export type ViewportTier =
  | 'compact-mobile'
  | 'mobile'
  | 'large-mobile'
  | 'tablet'
  | 'laptop'
  | 'desktop';

export interface ViewportSnapshot {
  width: number;
  effectiveWidth: number;
  height: number;
  visualHeight: number;
  visualOffsetBottom: number;
  tier: ViewportTier;
  viewMode: 'phone' | 'desktop';
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isLandscape: boolean;
  isCompactHeight: boolean;
  isCoarsePointer: boolean;
  nativeKeyboardOpen: boolean;
}

export function classifyViewportTier(width: number): ViewportTier {
  if (width < 375) return 'compact-mobile';
  if (width < 480) return 'mobile';
  if (width < 768) return 'large-mobile';
  if (width < 1024) return 'tablet';
  if (width < 1440) return 'laptop';
  return 'desktop';
}

function detectCoarsePointer(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(pointer: coarse)').matches) return true;
    if (window.matchMedia?.('(hover: none)').matches) return true;
  } catch {
    // ignore matchMedia errors in non-browser runtimes
  }
  return typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth < 1024;
}

function readViewportSnapshot(): ViewportSnapshot {
  if (typeof window === 'undefined') {
    return {
      width: 390,
      effectiveWidth: 390,
      height: 844,
      visualHeight: 844,
      visualOffsetBottom: 0,
      tier: 'mobile',
      viewMode: 'phone',
      isMobile: true,
      isTablet: false,
      isDesktop: false,
      isLandscape: false,
      isCompactHeight: false,
      isCoarsePointer: true,
      nativeKeyboardOpen: false,
    };
  }

  const width = Math.round(window.innerWidth);
  const height = Math.round(window.innerHeight);
  const vv = window.visualViewport;
  const visualHeight = vv ? Math.round(vv.height) : height;
  const visualOffsetTop = vv ? Math.round(vv.offsetTop) : 0;
  const visualOffsetBottom = vv
    ? Math.max(0, Math.round(height - (vv.height + visualOffsetTop)))
    : 0;

  const docViewMode =
    typeof document !== 'undefined' &&
    document.documentElement.dataset.viewMode === 'desktop' &&
    width >= 1024
      ? 'desktop'
      : 'phone';
  const effectiveWidth = docViewMode === 'phone' ? Math.min(width, 480) : width;

  const isCoarsePointer = detectCoarsePointer();
  const tier = classifyViewportTier(width);
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;
  const isLandscape = width > height;
  const isCompactHeight = visualHeight <= 520;

  // Detect native on-screen keyboard on mobile/tablet when visualViewport shrinks substantially
  // while a text input is focused and our custom in-app keyboard is NOT already open.
  const activeTag =
    typeof document !== 'undefined' ? document.activeElement?.tagName?.toUpperCase() : '';
  const isTextFocus = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
  const customKbOpen =
    typeof document !== 'undefined' &&
    document.body?.dataset?.akaraiKeyboardOpen === 'true';
  const heightDelta = height - visualHeight;
  const nativeKeyboardOpen = Boolean(
    !customKbOpen &&
      (isMobile || isTablet || isCoarsePointer) &&
      isTextFocus &&
      (heightDelta > 130 || visualOffsetBottom > 120)
  );

  return {
    width,
    effectiveWidth,
    height,
    visualHeight,
    visualOffsetBottom,
    tier,
    viewMode: docViewMode,
    isMobile,
    isTablet,
    isDesktop,
    isLandscape,
    isCompactHeight,
    isCoarsePointer,
    nativeKeyboardOpen,
  };
}

/**
 * Tracks viewport breakpoints, visualViewport geometry, touch/pointer capability,
 * and native soft-keyboard visibility, syncing CSS custom properties onto :root
 * and data attributes onto document.body so navigation, FABs, modals, and the
 * built-in multilingual keyboard coordinate cleanly without layout jumps.
 */
export function useViewportAndKeyboard(syncDocumentVars = false): ViewportSnapshot {
  const [snapshot, setSnapshot] = useState<ViewportSnapshot>(() => readViewportSnapshot());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let rafId: number | null = null;
    const sync = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const next = readViewportSnapshot();
        setSnapshot(next);

        if (syncDocumentVars && typeof document !== 'undefined') {
          const root = document.documentElement;
          root.style.setProperty('--akarai-vvh', `${next.visualHeight}px`);
          root.style.setProperty('--akarai-vv-bottom', `${next.visualOffsetBottom}px`);
          document.body.dataset.viewportTier = next.tier;
          document.body.dataset.nativeKeyboardOpen = next.nativeKeyboardOpen ? 'true' : 'false';
          document.body.dataset.inputPointer = next.isCoarsePointer ? 'coarse' : 'fine';
        }
      });
    };

    sync();

    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', sync, { passive: true });
    document.addEventListener('focusin', sync, true);
    document.addEventListener('focusout', sync, true);
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', sync);
      vv.addEventListener('scroll', sync);
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      document.removeEventListener('focusin', sync, true);
      document.removeEventListener('focusout', sync, true);
      if (vv) {
        vv.removeEventListener('resize', sync);
        vv.removeEventListener('scroll', sync);
      }
    };
  }, [syncDocumentVars]);

  return snapshot;
}
