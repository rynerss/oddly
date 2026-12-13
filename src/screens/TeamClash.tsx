import React from 'react';
import { View } from 'react-native';

import type { Player, RoundAction, Session, TeamClashRound, TeamId } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useSound } from '@/platform/SoundProvider';

import { CluesView } from './CluesView';
import { HandoffScreen, SecretScreen } from './shared';
import { VoteView } from './VoteView';

export function TeamClashRoundView(props: {
  session: Session;
  round: TeamClashRound;
  dispatch: (action: RoundAction) => void;
}) {
  const { session, round, dispatch } = props;
  const { t } = useGame();
  const sound = useSound();

  const player = session.players[Math.min(round.revealIndex, session.players.length - 1)];
  const total = session.players.length;
  const teamName = (team: TeamId) => t(team === 'a' ? 'teamclash.teamA' : 'teamclash.teamB');
  const teamPlayers = (team: TeamId): Player[] =>
    round.teams[team]
      .map((id) => session.players.find((entry) => entry.id === id))
      .filter((entry): entry is Player => Boolean(entry));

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

  if (round.stage === 'secret') {
    const team: TeamId = round.teams.a.includes(player.id) ? 'a' : 'b';
    const isImpostor = round.impostorIds.includes(player.id);
    return (
      <SecretScreen
        playerName={player.name}
        chipLabel={t('teamclash.chip')}
        headerChip={t('mode.team-clash.title')}
        valueLabel={t('secret.oddWord')}
        value={isImpostor ? null : round.word}
        subtitle={teamName(team)}
        category={round.category}
        roleNote={
          isImpostor
            ? t('teamclash.roleImpostor', { team: teamName(team) })
            : t('teamclash.roleCrew', { team: teamName(team) })
        }
        impostor={isImpostor}
        holdLabel={t('secret.holdLabel')}
        holdHint={t('secret.holdHint')}
        countdownLabel={(seconds) => t('secret.hidesIn', { count: seconds })}
        continueLabel={t('secret.continue')}
        stepLabel={`${round.revealIndex + 1} / ${total}`}
        onReveal={() => sound('reveal')}
        onContinue={() => dispatch({ type: 'hide' })}
      />
    );
  }

  if (round.stage === 'clues') {
    return (
      <CluesView
        title={t('teamclash.cluesTitle')}
        body={t('teamclash.cluesBody')}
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

  if (round.stage === 'vote') {
    const target: TeamId = round.voteTeam === 'a' ? 'b' : 'a';
    const accused = round.accusations[round.voteTeam];
    return (
      <VoteView
        title={t('teamclash.voteTitle', { team: teamName(round.voteTeam) })}
        body={t('teamclash.voteBody', { target: teamName(target) })}
        players={teamPlayers(target)}
        selected={accused ? [accused] : []}
        max={1}
        onToggle={(playerId) => {
          sound('tap');
          dispatch({ type: 'accuse', playerId });
        }}
        onReveal={() => {
          sound('tap');
          dispatch({ type: 'submit-vote' });
        }}
        cta={round.voteTeam === 'a' ? t('teamclash.voteNext', { team: teamName('b') }) : t('vote.reveal')}
      />
    );
  }

  return <View />;
}
