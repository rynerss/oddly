import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { PACKS } from '@/content';
import type { Lane } from '@/content/types';
import { useGame } from '@/state/GameProvider';
import type { TKey } from '@/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Segmented } from '@/ui/Controls';
import { Icon } from '@/ui/Icon';
import { BottomNav } from '@/ui/BottomNav';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';

type LaneFilter = 'all' | Lane;

export default function StoreScreen() {
  const { t, updateSettings, session } = useGame();
  const { palette } = useTheme();
  const [message, setMessage] = useState<string | null>(null);
  const [lane, setLane] = useState<LaneFilter>('all');
  const [theme, setTheme] = useState<string>('all');

  const inLane = useMemo(
    () => (lane === 'all' ? PACKS : PACKS.filter((pack) => pack.lanes.includes(lane))),
    [lane],
  );

  // Themes come from the packs themselves, most common first, so a new pack
  // adds its own filter chip without a code change.
  const themes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const pack of inLane) {
      for (const tag of pack.themes) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag);
  }, [inLane]);

  const visible = useMemo(() => {
    const picked = themes.includes(theme) ? theme : 'all';
    return picked === 'all' ? inLane : inLane.filter((pack) => pack.themes.includes(picked));
  }, [inLane, theme, themes]);

  const themeLabel = (tag: string) => {
    const key = `theme.${tag}` as TKey;
    const label = t(key);
    return label === key ? tag.charAt(0).toUpperCase() + tag.slice(1) : label;
  };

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

      <Button
        label={t('store.makeOwn')}
        variant="secondary"
        full
        onPress={() => router.push('/custom-pack')}
        icon={<Icon name="plus" size={16} color={palette.ink} />}
      />

      <View style={{ gap: space.md }}>
        <Segmented<LaneFilter>
          label={t('store.filterLane')}
          value={lane}
          options={[
            { value: 'all', label: t('store.allLanes') },
            { value: 'couples', label: t('lanes.couples.title') },
            { value: 'friends', label: t('lanes.friends.title') },
            { value: 'gatherings', label: t('lanes.gatherings.title') },
          ]}
          onChange={(value) => {
            setLane(value);
            setTheme('all');
          }}
        />
        <Segmented<string>
          label={t('store.filterTheme')}
          value={themes.includes(theme) ? theme : 'all'}
          options={[
            { value: 'all', label: t('store.allThemes') },
            ...themes.map((tag) => ({ value: tag, label: themeLabel(tag) })),
          ]}
          onChange={setTheme}
        />
        <T variant="caption" tone="faint">
          {t('store.filterCount', { shown: visible.length, total: PACKS.length })}
        </T>
      </View>

      {visible.length === 0 ? (
        <Card style={{ gap: space.sm }}>
          <T variant="bodyBold">{t('store.empty')}</T>
          <Button
            label={t('store.allThemes')}
            variant="secondary"
            size="sm"
            onPress={() => {
              setLane('all');
              setTheme('all');
            }}
          />
        </Card>
      ) : null}

      <View style={{ gap: space.md }}>
        {visible.map((pack) => {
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
