import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { LOCALES, type Locale, type TKey } from '@/i18n';
import { MODES } from '@/game/modes';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Segmented, SwitchRow } from '@/ui/Controls';
import { Icon } from '@/ui/Icon';
import { BottomNav } from '@/ui/BottomNav';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';

export default function SettingsScreen() {
  const { t, prefs, setPref, clearData, stats } = useGame();
  const { palette } = useTheme();
  const [note, setNote] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const modeRows = MODES.map((mode) => ({ id: mode.id, count: stats.modeRounds?.[mode.id] ?? 0 }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <Screen footer={<BottomNav />}>
      <TopBar title={t('common.settings')} />

      <T variant="hero">{t('settings.title')}</T>

      {note ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="check" size={18} color={palette.good} />
          <T variant="small" style={{ flex: 1 }}>
            {note}
          </T>
        </Card>
      ) : null}

      <View style={{ gap: space.sm }}>
        <T variant="label" tone="soft">
          {t('settings.playTitle')}
        </T>
        <Card style={{ gap: space.md }}>
          <SwitchRow
            label={t('settings.sound')}
            value={prefs.sound}
            onValueChange={(value) => setPref({ sound: value })}
          />
          <SwitchRow
            label={t('settings.haptics')}
            value={prefs.haptics}
            onValueChange={(value) => setPref({ haptics: value })}
          />
          <SwitchRow
            label={t('settings.bigType')}
            body={t('settings.bigTypeBody')}
            value={prefs.bigType}
            onValueChange={(value) => setPref({ bigType: value })}
          />
          <Segmented<Locale>
            label={t('settings.language')}
            value={prefs.locale}
            options={LOCALES.map((locale) => ({ value: locale.id, label: t(locale.labelKey) }))}
            onChange={(value) => setPref({ locale: value })}
          />
        </Card>
      </View>

      <View style={{ gap: space.sm }}>
        <T variant="label" tone="soft">
          {t('settings.statsTitle')}
        </T>
        <Card style={{ gap: space.sm }}>
          <View style={styles.row}>
            <T variant="bodyBold" style={{ flex: 1 }}>
              {t('settings.statsBody')}
            </T>
            <Chip label={t('common.round', { count: stats.roundsPlayed })} tone="locked" />
          </View>
          <View style={styles.row}>
            <T variant="small" style={{ flex: 1 }}>
              {t('settings.totalPoints')}
            </T>
            <Chip label={`${stats.totalPoints ?? 0}`} tone="locked" />
          </View>
          <View style={styles.row}>
            <T variant="small" style={{ flex: 1 }}>
              {t('settings.bestStreak')}
            </T>
            <Chip label={`${stats.bestStreak ?? 0}`} tone="locked" />
          </View>
          {modeRows.length ? (
            modeRows.map((row) => (
              <View key={row.id} style={styles.row}>
                <T variant="small" style={{ flex: 1 }}>
                  {t(`mode.${row.id}.title` as TKey)}
                </T>
                <Chip label={`${row.count}`} tone="locked" />
              </View>
            ))
          ) : (
            <T variant="caption" tone="faint">
              {t('settings.statsEmpty')}
            </T>
          )}
          <T variant="caption" tone="faint">
            {t('settings.statsNote')}
          </T>
        </Card>
      </View>

      <View style={{ gap: space.sm }}>
        <T variant="label" tone="soft">
          {t('settings.membership')}
        </T>
        <Card style={{ gap: space.md }}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <T variant="headline">
                {t('support.everythingFree')}
              </T>
              <T variant="caption" tone="faint">
                {t('lanes.stats', { nights: stats.gameNights, streak: Math.max(1, stats.streak) })}
              </T>
            </View>
            <Chip label={t('common.free')} tone="good" icon="sparkle" />
          </View>
          <T variant="small" tone="soft">
            {t('support.body')}
          </T>
          <Button label={t('support.cta')} onPress={() => router.push('/support')} full />
        </Card>
      </View>

      <View style={{ gap: space.sm }}>
        <T variant="label" tone="soft">
          {t('settings.contentTitle')}
        </T>
        <Card style={{ gap: space.sm }}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <T variant="bodyBold">{t('settings.family')}</T>
              <T variant="caption" tone="faint">
                {t('settings.familyLocked')}
              </T>
            </View>
            <Icon name="lock" size={18} color={palette.inkFaint} />
          </View>
          <T variant="caption" tone="faint">
            {t('store.subtitle')}
          </T>
        </Card>
      </View>

      <View style={{ gap: space.sm }}>
        <T variant="label" tone="soft">
          {t('settings.aboutTitle')}
        </T>
        <Card style={{ gap: space.sm }}>
          <T variant="bodyBold">{t('settings.about')}</T>
          <T variant="caption" tone="soft">
            {t('settings.aboutBody')}
          </T>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            <Chip label="v0.1.0" tone="locked" />
            <Chip label={t('store.packCount')} tone="locked" />
            <Chip label="EN · ES" tone="locked" />
          </View>
          <Button
            label={t('settings.privacy')}
            variant="secondary"
            size="sm"
            full
            onPress={() => router.push('/privacy')}
          />
        </Card>
      </View>

      <Button
        label={confirmClear ? `${t('settings.clearData')} · ${t('common.done')}` : t('settings.clearData')}
        variant="ghost"
        onPress={async () => {
          if (!confirmClear) {
            setConfirmClear(true);
            return;
          }
          await clearData();
          setConfirmClear(false);
          setNote(t('settings.clearDone'));
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
