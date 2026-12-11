import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Player } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { TimerRing } from '@/ui/TimerRing';
import { T } from '@/ui/Type';

export function CluesView(props: {
  title: string;
  body: string;
  category?: string;
  order: Player[];
  timerSeconds: number;
  onTimerDone?: () => void;
  cta: string;
  onNext: () => void;
  footnote?: string;
}) {
  const { t } = useGame();
  const { palette } = useTheme();
  const [timerOver, setTimerOver] = useState(false);

  return (
    <View style={{ flex: 1, gap: space.lg }}>
      <View style={{ gap: space.xs }}>
        <T variant="display">{props.title}</T>
        <T variant="small" tone="soft">
          {props.body}
        </T>
      </View>

      <View style={styles.topRow}>
        {props.category ? <Chip label={t('clues.category', { category: props.category })} tone="locked" /> : <View />}
        {props.timerSeconds > 0 ? (
          <TimerRing
            seconds={props.timerSeconds}
            running={!timerOver}
            onDone={() => {
              setTimerOver(true);
              props.onTimerDone?.();
            }}
            size={68}
          />
        ) : null}
      </View>

      <Card style={{ gap: space.sm }}>
        <T variant="label" tone="soft">
          {t('clues.order')}
        </T>
        <View style={{ gap: 2 }}>
          {props.order.map((player, index) => (
            <View
              key={player.id}
              style={[
                styles.orderRow,
                index === 0 ? { backgroundColor: palette.surfaceAlt, borderRadius: radius.md } : null,
              ]}
            >
              <T variant="caption" tone="faint" style={{ width: 18 }}>
                {index + 1}
              </T>
              <Avatar index={player.avatar} size={30} />
              <T variant="small" style={{ flex: 1 }} numberOfLines={1}>
                {player.name}
              </T>
              {index === 0 ? <Chip label={t('clues.first', { name: player.name })} tone="sun" /> : null}
            </View>
          ))}
        </View>
      </Card>

      {timerOver ? (
        <T variant="small" tone="bad" center>
          {t('clues.timerDone')}
        </T>
      ) : null}

      {props.footnote ? (
        <T variant="caption" tone="faint" center>
          {props.footnote}
        </T>
      ) : null}

      <View style={{ marginTop: 'auto' }}>
        <Button label={props.cta} size="lg" full onPress={props.onNext} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 68 },
  orderRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 5, paddingHorizontal: 6 },
});
