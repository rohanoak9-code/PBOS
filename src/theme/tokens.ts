// src/theme/tokens.ts
//
// PBOS Theme Tokens — Light + Dark
//
// Dark values match Image 1 reference swatches exactly:
//   #0F172A bg · #1E293B card · #6366F1 accent
//   #10B981 complete · #F59E0B warn · #6B7280 ash · #EF4444 (reserved, unused)
//
// Light values are the warm-paper V1 set built for the calm Home Screen pass.
//
// Theme is switchable (see src/stores/themeStore.ts). Default is DARK,
// locked there per Rohan's instruction — the switch exists, it's just
// pinned for now.

export type ThemeName = 'light' | 'dark';

export interface ColorTokens {
  bg: string;       // screen background
  card: string;     // card surface
  ink: string;      // primary text
  ash: string;      // secondary text / neutral, non-judgmental info
  mist: string;      // borders, dividers, ghost-stack shapes
  accent: string;   // identity — container tags, goal line, profile dot
  complete: string; // Complete action only
  warn: string;     // Skip action only (affordance, not judgment)
  onAccent: string; // text drawn on top of accent/complete/warn fills
}

export const LIGHT_COLORS: ColorTokens = {
  bg: '#FAF9F6',
  card: '#FFFFFF',
  ink: '#1C1B19',
  ash: '#6B6862',
  mist: '#ECE9E2',
  accent: '#3D5A73',
  complete: '#6B8F71',
  warn: '#B8814A',
  onAccent: '#FFFFFF',
};

export const DARK_COLORS: ColorTokens = {
  bg: '#0F172A',
  card: '#1E293B',
  ink: '#F1F5F9',
  ash: '#94A3B8',
  mist: '#334155',
  accent: '#6366F1',
  complete: '#10B981',
  warn: '#F59E0B',
  onAccent: '#FFFFFF',
};

export const COLOR_SETS: Record<ThemeName, ColorTokens> = {
  light: LIGHT_COLORS,
  dark: DARK_COLORS,
};

// ============================================================================
// SPACING / RADIUS — same across themes
// ============================================================================

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
};

// ============================================================================
// TYPE SCALE — same across themes (color applied separately)
// ============================================================================

export const TYPE = {
  eyebrow: {
    fontSize: 11,
    fontWeight: '600' as const,
    letterSpacing: 1.1,
  },
  taskTitle: {
    fontFamily: 'Georgia',
    fontSize: 26,
    fontWeight: '400' as const,
    lineHeight: 32,
  },
  goalLine: {
    fontSize: 14,
    fontWeight: '500' as const,
  },
  context: {
    fontSize: 15,
    fontStyle: 'italic' as const,
    lineHeight: 21,
  },
  flashNote: {
    fontSize: 13,
    lineHeight: 18,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '600' as const,
  },
  navLabel: {
    fontSize: 11,
    fontWeight: '500' as const,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: '500' as const,
  },
};

// ============================================================================
// ELEVATION — shadows read poorly on dark backgrounds; dark mode uses a
// hairline border instead of a drop shadow to separate card from bg.
// ============================================================================

export function getCardElevation(theme: ThemeName) {
  if (theme === 'dark') {
    return {
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.14)', // ash at low opacity
    };
  }
  return {
    shadowColor: '#1C1B19',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  };
}

// ============================================================================
// LOCKED DECISION RECORD — Calendar day-ring rule (Cycle 10, not built yet)
// ============================================================================
//
// Image 1's calendar scored each day (Excellent/Good/Partial/Missed) with
// colored rings + a "Good Day" label. That's judgment — rejected.
//
// Replacement rule (locked 2026-06-21):
//   Each day's ring is divided into N equal segments, where N = number of
//   tasks scheduled that day. As a task completes, its segment lightens
//   (fades toward bg). Incomplete segments stay full-color. One consistent
//   hue throughout — no red/amber/green category switching, no "Good Day"
//   label, no scoring. The ring shows load and completion state only.
//   A 6-task day and a 1-task day are not compared; they're not "better"
//   or "worse," just different shapes.
