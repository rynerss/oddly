import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getPack } from '@/content';
import type { DareItem } from '@/content/types';
import type { DareDiceRound, RoundAction, Session } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useSound } from '@/platform/SoundProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { T } from '@/ui/Type';

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function DieFace({ value, size = 96 }: { value: number; size?: number }) {
  const { palette } = useTheme();
  const pips = PIPS[value] ?? PIPS[1];
  return (
    <View
      style={[styles.die, { width: size, height: size, backgroundColor: palette.surface, borderColor: palette.line }]}
      accessibilityRole="image"
      accessibilityLabel={`Die showing ${value}`}
    >
      <View style={styles.pipGrid}>
        {Array.from({ length: 9 }, (_, index) => (
          <View
            key={index}
            style={{
              width: size * 0.14,
              height: size * 0.14,
              borderRadius: 999,
              backgroundColor: pips.includes(index) ? palette.primary : 'transparent',
            }}
          />
        ))}
      </View>
    </View>
  );
}

export function DareRoundView(props: {
  session: Session;
  round: DareDiceRound;
  dispatch: (action: RoundAction) => void;
}) {
  const { session, round, dispatch } = props;
  const { t } = useGame();
  const sound = useSound();
  const [rolling, setRolling] = useState(false);
  const [preview, setPreview] = useState(1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const roller = session.players[round.rollerIndex % session.players.length];
  const pack = getPack(round.packId);
  const dares = pack?.kind === 'dares' ? (pack.items as DareItem[]) : [];
  const dare = dares.find((entry) => entry.id === round.dareId);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const roll = () => {
    if (rolling) return;
    sound('tap');
    setRolling(true);
    const interval = setInterval(() => setPreview(1 + Math.floor(Math.random() * 6)), 80);
    const stop = setTimeout(() => {
      clearInterval(interval);
      setRolling(false);
      dispatch({ type: 'roll' });
    }, 700);
    timers.current.push(stop);
  };

  return (
    <View style={{ flex: 1, gap: space.lg }}>
      <View style={styles.metaRow}>
        <Chip label={t('common.round', { count: round.roundNumber })} tone="locked" />
        <Chip label={t('result.dareDone', { count: round.completed.length })} tone="good" />
        <Chip label={t('result.skipsLeft', { count: round.skipTokens })} tone="locked" />
      </View>

      {round.stage === 'roll' ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xl }}>
          <T variant="title" center>
            {t('handoff.cta', { name: roller.name })}
          </T>
          <DieFace value={rolling ? preview : 1} size={110} />
          <T variant="small" tone="soft" center>
            {t('mode.dare-dice.step1')}
          </T>
          <Button label={t('dare.roll')} size="lg" onPress={roll} disabled={rolling} style={{ minWidth: 220 }} />
        </View>
      ) : null}

      {round.stage === 'dare' && dare ? (
        <View style={{ flex: 1, gap: space.lg }}>
          <Card style={styles.dareCard}>
            <View style={styles.dareHead}>
              <DieFace value={round.die ?? 1} size={54} />
              <Chip
                label={t(
                  dare.intensity === 1 ? 'setup.heatSweet' : dare.intensity === 2 ? 'setup.heatSpicy' : 'setup.heatDeep',
                )}
                tone={dare.intensity === 3 ? 'accent' : 'sun'}
              />
            </View>
            <T variant="title" center>
              {dare.text}
            </T>
            <T variant="caption" tone="faint" center>
              {roller.name} · {t('mode.dare-dice.step2')}
            </T>
          </Card>

          <View style={{ marginTop: 'auto', gap: space.sm }}>
            <Button
              label={t('common.done')}
              size="lg"
              full
              onPress={() => {
                sound('win');
                dispatch({ type: 'complete-dare' });
              }}
            />
            <Button
              label={t('common.skip')}
              variant="secondary"
              full
              disabled={round.skipTokens <= 0}
              onPress={() => {
                sound('tap');
                dispatch({ type: 'skip-dare' });
              }}
            />
            <Button
              label={t('common.endGame')}
              variant="ghost"
              full
              onPress={() => dispatch({ type: 'end' })}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  metaRow: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  die: {
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  pipGrid: { width: '62%', aspectRatio: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignContent: 'space-between' },
  dareCard: { gap: space.lg, paddingVertical: space.xl, flex: 1, justifyContent: 'center', minHeight: 260 },
  dareHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
