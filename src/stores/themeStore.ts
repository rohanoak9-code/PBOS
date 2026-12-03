// src/stores/themeStore.ts
// Theme Store — switchable light/dark, default DARK (locked for V1)
//
// The switch exists and works (setTheme/toggleTheme). Default is pinned to
// 'dark' per explicit instruction — not yet exposed in any UI toggle.

import { create } from 'zustand';
import type { ThemeName, ColorTokens } from '@theme/tokens';
import { COLOR_SETS } from '@theme/tokens';

interface ThemeState {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: 'dark', // LOCKED default — do not change without explicit instruction
  setTheme: (theme) => set({ theme }),
  toggleTheme: () =>
    set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
}));

/**
 * Convenience hook — returns the active color token set for the current
 * theme. Components should use this rather than importing COLOR_SETS
 * directly, so they re-render automatically when the theme switches.
 */
export function useThemeColors(): ColorTokens {
  const theme = useThemeStore((state) => state.theme);
  return COLOR_SETS[theme];
}
