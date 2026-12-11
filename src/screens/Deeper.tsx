import React from 'react';
import { StyleSheet, View } from 'react-native';

import { getPack } from '@/content';
import type { CardItem } from '@/content/types';
import type { DeeperRound, RoundAction, Session } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useSound } from '@/platform/SoundProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { T } from '@/ui/Type';
import { Avatar } from '@/ui/Avatar';

export function DeeperRoundView(props: {
  session: Session;
  round: DeeperRound;
  dispatch: (action: RoundAction) => void;
}) {
  const { session, round, dispatch } = props;
  const { t } = useGame();
  const sound = useSound();
  const { palette } = useTheme();
  const pack = getPack(round.packId);
  const cards = pack?.kind === 'cards' ? (pack.items as CardItem[]) : [];
  const current = cards.find((card) => card.id === round.cardIds[round.cardIndex]);
  const reader = session.players[round.cardIndex % session.players.length];
  const answerer = session.players[(round.cardIndex + 1) % session.players.length];
  const atDeepest = round.heat === 'deep';

  if (!current) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <T variant="body" center tone="soft">
          {t('result.deeperBody')}
        </T>
        <Button label={t('result.nextRound')} full onPress={() => dispatch({ type: 'end' })} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, gap: space.lg }}>
      <View style={styles.metaRow}>
        <Chip label={t('deeper.counter', { count: round.cardIndex + 1, total: round.cardIds.length })} tone="locked" />
        <Chip
          label={t(
            round.heat === 'sweet'
              ? 'setup.heatSweet'
              : round.heat === 'spicy'
                ? 'setup.heatSpicy'
                : 'setup.heatDeep',
          )}
          tone={round.heat === 'deep' ? 'accent' : 'sun'}
        />
      </View>

      <View style={[styles.cardWrap, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        <T variant="display" style={{ color: palette.primary, opacity: 0.4, fontSize: 58, lineHeight: 58 }}>
          “
        </T>
        <T variant="title" center>
          {current.text}
        </T>
        {current.followUp ? (
          <T variant="small" tone="soft" center style={styles.followUp}>
            {current.followUp}
          </T>
        ) : null}
        <View style={[styles.divider, { backgroundColor: palette.line }]} />
        <View style={styles.readers}>
          <Avatar index={reader.avatar} size={34} />
          <T variant="caption" tone="faint" style={{ flexShrink: 1 }}>
            {reader.name} reads · {answerer.name} answers
          </T>
        </View>
      </View>

      <View style={{ gap: space.sm }}>
        <Button
          label={t('deeper.next')}
          size="lg"
          full
          onPress={() => {
            sound('tap');
            dispatch({ type: 'next' });
          }}
        />
        <View style={styles.secondaryRow}>
          <Button
            label={t('deeper.warmer')}
            variant="secondary"
            disabled={atDeepest}
            onPress={() => {
              sound('reveal');
              dispatch({ type: 'escalate' });
            }}
            style={{ flex: 1 }}
          />
          <Button
            label={t('deeper.endNight')}
            variant="ghost"
            onPress={() => dispatch({ type: 'end' })}
            style={{ flex: 1 }}
          />
        </View>
      </View>
      <T variant="caption" tone="faint" center>
        {t('mode.deeper.step3')}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  metaRow: { flexDirection: 'row', gap: space.sm, justifyContent: 'space-between', flexWrap: 'wrap' },
  cardWrap: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: space.xl,
    gap: space.sm,
    flex: 1,
    justifyContent: 'center',
    minHeight: 300,
  },
  followUp: { marginTop: space.xs },
  divider: { height: 1, marginTop: space.lg },
  readers: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md },
  secondaryRow: { flexDirection: 'row', gap: space.sm },
});
