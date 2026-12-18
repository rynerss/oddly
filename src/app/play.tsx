import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import type { ModeId } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import type { TKey } from '@/i18n';
import { useSound } from '@/platform/SoundProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { Sheet } from '@/ui/Sheet';
import { T } from '@/ui/Type';
import { OddOneOutRoundView } from '@/screens/OddOneOut';
import { OddOneOutTwoRoundView } from '@/screens/OddOneOutTwo';
import { SameQuestionRoundView } from '@/screens/SameQuestion';
import { HotSeatRoundView } from '@/screens/HotSeat';
import { TeamClashRoundView } from '@/screens/TeamClash';
import { KnowMeRoundView, WhoSaidSorryRoundView } from '@/screens/Couples';
import { DeeperRoundView } from '@/screens/Deeper';
import { DareRoundView } from '@/screens/DareDice';
import { RoundTop } from '@/screens/shared';

export default function PlayScreen() {
  const { session, round, roundError, dispatch, endSession, t } = useGame();
  const { palette } = useTheme();
  const sound = useSound();
  const [endOpen, setEndOpen] = useState(false);
  const [passedFor, setPassedFor] = useState<string | null>(null);

  useEffect(() => {
    if (round?.finished) router.replace('/result');
  }, [round?.finished]);

  if (!session || !round) {
    if (roundError) {
      return (
        <Screen>
          <View style={{ flex: 1, justifyContent: 'center', gap: space.lg }}>
            <T variant="display" center>
              {t('errors.round')}
            </T>
            <T variant="body" tone="soft" center>
              {t('errors.roundBody')}
            </T>
            <Button label={t('common.back')} onPress={() => router.replace('/')} full />
          </View>
        </Screen>
      );
    }
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', gap: space.lg }}>
          <T variant="body" tone="soft" center>
            {t('common.loading')}
          </T>
          <Button label={t('common.back')} onPress={() => router.replace('/')} full />
        </View>
      </Screen>
    );
  }

  // First-round start screen for groups: one big "pass the phone" beat.
  if (session.lane !== 'couples' && round.roundNumber === 1 && passedFor !== session.id) {
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.lg }}>
          <View
            style={{
              width: 112,
              height: 112,
              borderRadius: 56,
              backgroundColor: palette.primary + '16',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="phone" size={56} color={palette.primary} />
          </View>
          <T variant="hero" center>
            {t('pass.title')}
          </T>
          <T variant="body" tone="soft" center>
            {t('pass.body')}
          </T>
          <View style={{ alignSelf: 'stretch', marginTop: space.md }}>
            <Button label={t('pass.cta')} size="lg" full onPress={() => setPassedFor(session.id)} />
          </View>
        </View>
      </Screen>
    );
  }

  const body = (() => {
    switch (round.mode) {
      case 'odd-one-out':
        return <OddOneOutRoundView session={session} round={round} dispatch={dispatch} />;
      case 'odd-one-out-two':
        return <OddOneOutTwoRoundView session={session} round={round} dispatch={dispatch} />;
      case 'same-question':
        return <SameQuestionRoundView session={session} round={round} dispatch={dispatch} />;
      case 'hot-seat':
        return <HotSeatRoundView session={session} round={round} dispatch={dispatch} />;
      case 'team-clash':
        return <TeamClashRoundView session={session} round={round} dispatch={dispatch} />;
      case 'who-said-sorry-first':
        return <WhoSaidSorryRoundView session={session} round={round} dispatch={dispatch} />;
      case 'know-me':
        return <KnowMeRoundView session={session} round={round} dispatch={dispatch} />;
      case 'deeper':
        return <DeeperRoundView session={session} round={round} dispatch={dispatch} />;
      case 'dare-dice':
        return <DareRoundView session={session} round={round} dispatch={dispatch} />;
      default:
        return null;
    }
  })();

  return (
    <View style={{ flex: 1 }}>
    <Screen
      contentStyle={{
        paddingBottom:
          (round.mode === 'odd-one-out' || round.mode === 'team-clash') && round.stage === 'secret'
            ? space.lg
            : round.mode === 'same-question' && round.stage === 'secret'
              ? space.lg
              : round.mode === 'who-said-sorry-first' || round.mode === 'know-me'
                ? space.lg
                : space.xl,
      }}
    >
      <RoundTop
        label={`${t('common.round', { count: round.roundNumber })} · ${t(`mode.${round.mode}.title` as TKey)}`}
        closeLabel={t('common.a11yClose')}
        onEnd={() => {
          sound('tap');
          setEndOpen(true);
        }}
      />
      {body}

    </Screen>
    <Sheet visible={endOpen} onClose={() => setEndOpen(false)} closeLabel={t('common.close')}>
            <T variant="title">{t('end.title')}</T>
            <T variant="small" tone="soft">
              {t('end.body')}
            </T>
            <View style={{ gap: space.sm, marginTop: space.sm }}>
              <Button label={t('end.keep')} full onPress={() => setEndOpen(false)} />
              <Button
                label={t('end.confirm')}
                variant="ghost"
                full
                onPress={() => {
                  setEndOpen(false);
                  endSession();
                  router.replace('/');
                }}
              />
            </View>
    </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
});
