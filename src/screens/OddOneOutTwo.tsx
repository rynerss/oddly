import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { OddOneOutTwoRound, RoundAction, Session } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useSound } from '@/platform/SoundProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { T } from '@/ui/Type';

/**
 * Odd One Out for Two: no handoff. Both partners look at the same four
 * words, agree on the stranger, then tap it together.
 */
export function OddOneOutTwoRoundView(props: {
  session: Session;
  round: OddOneOutTwoRound;
  dispatch: (action: RoundAction) => void;
}) {
  const { session, round, dispatch } = props;
  const { t } = useGame();
  const { palette } = useTheme();
  const sound = useSound();
  const [picked, setPicked] = useState<number | null>(null);

  return (
    <View style={{ flex: 1, gap: space.lg }}>
      <View style={{ gap: space.xs }}>
        <Chip label={t('oo2.chip')} tone="sun" icon="sparkle" />
        <T variant="display">{t('oo2.title')}</T>
        <T variant="small" tone="soft">
          {t('oo2.body')}
        </T>
      </View>

      <View style={styles.grid}>
        {round.words.map((word, index) => {
          const active = picked === index;
          return (
            <Pressable
              key={`${word}-${index}`}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t('oo2.wordA11y', { word })}
              onPress={() => {
                sound('tap');
                setPicked(index);
              }}
              style={[
                styles.tile,
                {
                  backgroundColor: active ? palette.primary + '18' : palette.surface,
                  borderColor: active ? palette.primary : palette.line,
                  borderWidth: active ? 2 : 1,
                },
              ]}
            >
              <T variant="title" center>
                {word}
              </T>
              {active ? <Chip label={t('common.done')} tone="primary" /> : null}
            </Pressable>
          );
        })}
      </View>

      <Card style={{ gap: space.xs }} tint="sunken">
        <T variant="label" tone="soft">
          {t('oo2.howTitle')}
        </T>
        <T variant="caption" tone="faint">
          {t('oo2.howBody', { count: session.players.length })}
        </T>
      </Card>

      <View style={{ marginTop: 'auto', gap: space.sm }}>
        <Button
          label={t('oo2.lock')}
          size="lg"
          full
          disabled={picked === null}
          onPress={() => {
            if (picked === null) return;
            dispatch({ type: 'pick-word', index: picked });
          }}
        />
        <T variant="caption" tone="faint" center>
          {t('oo2.hint')}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 106,
    borderRadius: radius.lg,
    padding: space.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
});
