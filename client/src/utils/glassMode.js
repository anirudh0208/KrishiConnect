/**
 * Glass rendering mode selection.
 *
 * Pure, environment-injected so it can be unit tested without a DOM.
 * 'off'   - near-opaque surfaces, no blur (a11y / unsupported)
 * 'lite'  - CSS-only glass: blur, gradients, specular rim, inner light
 * 'full'  - Chromium on wide viewports: adds SVG refraction + pointer highlight
 */

export const GLASS_MODES = ['full', 'lite', 'off'];
export const GLASS_STORAGE_KEY = 'krishi-glass-mode';

const FULL_MODE_MIN_WIDTH = 768;
const MIN_DEVICE_MEMORY = 4;
const MIN_HARDWARE_CONCURRENCY = 4;
const CHROMIUM_BRAND = /chromium|google chrome|microsoft edge/i;
const CHROMIUM_UA = /(Chrome|Chromium)\//;

function isChromium(env) {
  const namedBrand = Array.isArray(env.brands)
    ? env.brands.some((brand) => CHROMIUM_BRAND.test(brand?.brand || ''))
    : false;
  return namedBrand || CHROMIUM_UA.test(String(env.userAgent || ''));
}

function isLowEnd(env) {
  return (
    (typeof env.deviceMemory === 'number' && env.deviceMemory < MIN_DEVICE_MEMORY) ||
    (typeof env.hardwareConcurrency === 'number' &&
      env.hardwareConcurrency < MIN_HARDWARE_CONCURRENCY)
  );
}

export function getGlassMode(env = {}) {
  // An absent flag means "unknown", which must not unlock any glass at all.
  if (env.hasBackdropFilter !== true) return 'off';
  if (env.reducedTransparency || env.forcedColors) return 'off';

  if ((env.width || 0) < FULL_MODE_MIN_WIDTH) return 'lite';
  if (env.reducedMotion) return 'lite';
  if (isLowEnd(env)) return 'lite';
  if (!isChromium(env)) return 'lite';

  return 'full';
}

/**
 * Dev/QA override: ?glass=full|lite|off, remembered for the session.
 * Returns null when there is no valid override.
 */
export function readGlassOverride(search, storage) {
  let requested = null;
  try {
    requested = new URLSearchParams(search || '').get('glass');
  } catch {
    requested = null;
  }

  if (GLASS_MODES.includes(requested)) {
    try {
      storage?.setItem(GLASS_STORAGE_KEY, requested);
    } catch {
      /* storage can be unavailable (private mode); the query value still applies */
    }
    return requested;
  }

  try {
    const stored = storage?.getItem(GLASS_STORAGE_KEY);
    return GLASS_MODES.includes(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function applyGlassMode(
  mode,
  root = typeof document !== 'undefined' ? document.documentElement : null
) {
  root?.setAttribute('data-glass', GLASS_MODES.includes(mode) ? mode : 'lite');
}

/** Collects the browser facts getGlassMode expects. Safe outside a browser. */
export function readGlassEnvironment(win = typeof window !== 'undefined' ? window : null) {
  if (!win) {
    return { hasBackdropFilter: false };
  }

  const supports = (value) =>
    typeof win.CSS?.supports === 'function' && win.CSS.supports(value);

  return {
    width: win.innerWidth,
    hasBackdropFilter:
      supports('backdrop-filter: blur(1px)') || supports('-webkit-backdrop-filter: blur(1px)'),
    reducedTransparency: win.matchMedia?.('(prefers-reduced-transparency: reduce)').matches ?? false,
    forcedColors: win.matchMedia?.('(forced-colors: active)').matches ?? false,
    reducedMotion: win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    brands: win.navigator?.userAgentData?.brands,
    userAgent: win.navigator?.userAgent,
    deviceMemory: win.navigator?.deviceMemory,
    hardwareConcurrency: win.navigator?.hardwareConcurrency,
  };
}
