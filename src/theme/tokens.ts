import type { Lane } from '@/content/types';

export type ThemeName = 'party' | 'night';

export interface Palette {
  bg: string;
  bgAlt: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  line: string;
  primary: string;
  primaryEdge: string;
  primaryInk: string;
  accent: string;
  accentEdge: string;
  accentInk: string;
  sun: string;
  rose: string;
  good: string;
  bad: string;
  overlay: string;
}

export const PARTY: Palette = {
  bg: '#FFF4E6',
  bgAlt: '#FFDFC0',
  surface: '#FFFFFF',
  surfaceAlt: '#FFF9F1',
  ink: '#241A33',
  inkSoft: '#6B5C7E',
  inkFaint: '#9B8CA9',
  line: '#EDDCC7',
  primary: '#FF5A3C',
  primaryEdge: '#CF3A20',
  primaryInk: '#FFF7F1',
  accent: '#0FAE9D',
  accentEdge: '#0A8377',
  accentInk: '#04211F',
  sun: '#FFC64A',
  rose: '#FF8FA3',
  good: '#14855C',
  bad: '#C23C2B',
  overlay: 'rgba(24,12,34,0.55)',
};

/** Candlelit night theme for the Couples lane. */
export const NIGHT: Palette = {
  bg: '#150E20',
  bgAlt: '#2C183B',
  surface: '#241631',
  surfaceAlt: '#311F40',
  ink: '#FFF3E4',
  inkSoft: '#CBB7D4',
  inkFaint: '#8E7B99',
  line: '#3F2C4E',
  primary: '#FFB05C',
  primaryEdge: '#C2762A',
  primaryInk: '#241428',
  accent: '#FF7A93',
  accentEdge: '#BF4C65',
  accentInk: '#2B0F18',
  sun: '#FFD79A',
  rose: '#FF7A93',
  good: '#5FD3A0',
  bad: '#FF8A6B',
  overlay: 'rgba(6,3,10,0.72)',
};

export const palettes: Record<ThemeName, Palette> = { party: PARTY, night: NIGHT };

export const gradients: Record<ThemeName, [string, string, string]> = {
  party: ['#FFF7EE', '#FFEBD5', '#FFDFC2'],
  night: ['#1B1028', '#170E23', '#0F0918'],
};

export function themeNameForLane(lane: Lane): ThemeName {
  return lane === 'couples' ? 'night' : 'party';
}

export const radius = {
  sm: 12,
  md: 18,
  lg: 26,
  xl: 34,
  pill: 999,
};

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  huge: 48,
};

export const fonts = {
  display: 'Baloo2_800ExtraBold',
  displaySoft: 'Baloo2_700Bold',
  body: 'Nunito_600SemiBold',
  bodyRegular: 'Nunito_400Regular',
  bodyBold: 'Nunito_800ExtraBold',
};

/** Base type ramp, before the in-app text scale preference. */
export const typeRamp = {
  hero: 44,
  display: 34,
  title: 26,
  headline: 21,
  body: 17,
  small: 15,
  caption: 13,
  label: 12,
};
