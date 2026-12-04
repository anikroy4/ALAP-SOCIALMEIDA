export const THEME_KEY = 'color-scheme';

export function getStoredScheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    if (value === 'light' || value === 'dark') return value;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

export function getSystemScheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyColorScheme(scheme) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const metaValue = scheme === 'light' || scheme === 'dark' ? scheme : 'light dark';

  if (meta) {
    meta.setAttribute('content', metaValue);
  }

  try {
    if (scheme === 'light' || scheme === 'dark') {
      localStorage.setItem(THEME_KEY, scheme);
    } else {
      localStorage.removeItem(THEME_KEY);
    }
  } catch {
    // Theme still applies even when storage is unavailable
  }

  return scheme === 'light' || scheme === 'dark' ? scheme : 'system';
}

export function toggleQuickScheme() {
  const stored = getStoredScheme();
  const system = getSystemScheme();
  const currentlyRendered = stored === 'system' ? system : stored;
  const target = currentlyRendered === 'dark' ? 'light' : 'dark';

  // Per Modern Web Guidance: if target matches system, clear override so site tracks OS again
  if (target === system) {
    return applyColorScheme('system');
  }
  return applyColorScheme(target);
}
