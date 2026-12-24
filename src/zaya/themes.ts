export type ZayaThemeId = 'default' | 'forest' | 'dark' | 'nord' | 'sepia' | 'light';

export interface ZayaTheme {
  id: ZayaThemeId;
  label: string;
  swatch: string;
  isLight?: boolean;
  bgPrimary: string;
  bgSurface: string;
  bgSubtle: string;
  bgAccent: string;
  borderPrimary: string;
  borderSecondary: string;
  textPrimary: string;
  textSecondary: string;
  textAccent: string;
  stageBg: string;
}

export const ZAYA_THEMES: ZayaTheme[] = [
  {
    id: 'default',
    label: 'Warm Brass',
    swatch: '#e0b260',
    bgPrimary: '#17181c',
    bgSurface: '#1c1e24',
    bgSubtle: '#262932',
    bgAccent: 'rgba(224, 178, 96, 0.16)',
    borderPrimary: 'rgba(150, 146, 136, 0.25)',
    borderSecondary: 'rgba(150, 146, 136, 0.14)',
    textPrimary: '#ecebe6',
    textSecondary: '#a6a49c',
    textAccent: '#e0b260',
    stageBg: '#17181c',
  },
  {
    id: 'forest',
    label: 'Cutting Mat',
    swatch: '#7be3bf',
    bgPrimary: '#122b1e',
    bgSurface: '#153424',
    bgSubtle: '#1d4530',
    bgAccent: 'rgba(123, 227, 191, 0.16)',
    borderPrimary: 'rgba(167, 243, 208, 0.22)',
    borderSecondary: 'rgba(167, 243, 208, 0.12)',
    textPrimary: '#f1efe8',
    textSecondary: '#b2d4c2',
    textAccent: '#7be3bf',
    stageBg: '#133222',
  },
  {
    id: 'dark',
    label: 'Obsidian',
    swatch: '#60a5fa',
    bgPrimary: '#0f1014',
    bgSurface: '#14161c',
    bgSubtle: '#1e212b',
    bgAccent: 'rgba(96, 165, 250, 0.16)',
    borderPrimary: 'rgba(148, 163, 184, 0.24)',
    borderSecondary: 'rgba(148, 163, 184, 0.13)',
    textPrimary: '#f3f4f6',
    textSecondary: '#9ca3af',
    textAccent: '#60a5fa',
    stageBg: '#0f1014',
  },
  {
    id: 'nord',
    label: 'Nord Slate',
    swatch: '#88c0d0',
    bgPrimary: '#242933',
    bgSurface: '#2b303c',
    bgSubtle: '#353c4a',
    bgAccent: 'rgba(136, 192, 208, 0.18)',
    borderPrimary: 'rgba(216, 222, 233, 0.2)',
    borderSecondary: 'rgba(216, 222, 233, 0.11)',
    textPrimary: '#eceff4',
    textSecondary: '#b7c0d1',
    textAccent: '#88c0d0',
    stageBg: '#242933',
  },
  {
    id: 'sepia',
    label: 'Archival Ink',
    swatch: '#d99b52',
    bgPrimary: '#211812',
    bgSurface: '#291e16',
    bgSubtle: '#36281e',
    bgAccent: 'rgba(217, 155, 82, 0.18)',
    borderPrimary: 'rgba(229, 207, 180, 0.22)',
    borderSecondary: 'rgba(229, 207, 180, 0.12)',
    textPrimary: '#f5ead9',
    textSecondary: '#c2b09a',
    textAccent: '#e2a85f',
    stageBg: '#211812',
  },
  {
    id: 'light',
    label: 'Warm Paper',
    swatch: '#3848e5',
    isLight: true,
    bgPrimary: '#e8e4da',
    bgSurface: '#f4f1ea',
    bgSubtle: '#e2ddd1',
    bgAccent: 'rgba(56, 72, 229, 0.12)',
    borderPrimary: 'rgba(24, 26, 31, 0.18)',
    borderSecondary: 'rgba(24, 26, 31, 0.1)',
    textPrimary: '#181a1f',
    textSecondary: '#545863',
    textAccent: '#3848e5',
    stageBg: '#dcd7cc',
  },
];

export function getZayaTheme(id: ZayaThemeId): ZayaTheme {
  return ZAYA_THEMES.find((t) => t.id === id) || ZAYA_THEMES[0];
}
