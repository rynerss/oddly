import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { tap } from '@/platform/haptics';

import { Icon } from './Icon';
import { T } from './Type';

export function Segmented<T extends string | number>(props: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}) {
  const { palette } = useTheme();
  return (
    <View style={{ gap: space.sm }}>
      {props.label ? (
        <T variant="label" tone="soft">
          {props.label}
        </T>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.segmentRow}>
        {props.options.map((option) => {
          const active = option.value === props.value;
          return (
            <Pressable
              key={String(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={option.label}
              onPress={() => {
                tap();
                props.onChange(option.value);
              }}
              style={[
                styles.segment,
                {
                  backgroundColor: active ? palette.primary : palette.surfaceAlt,
                  borderColor: active ? palette.primary : palette.line,
                },
              ]}
            >
              <T variant="small" style={{ color: active ? palette.primaryInk : palette.inkSoft, fontFamily: 'Nunito_800ExtraBold' }}>
                {option.label}
              </T>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function SwitchRow(props: {
  label: string;
  body?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.switchRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <T variant="bodyBold">{props.label}</T>
        {props.body ? (
          <T variant="caption" tone="faint">
            {props.body}
          </T>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={props.label}
        value={props.value}
        onValueChange={(next) => {
          tap();
          props.onValueChange(next);
        }}
        disabled={props.disabled}
        trackColor={{ false: palette.line, true: palette.primary }}
        thumbColor={props.value ? palette.primaryInk : palette.surface}
        ios_backgroundColor={palette.line}
      />
    </View>
  );
}

export function Stepper(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.stepperRow}>
      <T variant="bodyBold" style={{ flex: 1 }}>
        {props.label}
      </T>
      <View style={styles.stepper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${props.label}`}
          accessibilityState={{ disabled: props.value <= props.min }}
          disabled={props.value <= props.min}
          onPress={() => {
            tap();
            props.onChange(props.value - 1);
          }}
          style={[styles.stepButton, { backgroundColor: palette.surfaceAlt, borderColor: palette.line }]}
        >
          <Icon name="minus" size={16} color={palette.ink} />
        </Pressable>
        <T variant="bodyBold" center style={{ width: 34 }}>
          {props.value}
        </T>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${props.label}`}
          accessibilityState={{ disabled: props.value >= props.max }}
          disabled={props.value >= props.max}
          onPress={() => {
            tap();
            props.onChange(props.value + 1);
          }}
          style={[styles.stepButton, { backgroundColor: palette.surfaceAlt, borderColor: palette.line }]}
        >
          <Icon name="plus" size={16} color={palette.ink} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  segmentRow: { flexDirection: 'row', gap: space.sm, paddingRight: space.sm },
  segment: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stepButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
