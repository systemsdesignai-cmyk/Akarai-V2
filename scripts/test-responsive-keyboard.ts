/**
 * AKARAI Mobile-First Responsive Layout & Keyboard Optimization Regression Suite
 *
 * Verifies:
 *  1. Viewport meta tag preserves accessibility zoom & safe-area viewport-fit
 *  2. Responsive CSS tokens, 16px mobile form control floor, keyboard coordination classes & reduced motion
 *  3. Viewport breakpoint tier classification across mobile (320-767), tablet (768-1023), laptop & desktop
 *  4. Built-in multilingual keyboard full-width mobile docking, ResizeObserver height sync, no static dead spacer,
 *     visualViewport anchoring, and desktop physical-keyboard priority
 *  5. Language selector portal mobile bottom sheet & viewport-aware desktop popover (no mobile auto-focus trap)
 *  6. AppShell, DesignSystem FAB, and QuickAddModal keyboard-aware layout coordination
 */

import fs from 'node:fs';
import path from 'node:path';
import { classifyViewportTier } from '../src/hooks/useViewportAndKeyboard';
import { resolveEffectiveViewMode } from '../src/hooks/useViewMode';
import { KEYBOARD_LANGUAGES } from '../src/keyboard/keyboardData';
import { TENANT_LANGUAGES } from '../src/i18n/tenantLanguages';

type CheckResult = { name: string; pass: boolean; detail: string };
const results: CheckResult[] = [];

function check(name: string, condition: boolean, detail: string) {
  results.push({ name, pass: condition, detail });
}

function readWorkspaceFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

// 1. Viewport Meta & Accessibility Zoom Preservation
const indexHtml = readWorkspaceFile('index.html');
const viewportMatch = indexHtml.match(/<meta\s+name="viewport"\s+content="([^"]+)"/i);
const viewportContent = viewportMatch?.[1] ?? '';
const hasDeviceWidth = viewportContent.includes('width=device-width');
const hasInitialScale = viewportContent.includes('initial-scale=1.0');
const hasViewportFitCover = viewportContent.includes('viewport-fit=cover');
const disablesZoom =
  /user-scalable\s*=\s*(no|0)/i.test(viewportContent) ||
  /maximum-scale\s*=\s*1(\.0)?(\D|$)/i.test(viewportContent);

check(
  'Viewport metadata preserves accessibility zoom and safe-area cover',
  hasDeviceWidth && hasInitialScale && hasViewportFitCover && !disablesZoom,
  `content="${viewportContent}"`
);

// 2. Responsive Breakpoint Tier Classification
const tierAssertions: Array<[number, string]> = [
  [320, 'compact-mobile'],
  [374, 'compact-mobile'],
  [375, 'mobile'],
  [412, 'mobile'],
  [479, 'mobile'],
  [480, 'large-mobile'],
  [767, 'large-mobile'],
  [768, 'tablet'],
  [1023, 'tablet'],
  [1024, 'laptop'],
  [1439, 'laptop'],
  [1440, 'desktop'],
  [1920, 'desktop'],
];
const failedTiers = tierAssertions.filter(([w, expected]) => classifyViewportTier(w) !== expected);
check(
  'Viewport breakpoint tiers accurately classify compact-mobile through desktop',
  failedTiers.length === 0,
  failedTiers.length === 0
    ? `${tierAssertions.length}/${tierAssertions.length} width breakpoints matched`
    : `Mismatches: ${failedTiers.map(([w, exp]) => `${w}->${classifyViewportTier(w)} (expected ${exp})`).join(', ')}`
);

// 3. CSS Tokens, 16px Mobile Input Floor, Keyboard Hide & Clearance Rules
const indexCss = readWorkspaceFile('src/index.css');
const cssTokensOk =
  indexCss.includes('--akarai-keyboard-height') &&
  indexCss.includes('--akarai-vvh') &&
  indexCss.includes('--akarai-vv-bottom') &&
  indexCss.includes('--akarai-touch-min');
const hasMobile16pxInputRule =
  indexCss.includes('@media (max-width: 767px)') &&
  indexCss.includes('font-size: max(16px, 1rem)');
const hasKeyboardCoordinationClasses =
  indexCss.includes('.akarai-keyboard-hide') &&
  indexCss.includes('data-akarai-keyboard-open="true"') &&
  indexCss.includes('data-native-keyboard-open="true"') &&
  indexCss.includes('.akarai-main-clearance') &&
  indexCss.includes('.akarai-modal-keyboard-pad') &&
  indexCss.includes('.akarai-scroll-y') &&
  indexCss.includes('prefers-reduced-motion: reduce');

check(
  'Global CSS defines mobile-first tokens, 16px form control floor & keyboard coordination',
  cssTokensOk && hasMobile16pxInputRule && hasKeyboardCoordinationClasses,
  `tokens=${cssTokensOk}, mobile16px=${hasMobile16pxInputRule}, keyboardClasses=${hasKeyboardCoordinationClasses}`
);

// 4. Built-In Multilingual Keyboard UX Overhaul
const keyboardTsx = readWorkspaceFile('src/keyboard/AkaraiKeyboard.tsx');
const noStaticDeadSpacer = !keyboardTsx.includes('h-[290px]');
const hasResizeObserverSync =
  keyboardTsx.includes('keyboardDockRef') &&
  keyboardTsx.includes('ResizeObserver') &&
  keyboardTsx.includes('--akarai-keyboard-height') &&
  keyboardTsx.includes('dataset.akaraiKeyboardOpen');
const hasVisualViewportAnchor = keyboardTsx.includes('--akarai-vv-bottom');
const prioritizesDesktopPhysicalKeyboard =
  keyboardTsx.includes('isDesktopPhysicalKeyboard') &&
  keyboardTsx.includes('Multilingual Keyboard');
const hasFullWidthMobileDock =
  keyboardTsx.includes('w-full lg:max-w-[680px]') && !keyboardTsx.includes('max-w-[54px]');
const keyboardLangIds = new Set(KEYBOARD_LANGUAGES.map((l) => l.id));
const hasAllFourKeyboardLangs =
  keyboardLangIds.has('en') &&
  keyboardLangIds.has('am') &&
  keyboardLangIds.has('ti') &&
  keyboardLangIds.has('om') &&
  KEYBOARD_LANGUAGES.length >= 4;

check(
  'Multilingual keyboard removes dead spacer and syncs measured dock height via ResizeObserver',
  noStaticDeadSpacer && hasResizeObserverSync && hasVisualViewportAnchor,
  `noStaticSpacer=${noStaticDeadSpacer}, resizeObserver=${hasResizeObserverSync}, vvAnchor=${hasVisualViewportAnchor}`
);

check(
  'Multilingual keyboard is full-width on mobile, prioritizes desktop physical keyboards, and retains 4 languages',
  hasFullWidthMobileDock && prioritizesDesktopPhysicalKeyboard && hasAllFourKeyboardLangs,
  `fullWidthDock=${hasFullWidthMobileDock}, desktopPriority=${prioritizesDesktopPhysicalKeyboard}, 4langs=${hasAllFourKeyboardLangs}`
);

// 5. Language Selector Mobile Bottom Sheet & Desktop Popover
const selectorTsx = readWorkspaceFile('src/components/TenantLanguageSelector.tsx');
const hasPortalMobileSheet =
  selectorTsx.includes('createPortal') &&
  selectorTsx.includes('isMobileSheet') &&
  selectorTsx.includes('--akarai-keyboard-height') &&
  selectorTsx.includes('akarai-scroll-y');
const avoidsMobileAutoFocusTrap = selectorTsx.includes('!isMobileSheet');
const hasDesktopViewportPlacement = selectorTsx.includes('openUpward');
const preserves17Languages = TENANT_LANGUAGES.length >= 17;

check(
  'TenantLanguageSelector renders portal mobile bottom sheet & viewport-aware desktop popover',
  hasPortalMobileSheet && avoidsMobileAutoFocusTrap && hasDesktopViewportPlacement && preserves17Languages,
  `portalSheet=${hasPortalMobileSheet}, noMobileAutoFocus=${avoidsMobileAutoFocusTrap}, desktopFlip=${hasDesktopViewportPlacement}, languages=${TENANT_LANGUAGES.length}`
);

// 6. Shell, FAB, and Modal Keyboard Coordination
const appShellTsx = readWorkspaceFile('src/components/AppShell.tsx');
const designSystemTsx = readWorkspaceFile('src/components/DesignSystem.tsx');
const quickAddTsx = readWorkspaceFile('src/components/QuickAddModal.tsx');

const shellWired =
  appShellTsx.includes('useViewportAndKeyboard(true)') &&
  appShellTsx.includes('akarai-main-clearance') &&
  appShellTsx.includes('akarai-keyboard-hide');
const fabWired = designSystemTsx.includes('akarai-keyboard-hide');
const modalWired =
  quickAddTsx.includes('akarai-modal-keyboard-pad') && quickAddTsx.includes('akarai-scroll-y');

check(
  'AppShell, DSFAB, and QuickAddModal coordinate spacing and hide overlapping chrome on keyboard open',
  shellWired && fabWired && modalWired,
  `shell=${shellWired}, fab=${fabWired}, quickAddModal=${modalWired}`
);

// 7. Phone-Default View Mode & Reversible Desktop Switcher
const viewModeAssertions = [
  resolveEffectiveViewMode(null, 360) === 'phone',
  resolveEffectiveViewMode(null, 390) === 'phone',
  resolveEffectiveViewMode(null, 1440) === 'phone',
  resolveEffectiveViewMode('desktop', 360) === 'phone',
  resolveEffectiveViewMode('desktop', 390) === 'phone',
  resolveEffectiveViewMode('desktop', 768) === 'phone',
  resolveEffectiveViewMode('desktop', 1024) === 'desktop',
  resolveEffectiveViewMode('desktop', 1440) === 'desktop',
  resolveEffectiveViewMode('phone', 1440) === 'phone',
];
const htmlBootsPhone = indexHtml.includes('data-view-mode="phone"');
const cssGatesDesktopVariants =
  indexCss.includes('@custom-variant sm') &&
  indexCss.includes('@custom-variant md') &&
  indexCss.includes('@custom-variant lg') &&
  indexCss.includes('html[data-view-mode="desktop"]');
const dashboardTsx = readWorkspaceFile('src/pages/DashboardAndOnboarding.tsx');
const noArtificialStatMinHeight = !dashboardTsx.includes('min-h-[108px]');
const shellHasViewSwitchers =
  appShellTsx.includes('Switch to desktop view') &&
  appShellTsx.includes('Switch to phone view') &&
  appShellTsx.includes('max-w-[480px]');

check(
  'Phone view is default on all devices, forced on narrow screens, and reversible on wide screens',
  viewModeAssertions.every(Boolean) && htmlBootsPhone && shellHasViewSwitchers,
  `resolverOk=${viewModeAssertions.every(Boolean)}, htmlBootsPhone=${htmlBootsPhone}, switchers=${shellHasViewSwitchers}`
);

check(
  'Desktop Tailwind variants are gated on Desktop view and Home stat cards use content-driven height',
  cssGatesDesktopVariants && noArtificialStatMinHeight,
  `cssVariantGate=${cssGatesDesktopVariants}, no108pxMinHeight=${noArtificialStatMinHeight}`
);

// Output Report
let passed = 0;
console.log('\n=== AKARAI Mobile-First Responsive & Keyboard Regression Suite ===\n');
for (const r of results) {
  if (r.pass) passed += 1;
  console.log(`${r.pass ? '[PASS]' : '[FAIL]'} ${r.name} — ${r.detail}`);
}
console.log(`\nSummary: ${passed}/${results.length} checks passed.\n`);

if (passed !== results.length) {
  process.exit(1);
}
