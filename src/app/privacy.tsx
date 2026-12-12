import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { useGame } from '@/state/GameProvider';
import { space } from '@/theme/tokens';
import { Card, Chip } from '@/ui/Card';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';

export default function PrivacyScreen() {
  const { t } = useGame();

  const sections = [
    { title: t('privacy.storedTitle'), body: t('privacy.storedBody') },
    { title: t('privacy.notStoredTitle'), body: t('privacy.notStoredBody') },
    { title: t('privacy.tipsTitle'), body: t('privacy.tipsBody') },
    { title: t('privacy.contactTitle'), body: t('privacy.contactBody') },
  ];

  return (
    <Screen>
      <TopBar title={t('privacy.title')} onBack={() => router.back()} backLabel={t('common.a11yBack')} />

      <View style={{ gap: space.xs }}>
        <Chip label={t('privacy.kicker')} tone="sun" icon="lock" />
        <T variant="display">{t('privacy.title')}</T>
        <T variant="body" tone="soft">
          {t('privacy.body')}
        </T>
        <T variant="caption" tone="faint">
          {t('privacy.updated')}
        </T>
      </View>

      {sections.map((section) => (
        <Card key={section.title} style={{ gap: space.xs }}>
          <T variant="headline">{section.title}</T>
          <T variant="small" tone="soft">
            {section.body}
          </T>
        </Card>
      ))}
    </Screen>
  );
}
