import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { useGame } from '@/state/GameProvider';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';
import { HowToSteps } from '@/screens/shared';

/** Three steps and one tap to a real game. */
export default function HowToPlayScreen() {
  const { t } = useGame();
  const steps = [t('quick.step1'), t('quick.step2'), t('quick.step3')];

  return (
    <Screen
      footer={
        <View style={{ gap: space.sm }}>
          <Button
            label={t('quick.start')}
            size="lg"
            full
            onPress={() =>
              router.replace({ pathname: '/setup', params: { lane: 'friends', mode: 'odd-one-out' } })
            }
          />
          <Button label={t('quick.other')} variant="ghost" full onPress={() => router.replace('/')} />
        </View>
      }
    >
      <TopBar title={t('quick.cta')} onBack={() => router.back()} backLabel={t('common.a11yBack')} />

      <View style={{ gap: space.xs }}>
        <Chip label={t('quick.cta')} tone="sun" icon="sparkle" />
        <T variant="display">{t('quick.title')}</T>
      </View>

      <Card style={{ gap: space.md }}>
        <HowToSteps steps={steps} />
      </Card>
    </Screen>
  );
}
