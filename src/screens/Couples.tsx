import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { KnowMeRound, RoundAction, Session, WhoSaidSorryRound } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useSound } from '@/platform/SoundProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Card } from '@/ui/Card';
import { T } from '@/ui/Type';

import { ChoiceButton, HandoffScreen, PlayerTile } from './shared';
import { mySeatIndexOf, OwnPhoneWaitingStage } from './OwnPhone';

export function WhoSaidSorryRoundView(props: {
  session: Session;
  round: WhoSaidSorryRound;
  dispatch: (action: RoundAction) => void;
}) {
  const { session, round, dispatch } = props;
  const { t } = useGame();
  const sound = useSound();
  const [handoffDone, setHandoffDone] = useState<string | null>(null);
  const myIndex = mySeatIndexOf(session);
  const picker = session.players[Math.min(round.pickerIndex, session.players.length - 1)];
  const pickerIndex = session.players.findIndex((entry) => entry.id === picker.id);
  const isMyPick = myIndex >= 0 && pickerIndex === myIndex;
  // Joiner phone: only the picker in this seat may pick; the other partner's
  // pick would leak if shown here, so wait for the out-loud reveal instead.
  if (myIndex >= 0 && !isMyPick) {
    return (
      <OwnPhoneWaitingStage
        title={t('own.pickWait', { name: picker.name })}
        body={t('own.pickYours')}
      />
    );
  }
  const handoffKey = `${round.id}:${round.pickerIndex}`;

  if (round.pickerIndex > 0 && handoffDone !== handoffKey) {
    return (
      <HandoffScreen
        player={picker}
        title={t('handoff.title', { name: picker.name })}
        body={t('handoff.body')}
        cta={t('handoff.cta', { name: picker.name })}
        privacy={t('handoff.keepPrivate')}
        onReady={() => setHandoffDone(handoffKey)}
      />
    );
  }

  return (
    <View style={{ flex: 1, gap: space.lg }}>
      <Card style={styles.promptCard}>
        <T variant="label" tone="soft" center>
          {t('mode.who-said-sorry-first.tagline')}
        </T>
        <T variant="title" center>
          {round.prompt}
        </T>
      </Card>

      <T variant="bodyBold" center>
        {t('couple.pickTitle', { name: picker.name })}
      </T>
      <T variant="caption" tone="faint" center>
        {t('couple.pickBody')}
      </T>

      <View style={styles.pickRow}>
        {session.players.map((player) => (
          <PlayerTile
            key={player.id}
            player={player}
            disabled={player.id === picker.id}
            caption={player.id === picker.id ? t('couple.you') : undefined}
            onPress={() => {
              sound('tap');
              dispatch({ type: 'pick', playerId: player.id });
            }}
            accessibilityLabel={`${picker.name}: ${player.name}`}
          />
        ))}
      </View>

      <T variant="caption" tone="faint" center>
        {t('mode.who-said-sorry-first.step2')}
      </T>
    </View>
  );
}

export function KnowMeRoundView(props: {
  session: Session;
  round: KnowMeRound;
  dispatch: (action: RoundAction) => void;
}) {
  const { session, round, dispatch } = props;
  const { t } = useGame();
  const sound = useSound();
  const [guessHandoff, setGuessHandoff] = useState<string | null>(null);
  const myIndex = mySeatIndexOf(session);
  const actor = session.players.find((player) => player.id === round.actorId) ?? session.players[0];
  const partner = session.players.find((player) => player.id !== round.actorId) ?? session.players[1];
  const handoffKey = `${round.id}:guess`;
  const actorIndex = session.players.findIndex((entry) => entry.id === actor.id);
  const partnerIndex = session.players.findIndex((entry) => entry.id === partner.id);
  const isMyTurn = myIndex >= 0 && (round.stage === 'answer' ? actorIndex === myIndex : partnerIndex === myIndex);
  if (myIndex >= 0 && !isMyTurn) {
    const waitingFor = round.stage === 'answer' ? actor : partner;
    return (
      <OwnPhoneWaitingStage
        title={t('own.pickWait', { name: waitingFor.name })}
        body={t('own.pickYours')}
      />
    );
  }

  if (round.stage === 'guess' && guessHandoff !== handoffKey) {
    return (
      <HandoffScreen
        player={partner}
        title={t('handoff.title', { name: partner.name })}
        body={t('handoff.body')}
        cta={t('handoff.cta', { name: partner.name })}
        privacy={t('handoff.keepPrivate')}
        onReady={() => setGuessHandoff(handoffKey)}
      />
    );
  }

  const asking = round.stage === 'answer' ? actor : partner;

  return (
    <View style={{ flex: 1, gap: space.lg }}>
      <Card style={{ gap: space.sm }}>
        <T variant="label" tone="soft">
          {round.stage === 'answer'
            ? t('result.knowMeAnswer', { name: actor.name })
            : t('result.knowMeGuess', { name: partner.name })}
        </T>
        <T variant="title">{round.question}</T>
        {round.stage === 'guess' ? (
          <T variant="caption" tone="faint">
            {t('mode.know-me.step2')}
          </T>
        ) : null}
      </Card>

      <View style={{ gap: space.sm }}>
        {round.options.map((option, index) => (
          <ChoiceButton
            key={option}
            label={option}
            accessibilityLabel={`${asking.name}: ${option}`}
            onPress={() => {
              sound('tap');
              dispatch({ type: 'pick-option', index });
            }}
          />
        ))}
      </View>

      <T variant="caption" tone="faint" center style={{ marginTop: 'auto' }}>
        {t('setup.subtitle')}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  promptCard: { gap: space.sm, paddingVertical: space.xl },
  pickRow: { flexDirection: 'row', justifyContent: 'center', gap: space.md },
});
