import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import type { Player } from '@/game/types';
import { Avatar } from '@/ui/Avatar';
import { Card, Chip } from '@/ui/Card';
import { HoldToReveal } from '@/ui/HoldToReveal';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';
import { select } from '@/platform/haptics';

export function RoundTop(props: { label: string; onEnd: () => void; closeLabel: string }) {
  return <TopBar title={props.label} onBack={props.onEnd} backLabel={props.closeLabel} />;
}

export function PlayerOnline(props: { player: Player; index: number; total: number; caption?: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Avatar index={props.player.avatar} size={44} />
      <T variant="caption" tone="soft">
        {props.player.name}
      </T>
      <T variant="caption" tone="faint">
        {props.caption ?? `${props.index + 1}/${props.total}`}
      </T>
    </View>
  );
}

export function HandoffScreen(props: {
  player: Player;
  title: string;
  body: string;
  cta: string;
  privacy: string;
  onReady: () => void;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.handoff} accessible accessibilityLabel={props.title}>
      <View style={[styles.avatarHalo, { backgroundColor: palette.surfaceAlt }]}>
        <Avatar index={props.player.avatar} size={132} />
      </View>
      <View style={{ gap: space.xs, alignItems: 'center' }}>
        <T variant="title" center>
          {props.title}
        </T>
        <T variant="body" tone="soft" center>
          {props.body}
        </T>
      </View>
      <Chip label={props.privacy} tone="locked" icon="lock" style={{ alignSelf: 'center' }} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={props.cta}
        onPress={() => {
          select();
          props.onReady();
        }}
        style={({ pressed }) => [
          styles.readyButton,
          { backgroundColor: palette.primary, borderColor: palette.primaryEdge, opacity: pressed ? 0.9 : 1 },
        ]}
      >
        <T variant="headline" tone="primaryInk" center>
          {props.cta}
        </T>
      </Pressable>
    </View>
  );
}

export function SecretScreen(props: {
  playerName: string;
  holdLabel: string;
  holdHint: string;
  continueLabel: string;
  countdownLabel?: (seconds: number) => string;
  chipLabel: string;
  headerChip: string;
  valueLabel: string;
  value: string | null;
  subtitle?: string;
  category: string;
  roleNote: string;
  impostor?: boolean;
  onContinue: () => void;
  onReveal?: () => void;
  stepLabel: string;
}) {
  const { palette } = useTheme();
  return (
    <View style={{ flex: 1, gap: space.lg }}>
      <View style={styles.secretHead}>
        <Chip label={props.headerChip} tone="locked" />
        <T variant="caption" tone="faint">
          {props.stepLabel}
        </T>
      </View>
      <T variant="title" center>
        {props.playerName}
      </T>
      <HoldToReveal
        holdLabel={props.holdLabel}
        hint={props.holdHint}
        continueLabel={props.continueLabel}
        countdownLabel={props.countdownLabel}
        onContinue={props.onContinue}
        onReveal={props.onReveal}
      >
        <View style={[styles.secretCard, { backgroundColor: palette.surface, borderColor: palette.line }]}>
          {props.impostor ? <Chip label={props.chipLabel} tone="accent" icon="eye" /> : null}
          <T variant="label" tone="soft" center>
            {props.value ? props.valueLabel : props.category}
          </T>
          {props.value ? (
            <T variant="hero" center style={{ color: props.impostor ? palette.accent : palette.ink }}>
              {props.value}
            </T>
          ) : (
            <T variant="display" center>
              {props.category}
            </T>
          )}
          {props.subtitle ? (
            <T variant="small" tone="soft" center>
              {props.subtitle}
            </T>
          ) : null}
          <View style={[styles.roleNote, { backgroundColor: palette.surfaceAlt }]}>
            <T variant="small" center tone={props.impostor ? 'accent' : 'soft'}>
              {props.roleNote}
            </T>
          </View>
        </View>
      </HoldToReveal>
    </View>
  );
}

export function ChoiceButton(props: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  subtitle?: string;
  accessibilityLabel?: string;
  disabled?: boolean;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityState={{ selected: Boolean(props.selected), disabled: Boolean(props.disabled) }}
      disabled={props.disabled}
      onPress={() => {
        select();
        props.onPress();
      }}
      style={({ pressed }) => [
        styles.choice,
        {
          backgroundColor: props.selected ? palette.primary + '18' : palette.surface,
          borderColor: props.selected ? palette.primary : palette.line,
          borderWidth: props.selected ? 2 : 1,
          opacity: props.disabled ? 0.4 : pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <T variant="bodyBold">{props.label}</T>
        {props.subtitle ? (
          <T variant="caption" tone="faint">
            {props.subtitle}
          </T>
        ) : null}
      </View>
      <View
        style={[
          styles.check,
          {
            backgroundColor: props.selected ? palette.primary : 'transparent',
            borderColor: props.selected ? palette.primary : palette.line,
          },
        ]}
      >
        {props.selected ? <Icon name="check" size={14} color={palette.primaryInk} /> : null}
      </View>
    </Pressable>
  );
}

export function PlayerTile(props: {
  player: Player;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel: string;
  caption?: string;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ selected: Boolean(props.selected), disabled: Boolean(props.disabled) }}
      disabled={props.disabled}
      onPress={() => {
        select();
        props.onPress?.();
      }}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: props.selected ? palette.primary + '16' : palette.surface,
          borderColor: props.selected ? palette.primary : palette.line,
          opacity: props.disabled && !props.selected ? 0.45 : pressed ? 0.85 : 1,
        },
      ]}
    >
      <Avatar index={props.player.avatar} size={54} />
      <T variant="small" numberOfLines={1} style={{ fontWeight: '800' }}>
        {props.player.name}
      </T>
      {props.caption ? (
        <T variant="caption" tone="faint">
          {props.caption}
        </T>
      ) : null}
      {props.selected ? (
        <View style={[styles.tileCheck, { backgroundColor: palette.primary }]}>
          <Icon name="check" size={12} color={palette.primaryInk} />
        </View>
      ) : null}
    </Pressable>
  );
}

export function ScoreRows(props: { players: Player[]; points?: Record<string, number>; total?: boolean }) {
  const { palette } = useTheme();
  const sorted = [...props.players].sort((a, b) =>
    props.points ? (props.points[b.id] ?? 0) - (props.points[a.id] ?? 0) : b.score - a.score,
  );
  return (
    <View style={{ gap: 6 }}>
      {sorted.map((player) => (
        <View key={player.id} style={styles.scoreRow}>
          <Avatar index={player.avatar} size={30} />
          <T variant="small" style={{ flex: 1 }} numberOfLines={1}>
            {player.name}
          </T>
          <T variant="bodyBold" tone={props.points ? 'ink' : 'primary'}>
            {props.points ? (props.points[player.id] ?? 0) : player.score}
          </T>
        </View>
      ))}
      <View style={[styles.scoreRule, { backgroundColor: palette.line }]} />
    </View>
  );
}

export function HowToSteps(props: { steps: string[] }) {
  return (
    <View style={{ gap: space.sm }}>
      {props.steps.map((step, index) => (
        <View key={index} style={styles.ruleRow}>
          <View style={styles.ruleNum}>
            <T variant="caption" tone="primaryInk">
              {index + 1}
            </T>
          </View>
          <T variant="small" style={{ flex: 1 }}>
            {step}
          </T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  handoff: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xl, paddingVertical: space.xl },
  avatarHalo: { width: 172, height: 172, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  readyButton: {
    borderRadius: radius.lg,
    borderWidth: 2,
    paddingVertical: space.lg,
    paddingHorizontal: space.xxl,
    width: '100%',
  },
  secretHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secretCard: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: space.xl,
    gap: space.sm,
    alignItems: 'center',
    minWidth: 280,
    maxWidth: 360,
  },
  roleNote: { borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm, marginTop: space.sm },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    minHeight: 56,
  },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tile: {
    width: '31%',
    minWidth: 92,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.xs,
    alignItems: 'center',
    gap: 4,
  },
  tileCheck: { position: 'absolute', top: 6, right: 6, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 },
  scoreRule: { height: 1, marginVertical: 4 },
  ruleRow: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  ruleNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FF5A3C', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
});
