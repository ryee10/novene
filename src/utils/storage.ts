const THEME_KEY = 'novene_theme_v1';
const FAVORITES_KEY = 'novene_favorites_v1';
const UNSEALED_KEY = 'novene_unsealed_v1';

export function loadSavedTheme(fallback: 'midnight' | 'parchment' = 'midnight'): 'midnight' | 'parchment' {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'midnight' || raw === 'parchment') {
      return raw;
    }
  } catch {
    // Ignore
  }
  return fallback;
}

export function saveTheme(theme: 'midnight' | 'parchment'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadFavorites(): number[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: number[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function loadUnsealedReasons(): number[] {
  try {
    const raw = localStorage.getItem(UNSEALED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export function saveUnsealedReasons(ids: number[]): void {
  try {
    localStorage.setItem(UNSEALED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}
