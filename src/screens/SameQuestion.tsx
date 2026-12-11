import React from 'react';
import { View } from 'react-native';

import type { RoundAction, SameQuestionRound, Session } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useSound } from '@/platform/SoundProvider';

import { CluesView } from './CluesView';
import { isOwnPhoneSeat, mySeatIndexOf, OwnPhoneWaiting, OwnPhoneWaitingStage } from './OwnPhone';
import { HandoffScreen, SecretScreen } from './shared';
import { VoteView } from './VoteView';

export function SameQuestionRoundView(props: {
  session: Session;
  round: SameQuestionRound;
  dispatch: (action: RoundAction) => void;
}) {
  const { session, round, dispatch } = props;
  const { t } = useGame();
  const sound = useSound();
  const player = session.players[Math.min(round.revealIndex, session.players.length - 1)];
  const total = session.players.length;
  const myIndex = mySeatIndexOf(session);
  const currentIsOwnSeat = isOwnPhoneSeat(session, round.revealIndex);
  const isMyTurn = myIndex >= 0 && round.revealIndex === myIndex;
  const hideSecretFromMe = myIndex >= 0 && !isMyTurn;

  if (round.stage === 'handoff' && (hideSecretFromMe || currentIsOwnSeat)) {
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
    const isOdd = player.id === round.oddPlayerId;
    return (
      <SecretScreen
        playerName={player.name}
        chipLabel={t('mode.same-question.title')}
        headerChip={t('mode.same-question.title')}
        valueLabel={t('secret.yourQuestion')}
        value={isOdd ? round.oddPrompt : round.samePrompt}
        category={round.category}
        roleNote={t('secret.crewQuestion')}
        holdLabel={t('secret.holdLabelQuestion')}
        holdHint={t('secret.holdHint')}
        continueLabel={t('secret.continue')}
        stepLabel={`${round.revealIndex + 1} / ${total}`}
        onReveal={() => sound('reveal')}
        onContinue={() => dispatch({ type: 'hide' })}
      />
    );
  }

  if (round.stage === 'discuss' && myIndex >= 0) {
    return <OwnPhoneWaitingStage title={t('clues.title')} body={t('own.discuss')} />;
  }

  if (round.stage === 'discuss') {
    return (
      <CluesView
        title={t('mode.same-question.step2')}
        body={t('secret.crewQuestion')}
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
    return <OwnPhoneWaitingStage title={t('vote.titleSame')} body={t('own.voteTogether')} />;
  }

  if (round.stage === 'vote') {
    return (
      <VoteView
        title={t('vote.titleSame')}
        body={t('vote.bodySame')}
        players={session.players}
        selected={round.accusedId ? [round.accusedId] : []}
        max={1}
        onToggle={(playerId) => dispatch({ type: 'accuse', playerId })}
        onReveal={() => {
          sound('tap');
          dispatch({ type: 'submit-vote' });
        }}
      />
    );
  }

  return <View />;
}
