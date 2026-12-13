import React, { useState } from 'react';
import { View } from 'react-native';

import type { HotSeatRound, RoundAction, Session } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useSound } from '@/platform/SoundProvider';
import { space } from '@/theme/tokens';
import { Card } from '@/ui/Card';
import { T } from '@/ui/Type';

import { ChoiceButton, HandoffScreen } from './shared';

export function HotSeatRoundView(props: {
  session: Session;
  round: HotSeatRound;
  dispatch: (action: RoundAction) => void;
}) {
  const { session, round, dispatch } = props;
  const { t } = useGame();
  const sound = useSound();
  const [readyKey, setReadyKey] = useState<string | null>(null);

  const sitter = session.players.find((player) => player.id === round.sitterId) ?? session.players[0];
  const predictors = session.players.filter((player) => player.id !== round.sitterId);
  const predictor = predictors[Math.min(round.predictIndex, predictors.length - 1)] ?? session.players[0];

  if (round.stage === 'handoff') {
    return (
      <HandoffScreen
        player={sitter}
        title={t('hotseat.sitterTitle', { name: sitter.name })}
        body={t('handoff.body')}
        cta={t('handoff.cta', { name: sitter.name })}
        privacy={t('hotseat.privacy')}
        onReady={() => dispatch({ type: 'next' })}
      />
    );
  }

  if (round.stage === 'answer') {
    return (
      <View style={{ flex: 1, gap: space.lg }}>
        <View style={{ gap: space.xs }}>
          <T variant="display">{t('hotseat.answerTitle', { name: sitter.name })}</T>
          <T variant="small" tone="soft">
            {t('hotseat.answerBody')}
          </T>
        </View>

        <Card style={{ gap: space.sm, paddingVertical: space.lg }}>
          <T variant="label" tone="soft">
            {t('mode.hot-seat.title')}
          </T>
          <T variant="title">{round.question}</T>
        </Card>

        <View style={{ gap: space.sm }}>
          {round.options.map((option, index) => (
            <ChoiceButton
              key={option}
              label={option}
              accessibilityLabel={`${sitter.name}: ${option}`}
              onPress={() => {
                sound('tap');
                dispatch({ type: 'pick-option', index });
              }}
            />
          ))}
        </View>
      </View>
    );
  }

  if (round.stage === 'predict') {
    const handoffKey = `${round.id}:${round.predictIndex}`;
    if (readyKey !== handoffKey) {
      return (
        <HandoffScreen
          player={predictor}
          title={t('hotseat.predictHandoff', { name: predictor.name })}
          body={t('handoff.body')}
          cta={t('handoff.cta', { name: predictor.name })}
          privacy={t('handoff.keepPrivate')}
          onReady={() => setReadyKey(handoffKey)}
        />
      );
    }
    return (
      <View style={{ flex: 1, gap: space.lg }}>
        <View style={{ gap: space.xs }}>
          <T variant="display">{t('hotseat.predictTitle', { name: predictor.name })}</T>
          <T variant="small" tone="soft">
            {t('hotseat.predictBody', { name: sitter.name })}
          </T>
        </View>

        <Card style={{ gap: space.sm }}>
          <T variant="caption" tone="faint">
            {`${round.predictIndex + 1} / ${predictors.length}`}
          </T>
          <T variant="title">{round.question}</T>
        </Card>

        <View style={{ gap: space.sm }}>
          {round.options.map((option, index) => (
            <ChoiceButton
              key={option}
              label={option}
              accessibilityLabel={`${predictor.name}: ${option}`}
              onPress={() => {
                sound('tap');
                dispatch({ type: 'pick-option', index });
              }}
            />
          ))}
        </View>
      </View>
    );
  }

  return <View />;
}
