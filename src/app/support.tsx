import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  getProvider,
  openDonationLink,
  type DonationProviderId,
} from '@/platform/donations';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { BottomNav } from '@/ui/BottomNav';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';

export default function SupportScreen() {
  const { t } = useGame();
  const { palette } = useTheme();
  const [error, setError] = useState<string | null>(null);

  const donate = async (providerId: DonationProviderId) => {
    setError(null);
    const url = getProvider(providerId).url;
    if (!url) {
      setError(t('support.notConfigured'));
      return;
    }
    const ok = await openDonationLink(url);
    if (!ok) setError(t('support.openFailed'));
  };

  const requestPack = async () => {
    const url = 'mailto:daenlabslimited@gmail.com?subject=Oddly%20pack%20feature%20request';
    window.open(url, '_blank');
  };

  return (
    <Screen footer={<BottomNav />}>
      <TopBar title={t('support.title')} />

      <View style={{ gap: space.xs }}>
        <Chip label={t('support.kicker')} tone="sun" icon="sparkle" />
        <T variant="display">{t('support.title')}</T>
        <T variant="body" tone="soft">
          {t('support.body')}
        </T>
      </View>

      <View style={styles.avatars}>
        {[0, 4, 7].map((index, position) => (
          <View key={index} style={[styles.avatarBubble, position > 0 ? { marginLeft: -12 } : null]}>
            <Avatar index={index} size={46} />
          </View>
        ))}
        <T variant="caption" tone="faint" style={{ marginLeft: space.sm, flex: 1 }}>
          {t('support.everythingFree')}
        </T>
      </View>

      {error ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="warning" size={18} color={palette.bad} />
          <T variant="small" style={{ flex: 1 }}>
            {error}
          </T>
        </Card>
      ) : null}

      <View style={{ gap: space.sm }}>
        <Button
          label={`${t('support.donateWith')} ${t('support.paystack')}`}
          size="lg"
          full
          onPress={() => donate('paystack')}
        />
        <Button
          label={`${t('support.donateWith')} ${t('support.nowpayments')}`}
          variant="secondary"
          size="lg"
          full
          onPress={() => donate('nowpayments')}
        />
        <T variant="caption" tone="faint" center>
          {t('support.oneTime')}
        </T>
      </View>

      <View style={{ gap: space.sm }}>
        <Button
          label={t('store.requestPack')}
          variant="ghost"
          onPress={requestPack}
        />
        </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatars: { flexDirection: 'row', alignItems: 'center' },
  avatarBubble: { borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', overflow: 'hidden' },
});