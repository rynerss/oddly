import React from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { T } from './Type';

export function Card(props: {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  padded?: boolean;
  tint?: 'surface' | 'sunken';
}) {
  const { palette } = useTheme();
  const base: ViewStyle = {
    backgroundColor: props.tint === 'sunken' ? palette.surfaceAlt : palette.surface,
    borderColor: palette.line,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: props.padded === false ? 0 : space.lg,
  };

  if (!props.onPress) {
    return (
      <View accessibilityLabel={props.accessibilityLabel} style={[base, props.style]}>
        {props.children}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      onPress={props.onPress}
      style={({ pressed }) => [base, props.style, { opacity: pressed ? 0.85 : 1 }]}
    >
      {props.children}
    </Pressable>
  );
}

export type ChipTone = 'neutral' | 'primary' | 'accent' | 'sun' | 'locked' | 'good';

export function Chip(props: { label: string; tone?: ChipTone; icon?: IconName; style?: ViewStyle }) {
  const { palette } = useTheme();
  const tone = props.tone ?? 'neutral';
  const colors = (() => {
    switch (tone) {
      case 'primary':
        return { bg: palette.primary, ink: palette.primaryInk };
      case 'accent':
        return { bg: palette.accent, ink: palette.accentInk };
      case 'sun':
        return { bg: palette.sun, ink: '#3B2A05' };
      case 'locked':
        return { bg: palette.surfaceAlt, ink: palette.inkSoft };
      case 'good':
        return { bg: palette.good, ink: '#F2FFF9' };
      default:
        return { bg: palette.surfaceAlt, ink: palette.inkSoft };
    }
  })();

  return (
    <View style={[styles.chip, { backgroundColor: colors.bg }, props.style]}>
      {props.icon ? <Icon name={props.icon} size={13} color={colors.ink} /> : null}
      <T variant="label" style={{ color: colors.ink, letterSpacing: 0.8 }} numberOfLines={1}>
        {props.label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    minWidth: 0,
  },
});
