import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { getPack } from '@/content';
import { decodeChallenge, displayCode } from '@/game/link';
import type { TKey } from '@/i18n';
import { MODE_MAP } from '@/game/modes';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';
import { makePlayers } from '@/game/session';

export default function ChallengeScreen() {
  const params = useLocalSearchParams<Record<string, string>>();
  const payload = useMemo(() => decodeChallenge(params), [params]);
  const { t, startChallenge } = useGame();
  const { palette } = useTheme();
  const [failed, setFailed] = useState(false);
  const pack = payload ? getPack(payload.packId) : undefined;

  return (
    <Screen>
      <TopBar
        title={t('challenge.chip')}
        onBack={() => router.replace('/')}
        backLabel={t('common.a11yBack')}
        right={<IconButton name="close" accessibilityLabel={t('common.a11yClose')} onPress={() => router.replace('/')} />}
      />

      {payload && pack ? (
        <View style={{ flex: 1, gap: space.lg, justifyContent: 'center' }}>
          <View style={{ gap: space.xs }}>
            <Chip label={t('challenge.chip')} tone="sun" icon="sparkle" />
            <T variant="hero">{t('challenge.title')}</T>
            <T variant="body" tone="soft">
              {t('challenge.body')}
            </T>
          </View>

          <Card style={{ gap: space.md }}>
            <View style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <T variant="label" tone="faint">
                  {t('modes.title')}
                </T>
                <T variant="headline">{t(`mode.${payload.mode}.title` as TKey)}</T>
              </View>
              <Chip label={displayCode(payload.seed)} tone="primary" />
            </View>
            <View style={styles.row}>
              <Icon name="bag" size={18} color={palette.inkSoft} />
              <T variant="small" style={{ flex: 1 }}>
                {pack.title}
              </T>
              <T variant="caption" tone="faint">
                {t('store.items', { count: pack.items.length })}
              </T>
            </View>
            <View style={styles.row}>
              {makePlayers(payload.players).slice(0, 6).map((player, index) => (
                <View key={player.id} style={[styles.avatar, index > 0 ? { marginLeft: -8 } : null]}>
                  <Avatar index={player.avatar} size={28} />
                </View>
              ))}
              <T variant="caption" tone="faint" style={{ marginLeft: space.sm }}>
                {t('common.playersOther', { count: payload.players })}
              </T>
            </View>
            <T variant="caption" tone="faint">
              {MODE_MAP[payload.mode].lanes.includes('couples')
                ? t('mode.know-me.tagline')
                : t('handoff.privacy')}
            </T>
          </Card>

          <Button
            label={t('challenge.cta')}
            size="lg"
            full
            onPress={() => {
              if (!startChallenge(payload)) {
                setFailed(true);
                return;
              }
              router.replace('/play');
            }}
          />
          {failed ? (
            <T variant="caption" tone="bad" center>
              {t('challenge.bad')}
            </T>
          ) : null}
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', gap: space.lg }}>
          <T variant="display" center>
            {t('challenge.bad')}
          </T>
          <Button label={t('challenge.badCta')} full onPress={() => router.replace('/')} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  avatar: { borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)', overflow: 'hidden' },
});
