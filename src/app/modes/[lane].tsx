import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { defaultPackFor, packsForMode } from '@/content';
import type { ModeId } from '@/content/types';
import { MODE_MAP, laneMeta, modesForLane } from '@/game/modes';
import type { Lane } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import type { TKey } from '@/i18n';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { Screen, TopBar } from '@/ui/Screen';
import { Sheet } from '@/ui/Sheet';
import { T } from '@/ui/Type';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const STEP_COUNT: Partial<Record<ModeId, number>> = {
  'odd-one-out': 4,
  'same-question': 3,
  'hot-seat': 3,
  'team-clash': 3,
  'who-said-sorry-first': 3,
  'know-me': 3,
  'odd-one-out-two': 3,
  deeper: 3,
  'dare-dice': 3,
};

export default function ModePicker() {
  const params = useLocalSearchParams<{ lane?: string }>();
  const lane: Lane = params.lane === 'couples' || params.lane === 'gatherings' ? params.lane : 'friends';
  const { t, canPlayMode, seatLimit, setActiveLane } = useGame();
  const { palette } = useTheme();
  const [openMode, setOpenMode] = useState<ModeId | null>(null);

  const meta = laneMeta(lane);
  const seatMin = Math.min(meta.minPlayers, seatLimit(lane));
  const seatMax = Math.min(meta.maxPlayers, seatLimit(lane));
  const modes = useMemo(() => modesForLane(lane), [lane]);

  React.useEffect(() => {
    setActiveLane(lane);
  }, [lane, setActiveLane]);

  const open = (mode: ModeId) => {
    const modeMeta = MODE_MAP[mode];
    if (!modeMeta.available) return;
    setOpenMode(mode);
  };

  const selected = openMode ? MODE_MAP[openMode] : null;
  const pack = selected
    ? defaultPackFor(selected.id, { familyFriendly: lane === 'gatherings' }, lane)
    : undefined;

  return (
    <View style={{ flex: 1 }}>
    <Screen>
      <TopBar
        title={t(`lanes.${lane}.title` as TKey)}
        onBack={() => router.back()}
        backLabel={t('common.a11yBack')}
        right={<IconButton name="bag" accessibilityLabel={t('common.store')} onPress={() => router.push('/store')} />}
      />

      <View style={{ gap: space.xs }}>
        <T variant="hero">{t('modes.title')}</T>
        <T variant="body" tone="soft">
          {t('modes.subtitle', {
            lane: t(`lanes.${lane}.title` as TKey),
            players:
              seatMin === seatMax
                ? t('common.playersOther', { count: seatMax })
                : t('modes.players', { min: seatMin, max: seatMax }),
          })}
        </T>
      </View>

      <View style={{ gap: space.md, flex: 1 }}>
        {modes.map((mode) => {
          const coming = !mode.available;
          return (
            <Card
              key={mode.id}
              onPress={() => open(mode.id)}
              accessibilityLabel={`${t(`mode.${mode.id}.title` as TKey)}. ${t(`mode.${mode.id}.tagline` as TKey)}`}
              accessibilityHint={
                coming ? t('modes.comingBody') : t('modes.rules')
              }
              style={{ opacity: coming ? 0.62 : 1 }}
            >
              <View style={styles.modeHead}>
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={styles.chipRow}>
                    <Chip label={t('modes.freeTag')} tone="good" />
                    {coming ? <Chip label={t('common.comingSoon')} tone="locked" /> : null}
                  </View>
                  <T variant="title">{t(`mode.${mode.id}.title` as TKey)}</T>
                  <T variant="small" tone="soft">
                    {t(`mode.${mode.id}.tagline` as TKey)}
                  </T>
                </View>
                <View
                  style={[
                    styles.modeIcon,
                    { backgroundColor: palette.primary + '18' },
                  ]}
                >
                  <Icon
                    name="chevron"
                    size={20}
                    color={palette.primary}
                  />
                </View>
              </View>
              <View style={styles.modeFoot}>
                <T variant="caption" tone="faint">
                  {mode.minPlayers === Math.min(mode.maxPlayers, seatLimit(lane))
                    ? t('common.playersOther', { count: mode.minPlayers })
                    : t('modes.players', {
                        min: mode.minPlayers,
                        max: Math.min(mode.maxPlayers, seatLimit(lane)),
                      })}
                </T>
                <T variant="caption" tone="faint">
                  {t('modes.minutes', { count: 2 })}
                </T>
              </View>
            </Card>
          );
        })}
      </View>

      <View style={styles.plusNote}>
        <Icon name="sparkle" size={16} color={palette.inkFaint} />
        <T variant="caption" tone="faint" style={{ flex: 1 }}>
          {t('modes.plusNote')}
        </T>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('support.title')}
          onPress={() => router.push('/support')}
        >
          <T variant="caption" tone="primary">
            {t('support.title')}
          </T>
        </Pressable>
      </View>

    </Screen>
    <Sheet visible={Boolean(selected)} onClose={() => setOpenMode(null)} closeLabel={t('common.close')}>
      {selected ? (
        <View style={{ gap: space.lg }}>
              <View style={{ gap: space.xs }}>
                <View style={styles.chipRow}>
                  <Chip label={t('modes.freeTag')} tone="good" />
                  {pack ? <Chip label={pack.title} tone="locked" /> : null}
                </View>
                <T variant="display">{t(`mode.${selected.id}.title` as TKey)}</T>
                <T variant="body" tone="soft">
                  {t(`mode.${selected.id}.tagline` as TKey)}
                </T>
              </View>

              <View style={{ gap: space.sm }}>
                <T variant="label" tone="soft">
                  {t('modes.rules')}
                </T>
                {Array.from({ length: STEP_COUNT[selected.id] ?? 3 }, (_, index) => (
                  <View key={index} style={styles.ruleRow}>
                    <View style={[styles.ruleNum, { backgroundColor: palette.primary }]}>
                      <T variant="caption" tone="primaryInk">
                        {index + 1}
                      </T>
                    </View>
                    <T variant="small" style={{ flex: 1 }}>
                      {t(`mode.${selected.id}.step${index + 1}` as TKey)}
                    </T>
                  </View>
                ))}
              </View>

              <View style={styles.sheetPlayers}>
                {Array.from({ length: Math.min(4, seatMax) }, (_, index) => (
                  <View key={index} style={[styles.sheetAvatar, index > 0 ? { marginLeft: -10 } : null]}>
                    <Avatar index={index + lane.length} size={30} />
                  </View>
                ))}
                <T variant="caption" tone="faint" style={{ marginLeft: space.sm }}>
                  {selected.minPlayers === Math.min(selected.maxPlayers, seatMax)
                    ? t('common.playersOther', { count: selected.minPlayers })
                    : t('modes.players', {
                        min: selected.minPlayers,
                        max: Math.min(selected.maxPlayers, seatMax),
                      })}
                </T>
              </View>

              <View style={{ gap: space.sm }}>
                <Button
                  label={t('modes.start')}
                  full
                  size="lg"
                  onPress={() => {
                    setOpenMode(null);
                    router.push({ pathname: '/setup', params: { lane, mode: selected.id } });
                  }}
                />
                <Button
                  label={t('modes.look')}
                  variant="secondary"
                  full
                  onPress={() => {
                    const mode = selected.id;
                    setOpenMode(null);
                    router.push({ pathname: '/how/[mode]', params: { mode, lane } });
                  }}
                />
              </View>
        </View>
      ) : null}
    </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  modeHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  chipRow: { flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' },
  modeIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  modeFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.md, paddingTop: space.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#00000010' },
  plusNote: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: space.md },
  ruleRow: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  ruleNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FF5A3C',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  sheetPlayers: { flexDirection: 'row', alignItems: 'center' },
  sheetAvatar: { borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)', overflow: 'hidden' },
});
