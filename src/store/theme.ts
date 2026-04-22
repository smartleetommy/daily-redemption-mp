const THEME_KEY = 'daily_redemption_theme';

export type Theme = 'dark' | 'light';

export function initTheme(): void {
  const saved = uni.getStorageSync(THEME_KEY) as Theme | '';
  const theme = saved || autoDetect();
  applyTheme(theme);
}

export function autoDetect(): Theme {
  const h = new Date().getHours();
  return (h < 6 || h >= 18) ? 'dark' : 'light';
}

export function applyTheme(theme: Theme): void {
  uni.setStorageSync(THEME_KEY, theme);
}

export function getTheme(): Theme {
  return (uni.getStorageSync(THEME_KEY) as Theme) || 'dark';
}

export function toggleTheme(): Theme {
  const current = getTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  return next;
}