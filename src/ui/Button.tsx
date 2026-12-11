import React, { useState } from 'react';
import { Animated, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { tap as tapHaptic } from '@/platform/haptics';

import { T } from './Type';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger';
type Size = 'lg' | 'md' | 'sm';

const SIZES: Record<Size, { padV: number; padH: number; text: 'headline' | 'bodyBold' | 'small' }> = {
  lg: { padV: 18, padH: 24, text: 'headline' },
  md: { padV: 14, padH: 20, text: 'bodyBold' },
  sm: { padV: 9, padH: 14, text: 'small' },
};

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: Size;
  disabled?: boolean;
  full?: boolean;
  icon?: React.ReactNode;
  accessibilityHint?: string;
  style?: ViewStyle;
  /** Long press is used for hold-to-confirm actions. */
  onLongPress?: () => void;
  testID?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled,
  full,
  icon,
  accessibilityHint,
  style,
  onLongPress,
  testID,
}: ButtonProps) {
  const { palette } = useTheme();
  const [press] = useState(() => new Animated.Value(0));
  const sizing = SIZES[size];

  const skin = (() => {
    switch (variant) {
      case 'secondary':
        return { face: palette.surface, edge: palette.line, ink: palette.ink };
      case 'accent':
        return { face: palette.accent, edge: palette.accentEdge, ink: palette.accentInk };
      case 'ghost':
        return { face: 'transparent', edge: 'transparent', ink: palette.ink };
      case 'danger':
        return { face: palette.bad, edge: palette.primaryEdge, ink: '#FFF4EE' };
      default:
        return { face: palette.primary, edge: palette.primaryEdge, ink: palette.primaryInk };
    }
  })();

  const animate = (to: number) =>
    Animated.spring(press, { toValue: to, useNativeDriver: true, speed: 40, bounciness: 0 }).start();

  const handlePress = () => {
    if (disabled) return;
    tapHaptic();
    onPress();
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={handlePress}
      onLongPress={onLongPress}
      onPressIn={() => animate(1)}
      onPressOut={() => animate(0)}
      style={[full ? styles.full : null, style]}
    >
      <Animated.View
        style={[
          styles.edge,
          {
            backgroundColor: skin.edge,
            borderRadius: radius.md,
            opacity: disabled ? 0.4 : 1,
            transform: [{ translateY: press.interpolate({ inputRange: [0, 1], outputRange: [0, 3] }) }],
          },
        ]}
      >
        <View
          style={[
            styles.face,
            {
              backgroundColor: skin.face,
              borderColor: variant === 'secondary' ? palette.line : skin.face,
              paddingVertical: sizing.padV,
              paddingHorizontal: sizing.padH,
            },
            variant === 'ghost' ? styles.ghost : null,
          ]}
        >
          {icon ? <View style={styles.icon}>{icon}</View> : null}
          <T variant={sizing.text} tone="ink" style={{ color: skin.ink }} numberOfLines={1}>
            {label}
          </T>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  full: { width: '100%' },
  edge: { paddingBottom: 4, marginBottom: 0 },
  face: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    minHeight: 44,
  },
  ghost: { borderWidth: 0 },
  icon: { marginRight: 2 },
});
