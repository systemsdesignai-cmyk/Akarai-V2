import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type AppViewMode = 'phone' | 'desktop';

export const VIEW_MODE_STORAGE_KEY = 'akarai_view_mode_v1';
export const DESKTOP_VIEW_MIN_WIDTH = 1024;
export const PHONE_VIEW_MAX_WIDTH = 480;

/**
 * Pure resolution helper for tests and initial paint:
 * - Narrow viewports (<1024px) ALWAYS receive Phone view (phones & installed mobile PWAs).
 * - Wide screens (>=1024px) default to Phone view unless the user explicitly chose Desktop view.
 */
export function resolveEffectiveViewMode(
  savedPreference: string | null | undefined,
  viewportWidth: number
): AppViewMode {
  if (viewportWidth < DESKTOP_VIEW_MIN_WIDTH) {
    return 'phone';
  }
  return savedPreference === 'desktop' ? 'desktop' : 'phone';
}

export function readSavedViewModePreference(): AppViewMode {
  if (typeof window === 'undefined') return 'phone';
  try {
    const raw = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return raw === 'desktop' ? 'desktop' : 'phone';
  } catch {
    return 'phone';
  }
}

export function saveViewModePreference(mode: AppViewMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore private-mode or quota errors
  }
}

export function syncViewModeDocumentAttributes(
  effectiveMode: AppViewMode,
  viewportWidth: number
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.viewMode = effectiveMode;
  root.dataset.widePhone =
    effectiveMode === 'phone' && viewportWidth >= DESKTOP_VIEW_MIN_WIDTH ? 'true' : 'false';
}

export interface ViewModeContextValue {
  preferredMode: AppViewMode;
  effectiveMode: AppViewMode;
  isPhoneView: boolean;
  isDesktopView: boolean;
  canSwitchView: boolean;
  isWidePhoneFrame: boolean;
  setViewMode: (mode: AppViewMode) => void;
  toggleViewMode: () => void;
}

const defaultContextValue: ViewModeContextValue = {
  preferredMode: 'phone',
  effectiveMode: 'phone',
  isPhoneView: true,
  isDesktopView: false,
  canSwitchView: false,
  isWidePhoneFrame: false,
  setViewMode: () => {},
  toggleViewMode: () => {},
};

const ViewModeContext = createContext<ViewModeContextValue>(defaultContextValue);

export const ViewModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preferredMode, setPreferredMode] = useState<AppViewMode>(() =>
    readSavedViewModePreference()
  );
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? Math.round(window.innerWidth) : 390
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleResize = () => {
      setViewportWidth(Math.round(window.innerWidth));
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === VIEW_MODE_STORAGE_KEY) {
        setPreferredMode(event.newValue === 'desktop' ? 'desktop' : 'phone');
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const canSwitchView = viewportWidth >= DESKTOP_VIEW_MIN_WIDTH;
  const effectiveMode = resolveEffectiveViewMode(preferredMode, viewportWidth);
  const isPhoneView = effectiveMode === 'phone';
  const isDesktopView = effectiveMode === 'desktop';
  const isWidePhoneFrame = isPhoneView && canSwitchView;

  useEffect(() => {
    syncViewModeDocumentAttributes(effectiveMode, viewportWidth);
  }, [effectiveMode, viewportWidth]);

  const setViewMode = useCallback((mode: AppViewMode) => {
    saveViewModePreference(mode);
    setPreferredMode(mode);
  }, []);

  const toggleViewMode = useCallback(() => {
    setPreferredMode((prev) => {
      const next: AppViewMode = prev === 'desktop' ? 'phone' : 'desktop';
      saveViewModePreference(next);
      return next;
    });
  }, []);

  const value = useMemo<ViewModeContextValue>(
    () => ({
      preferredMode,
      effectiveMode,
      isPhoneView,
      isDesktopView,
      canSwitchView,
      isWidePhoneFrame,
      setViewMode,
      toggleViewMode,
    }),
    [
      preferredMode,
      effectiveMode,
      isPhoneView,
      isDesktopView,
      canSwitchView,
      isWidePhoneFrame,
      setViewMode,
      toggleViewMode,
    ]
  );

  return <ViewModeContext.Provider value={value}>{children}</ViewModeContext.Provider>;
};

export function useViewMode(): ViewModeContextValue {
  return useContext(ViewModeContext);
}
