import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, typeRamp, type Palette } from '@/theme/tokens';

type Variant = 'hero' | 'display' | 'title' | 'headline' | 'body' | 'bodyBold' | 'small' | 'caption' | 'label';
type Tone = 'ink' | 'soft' | 'faint' | 'primary' | 'primaryInk' | 'accent' | 'good' | 'bad' | 'sun' | 'rose' | 'surface';

const VARIANTS: Record<Variant, TextStyle> = {
  hero: { fontFamily: fonts.display, fontSize: typeRamp.hero, lineHeight: typeRamp.hero * 1.02, letterSpacing: -0.8 },
  display: { fontFamily: fonts.display, fontSize: typeRamp.display, lineHeight: typeRamp.display * 1.05, letterSpacing: -0.5 },
  title: { fontFamily: fonts.display, fontSize: typeRamp.title, lineHeight: typeRamp.title * 1.12 },
  headline: { fontFamily: fonts.displaySoft, fontSize: typeRamp.headline, lineHeight: typeRamp.headline * 1.2 },
  body: { fontFamily: fonts.body, fontSize: typeRamp.body, lineHeight: typeRamp.body * 1.4 },
  bodyBold: { fontFamily: fonts.bodyBold, fontSize: typeRamp.body, lineHeight: typeRamp.body * 1.4 },
  small: { fontFamily: fonts.body, fontSize: typeRamp.small, lineHeight: typeRamp.small * 1.4 },
  caption: { fontFamily: fonts.body, fontSize: typeRamp.caption, lineHeight: typeRamp.caption * 1.4 },
  label: { fontFamily: fonts.bodyBold, fontSize: typeRamp.label, lineHeight: typeRamp.label * 1.3, letterSpacing: 1.2, textTransform: 'uppercase' },
};

function toneColor(tone: Tone, palette: Palette): string {
  switch (tone) {
    case 'soft':
      return palette.inkSoft;
    case 'faint':
      return palette.inkFaint;
    case 'primary':
      return palette.primary;
    case 'primaryInk':
      return palette.primaryInk;
    case 'accent':
      return palette.accent;
    case 'good':
      return palette.good;
    case 'bad':
      return palette.bad;
    case 'sun':
      return palette.sun;
    case 'rose':
      return palette.rose;
    case 'surface':
      return palette.surface;
    default:
      return palette.ink;
  }
}

export interface TProps extends TextProps {
  variant?: Variant;
  tone?: Tone;
  center?: boolean;
  /** Extra multiplier on top of the in-app text scale preference. */
  emphasis?: number;
}

/**
 * All text goes through here: it scales with the OS setting (capped so party
 * layouts stay intact) and with the in-app "bigger type" preference.
 */
export function T({ variant = 'body', tone = 'ink', center, emphasis = 1, style, ...rest }: TProps) {
  const { palette, scale } = useTheme();
  const base = VARIANTS[variant];
  const fontSize = Math.round((base.fontSize ?? 16) * scale * emphasis);
  const lineHeight = Math.round((base.lineHeight ?? 20) * scale * emphasis);
  return (
    <Text
      {...rest}
      allowFontScaling
      maxFontSizeMultiplier={1.3}
      style={[
        base,
        { fontSize, lineHeight, color: toneColor(tone, palette) },
        center ? { textAlign: 'center' } : null,
        style,
      ]}
    />
  );
}
