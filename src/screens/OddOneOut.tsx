import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { normalizeWord } from '@/game/scoring';
import type { OddOneOutRound, RoundAction, Session } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { T } from '@/ui/Type';
import { useSound } from '@/platform/SoundProvider';

import { CluesView } from './CluesView';
import { hasOwnPhoneMode, isOwnPhoneSeat, mySeatIndexOf, OwnPhoneWaiting, OwnPhoneWaitingStage } from './OwnPhone';
import { HandoffScreen, SecretScreen } from './shared';
import { VoteView } from './VoteView';

export function OddOneOutRoundView(props: {
  session: Session;
  round: OddOneOutRound;
  dispatch: (action: RoundAction) => void;
}) {
  const { session, round, dispatch } = props;
  const { t } = useGame();
  const { palette } = useTheme();
  const sound = useSound();
  const [guess, setGuess] = useState<string | null>(null);
  const player = session.players[Math.min(round.revealIndex, session.players.length - 1)];
  const total = session.players.length;
  const myIndex = mySeatIndexOf(session);
  const ownMode = hasOwnPhoneMode(session);
  const currentIsOwnSeat = isOwnPhoneSeat(session, round.revealIndex);
  const isMyTurn = myIndex >= 0 && round.revealIndex === myIndex;
  // On a joiner/watch phone, never show another player's secret. The local
  // cursor can skip straight to this device's seat (or past all secrets).
  const hideSecretFromMe = ownMode && myIndex >= 0 && !isMyTurn;

  if (round.stage === 'handoff' && ownMode && (hideSecretFromMe || currentIsOwnSeat)) {
    return (
      <OwnPhoneWaiting
        player={player}
        myIndex={myIndex}
        total={total}
        doneStageLabel={t('own.skipToClues')}
        onSkipToMine={myIndex >= 0 && !isMyTurn ? () => dispatch({ type: 'skip-secret', toIndex: myIndex }) : undefined}
        onSkipToClues={() => dispatch({ type: 'skip-secret', toIndex: total })}
      />
    );
  }

  if (round.stage === 'handoff') {
    return (
      <HandoffScreen
        player={player}
        title={t('handoff.title', { name: player.name })}
        body={t('handoff.body')}
        cta={t('handoff.cta', { name: player.name })}
        privacy={t('handoff.privacy')}
        onReady={() => dispatch({ type: 'next' })}
      />
    );
  }

  if (round.stage === 'secret' && hideSecretFromMe) {
    return (
      <OwnPhoneWaiting
        player={player}
        myIndex={myIndex}
        total={total}
        doneStageLabel={t('own.skipToClues')}
        onSkipToMine={myIndex >= 0 ? () => dispatch({ type: 'skip-secret', toIndex: myIndex }) : undefined}
        onSkipToClues={() => dispatch({ type: 'skip-secret', toIndex: total })}
      />
    );
  }

  if (round.stage === 'secret') {
    const isImpostor = round.impostorIds.includes(player.id);
    const blind = isImpostor && session.settings.blindImpostor;
    return (
      <SecretScreen
        playerName={player.name}
        chipLabel={t('secret.impostor')}
        headerChip={t('mode.odd-one-out.title')}
        valueLabel={t('secret.oddWord')}
        value={blind ? null : isImpostor ? round.decoyWord : round.word}
        category={round.category}
        roleNote={
          isImpostor
            ? blind
              ? t('secret.impostorBlind')
              : t('secret.roleImpostor')
            : t('secret.roleCrew')
        }
        impostor={isImpostor}
        holdLabel={t('secret.holdLabel')}
        holdHint={t('secret.holdHint')}
        continueLabel={t('secret.continue')}
        stepLabel={`${round.revealIndex + 1} / ${total}`}
        onReveal={() => sound('reveal')}
        onContinue={() => dispatch({ type: 'hide' })}
      />
    );
  }

  if (round.stage === 'clues' && myIndex >= 0) {
    return (
      <OwnPhoneWaitingStage
        title={t('clues.title')}
        body={t('own.discuss')}
        actionLabel={t('clues.vote')}
        onAction={() => dispatch({ type: 'skip-secret', toIndex: total })}
      />
    );
  }

  if (round.stage === 'clues') {
    return (
      <CluesView
        title={t('clues.title')}
        body={t('clues.body')}
        category={round.category}
        order={session.players}
        timerSeconds={session.settings.timerSeconds}
        cta={t('clues.vote')}
        onNext={() => {
          sound('tap');
          dispatch({ type: 'next' });
        }}
      />
    );
  }

  if (round.stage === 'vote' && myIndex >= 0) {
    return (
      <OwnPhoneWaitingStage title={t('vote.titleOdd')} body={t('own.voteTogether')} />
    );
  }

  if (round.stage === 'vote') {
    return (
      <VoteView
        title={t('vote.titleOdd')}
        body={t('vote.bodyOdd', { count: round.impostorIds.length })}
        players={session.players}
        selected={round.accusedIds}
        max={round.impostorIds.length}
        onToggle={(playerId) => dispatch({ type: 'accuse', playerId })}
        onReveal={() => {
          sound('tap');
          dispatch({ type: 'submit-vote' });
        }}
        clues={round.clues}
        onClue={(playerId, clue) => dispatch({ type: 'set-clue', playerId, clue })}
      />
    );
  }

  if (round.stage === 'guess') {
    const guesser = session.players.find((entry) => entry.id === round.guesserId) ?? session.players[0];
    const guesserIndex = session.players.findIndex((entry) => entry.id === round.guesserId);
    const isMyGuess = myIndex >= 0 && guesserIndex === myIndex;
    if (myIndex >= 0 && !isMyGuess) {
      return <OwnPhoneWaitingStage title={t('guess.title', { name: guesser.name })} body={t('own.guessWait')} />;
    }
    const submit = (word: string) => {
      sound(normalizeWord(word) === normalizeWord(round.word) ? 'win' : 'lose');
      dispatch({ type: 'guess', word });
    };
    return (
      <View style={{ flex: 1, gap: space.lg }}>
        <View style={{ gap: space.xs }}>
          <T variant="display">{t('guess.title', { name: guesser.name })}</T>
          <T variant="small" tone="soft">
            {t('guess.body')}
          </T>
        </View>

        <Card style={{ gap: space.sm }}>
          <View style={styles.guessHead}>
            <Chip label={t('secret.category')} tone="locked" />
            <T variant="title">{round.category}</T>
          </View>
          <T variant="caption" tone="faint">
            {round.crewWon ? t('result.crewWins') : t('result.impostorWins')} · {t('guess.chip')}
          </T>
        </Card>

        <View style={{ gap: space.sm }}>
          {round.guessOptions.map((option) => {
            const selected = guess === option;
            return (
              <View key={option}>
                <Card
                  onPress={() => setGuess(option)}
                  accessibilityLabel={option}
                  style={{
                    borderColor: selected ? palette.primary : palette.line,
                    borderWidth: selected ? 2 : 1,
                    backgroundColor: selected ? palette.primary + '16' : palette.surface,
                    paddingVertical: space.md,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                    <T variant="bodyBold" style={{ flex: 1 }}>
                      {option}
                    </T>
                    {selected ? <Chip label={t('common.done')} tone="primary" /> : null}
                  </View>
                </Card>
              </View>
            );
          })}
        </View>

        <View style={{ marginTop: 'auto', gap: space.sm }}>
          <Button
            label={t('guess.lock')}
            size="lg"
            full
            disabled={!guess}
            onPress={() => guess && submit(guess)}
          />
          <Button
            label={t('guess.pass')}
            variant="ghost"
            full
            onPress={() => {
              sound('tap');
              dispatch({ type: 'guess', word: '' });
            }}
          />
        </View>
      </View>
    );
  }

  return <View />;
}

const styles = StyleSheet.create({
  guessHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  roundChip: { borderRadius: radius.pill },
});
