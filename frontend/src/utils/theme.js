export const THEME_KEY = 'color-scheme';
export const ACCENT_KEY = 'alap-accent';

export const ACCENT_PALETTES = {
  cobalt: {
    label: 'Cobalt',
    swatch: '#2563eb',
    accent: 'light-dark(#2563eb, #3b82f6)',
    hover: 'light-dark(#1d4ed8, #60a5fa)',
    soft: 'light-dark(#eff4ff, #172554)',
  },
  indigo: {
    label: 'Indigo',
    swatch: '#4f46e5',
    accent: 'light-dark(#4f46e5, #6366f1)',
    hover: 'light-dark(#4338ca, #818cf8)',
    soft: 'light-dark(#eef2ff, #1e1b4b)',
  },
  emerald: {
    label: 'Emerald',
    swatch: '#059669',
    accent: 'light-dark(#059669, #10b981)',
    hover: 'light-dark(#047857, #34d399)',
    soft: 'light-dark(#ecfdf5, #064e3b)',
  },
  rose: {
    label: 'Rose',
    swatch: '#e11d48',
    accent: 'light-dark(#e11d48, #f43f5e)',
    hover: 'light-dark(#be123c, #fb7185)',
    soft: 'light-dark(#fff1f2, #4c0519)',
  },
  amber: {
    label: 'Amber',
    swatch: '#d97706',
    accent: 'light-dark(#d97706, #f59e0b)',
    hover: 'light-dark(#b45309, #fbbf24)',
    soft: 'light-dark(#fffbeb, #451a03)',
  },
  ink: {
    label: 'Monochrome',
    swatch: '#18181b',
    accent: 'light-dark(#18181b, #e4e4e7)',
    hover: 'light-dark(#27272a, #ffffff)',
    soft: 'light-dark(#f4f4f5, #27272a)',
  },
};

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

  if (target === system) {
    return applyColorScheme('system');
  }
  return applyColorScheme(target);
}

export function getStoredAccent() {
  try {
    const saved = localStorage.getItem(ACCENT_KEY);
    if (saved && ACCENT_PALETTES[saved]) return saved;
  } catch {
    // ignore
  }
  return 'cobalt';
}

export function applyAccentPalette(name) {
  const key = ACCENT_PALETTES[name] ? name : 'cobalt';
  const palette = ACCENT_PALETTES[key];
  const root = document.documentElement;
  root.style.setProperty('--alap-accent', palette.accent);
  root.style.setProperty('--alap-accent-hover', palette.hover);
  root.style.setProperty('--alap-accent-soft', palette.soft);
  root.style.setProperty(
    '--alap-accent-ink',
    key === 'ink' ? 'light-dark(#ffffff, #14161b)' : '#ffffff'
  );
  try {
    localStorage.setItem(ACCENT_KEY, key);
  } catch {
    // ignore
  }
  return key;
}
