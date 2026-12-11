import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { tap } from '@/platform/haptics';

import { Icon, type IconName } from './Icon';

export function IconButton(props: {
  name: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  tone?: 'surface' | 'plain';
  disabled?: boolean;
}) {
  const { palette } = useTheme();
  const surface = props.tone === 'surface';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      disabled={props.disabled}
      onPress={() => {
        tap();
        props.onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: surface ? palette.surface : 'transparent',
          borderColor: surface ? palette.line : 'transparent',
          opacity: props.disabled ? 0.4 : pressed ? 0.65 : 1,
        },
      ]}
      hitSlop={6}
    >
      <Icon name={props.name} color={palette.ink} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
