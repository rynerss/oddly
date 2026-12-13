import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import type { Player } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { PlayerTile } from './shared';
import { T } from '@/ui/Type';

export function VoteView(props: {
  title: string;
  body: string;
  players: Player[];
  selected: string[];
  max: number;
  onToggle: (playerId: string) => void;
  onReveal: () => void;
  cta?: string;
  clues?: Record<string, string>;
  onClue?: (playerId: string, clue: string) => void;
}) {
  const { t } = useGame();
  const { palette } = useTheme();
  const [logging, setLogging] = useState(false);

  return (
    <View style={{ flex: 1, gap: space.lg }}>
      <View style={{ gap: space.xs }}>
        <T variant="display">{props.title}</T>
        <T variant="small" tone="soft">
          {props.body}
        </T>
      </View>

      <View style={styles.grid}>
        {props.players.map((player) => {
          const selected = props.selected.includes(player.id);
          const atLimit = props.selected.length >= props.max && !selected;
          return (
            <PlayerTile
              key={player.id}
              player={player}
              selected={selected}
              disabled={atLimit}
              onPress={() => props.onToggle(player.id)}
              accessibilityLabel={t('vote.a11yPlayer', { name: player.name })}
            />
          );
        })}
      </View>

      {props.onClue && props.clues ? (
        <Card style={{ gap: space.sm }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: logging }}
            onPress={() => setLogging((current) => !current)}
            style={styles.logToggle}
          >
            <Icon name="copy" size={16} color={palette.inkSoft} />
            <T variant="caption" tone="soft" style={{ flex: 1 }}>
              {t('vote.cluesToggle')} · {t('common.optional')}
            </T>
            <Icon name={logging ? 'minus' : 'chevron'} size={16} color={palette.inkSoft} />
          </Pressable>
          {logging ? (
            <ScrollView style={{ maxHeight: 220 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={{ gap: space.sm, paddingTop: space.sm }}>
                {props.players.map((player) => (
                  <View key={player.id} style={[styles.clueRow, { borderColor: palette.line }]}>
                    <T variant="caption" tone="faint" style={{ width: 74 }} numberOfLines={1}>
                      {player.name}
                    </T>
                    <TextInput
                      defaultValue={props.clues?.[player.id] ?? ''}
                      onChangeText={(value) => props.onClue?.(player.id, value)}
                      placeholder={t('vote.cluePlaceholder', { name: player.name })}
                      placeholderTextColor={palette.inkFaint}
                      accessibilityLabel={t('vote.cluePlaceholder', { name: player.name })}
                      maxLength={24}
                      style={[styles.clueInput, { color: palette.ink }]}
                    />
                  </View>
                ))}
              </View>
            </ScrollView>
          ) : null}
        </Card>
      ) : null}

      <View style={styles.footer}>
        <Chip
          label={
            props.selected.length === 0
              ? t('vote.noneSelected')
              : t('common.playersOne', { count: props.selected.length })
          }
          tone={props.selected.length === 0 ? 'locked' : 'primary'}
          icon={props.selected.length === 0 ? 'warning' : 'check'}
        />
        <Button label={props.cta ?? t('vote.reveal')} size="lg" full onPress={props.onReveal} disabled={props.selected.length === 0} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' },
  footer: { marginTop: 'auto', gap: space.sm },
  logToggle: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  clueRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderBottomWidth: 1, paddingBottom: 6 },
  clueInput: { flex: 1, fontSize: 15, paddingVertical: 4 },
});
