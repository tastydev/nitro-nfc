/** The example's dark palette. `index.tsx` forces the dark interface so native bars and fields match it. */
export const colors = {
  background: '#0E0F12',
  /** Cards and rows. */
  surface: '#16181D',
  surfaceBorder: '#23262D',
  /** Grouped rows, chips and fields inside a surface. */
  raised: '#1E2128',
  raisedBorder: '#2A2E37',
  /** Hex dumps, byte grids and segmented-control tracks. */
  sunken: '#121418',
  strongBorder: '#3A404C',

  text: '#F2F3F5',
  textSoft: '#B7BCC6',
  textMuted: '#A6ACB8',
  textSubtle: '#8A919E',
  textFaint: '#6E7582',
  inactiveDot: '#5B616D',

  accent: '#FF5A0B',
  accentText: '#FF7A3D',
  accentLight: '#FF9A66',
  accentSoft: 'rgba(255, 90, 11, 0.14)',
  accentFaint: 'rgba(255, 90, 11, 0.08)',
  onAccent: '#140A04',

  /** API lens labels. */
  code: '#8AB4FF',
  codeLight: '#A8C7FF',
  codeSoft: 'rgba(138, 180, 255, 0.14)',
  codeBorder: 'rgba(138, 180, 255, 0.4)',

  success: '#45D49A',
  successText: '#6BE3B1',
  successLight: '#7FE8BC',
  successSoft: 'rgba(69, 212, 154, 0.12)',

  danger: '#FF9A9A',
  dangerSoft: 'rgba(255, 107, 107, 0.14)',
  dangerBorder: 'rgba(255, 107, 107, 0.35)',
} as const

/** Horizontal padding of every screen. */
export const screenPadding = 16
