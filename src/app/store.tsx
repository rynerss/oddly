import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { PACKS } from '@/content';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { BottomNav } from '@/ui/BottomNav';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';

export default function StoreScreen() {
  const { t, updateSettings, session } = useGame();
  const { palette } = useTheme();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <Screen footer={<BottomNav />}>
      <TopBar title={t('common.store')} />

      <View style={{ gap: space.xs }}>
        <T variant="hero">{t('store.title')}</T>
        <T variant="small" tone="soft">
          {t('store.subtitle')}
        </T>
      </View>

      {message ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="check" size={18} color={palette.good} />
          <T variant="small" style={{ flex: 1 }}>
            {message}
          </T>
        </Card>
      ) : null}

      <View style={{ gap: space.md }}>
        {PACKS.map((pack) => {
          const selected = session?.settings.packId === pack.id;
          return (
            <Card key={pack.id} style={{ gap: space.sm }}>
              <View style={styles.head}>
                <View style={{ flex: 1, gap: 2 }}>
                  <T variant="headline">{pack.title}</T>
                  <T variant="caption" tone="faint">
                    {pack.subtitle}
                  </T>
                </View>
                <Chip label={t('store.included')} tone="good" icon="check" />
              </View>

              <View style={styles.chips}>
                <Chip label={t('store.items', { count: pack.items.length })} tone="locked" />
                <Chip label={pack.language.toUpperCase()} tone="locked" />
                {pack.familyFriendly ? <Chip label={t('store.familyChip')} tone="locked" /> : null}
                {pack.heat ? <Chip label={t('store.heatChip', { heat: pack.heat })} tone="locked" /> : null}
              </View>

              {session ? (
                <Button
                  label={selected ? t('store.selected') : t('store.use')}
                  variant={selected ? 'secondary' : 'primary'}
                  size="sm"
                  disabled={selected}
                  onPress={() => {
                    updateSettings({ packId: pack.id });
                    setMessage(t('store.selected'));
                  }}
                />
              ) : null}
            </Card>
          );
        })}
      </View>

      <Card
        style={{
          gap: space.sm,
          backgroundColor: palette.primary + '12',
          borderColor: palette.primary + '33',
        }}
      >
        <T variant="label" tone="primary">
          {t('support.kicker')}
        </T>
        <T variant="headline">{t('support.title')}</T>
        <T variant="small" tone="soft">
          {t('support.body')}
        </T>
        <Button label={t('support.cta')} onPress={() => router.push('/support')} full />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
