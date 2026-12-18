import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams, usePathname } from 'expo-router';

import { LANES } from '@/game/modes';
import { decodeChallenge } from '@/game/link';
import { dailyQuestion } from '@/game/daily';
import type { Lane } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { BottomNav } from '@/ui/BottomNav';
import { Screen } from '@/ui/Screen';
import { T } from '@/ui/Type';
import { NIGHT, PARTY, radius, space } from '@/theme/tokens';

const LANE_STYLE: Record<Lane, { bg: string; ink: string; soft: string; chip: string; chipInk: string }> = {
  couples: { bg: NIGHT.surface, ink: NIGHT.ink, soft: NIGHT.inkSoft, chip: NIGHT.primary, chipInk: NIGHT.primaryInk },
  friends: { bg: PARTY.primary, ink: '#FFF7F1', soft: '#FFE1D6', chip: '#FFF7F1', chipInk: PARTY.primary },
  gatherings: { bg: PARTY.accent, ink: '#F2FFFC', soft: '#D4F6F1', chip: '#F2FFFC', chipInk: PARTY.accent },
};

export default function LanePicker() {
  const { t, stats, setActiveLane, startChallenge, round } = useGame();
  const params = useLocalSearchParams<Record<string, string>>();
  const handledLink = useRef(false);
  // Redirect guard: navigate away once per round so a resumed round
  // cannot bounce / -> /play -> / forever.
  const redirectedKey = useRef<string | null>(null);
  const pathname = usePathname();
  const daily = useMemo(() => dailyQuestion(), []);

  useEffect(() => {
    if (handledLink.current) return;
    const payload = decodeChallenge(params);
    if (!payload) return;
    handledLink.current = true;
    if (startChallenge(payload)) router.replace('/play');
  }, [params, startChallenge]);

  useEffect(() => {
    // Never redirect away from a route this screen does not own. This
    // screen stays mounted under /play on web; redirecting from here to
    // /play and back from /play (no round) looped forever.
    if (pathname !== '/') return;
    const target = round && !round.finished ? '/play' : null;
    if (!target) return;
    // Redirect once per round id; a repeated effect call must not loop.
    const key = `round:${round?.id}`;
    if (redirectedKey.current === key) return;
    redirectedKey.current = key;
    router.replace(target);
  }, [pathname, round]);

  const openLane = (lane: Lane) => {
    setActiveLane(lane);
    router.push({ pathname: '/modes/[lane]', params: { lane } });
  };

  const statsLine =
    stats.gameNights > 0
      ? t('lanes.stats', { nights: stats.gameNights, streak: Math.max(1, stats.streak) })
      : t('lanes.statsNew');

  return (
    <Screen scroll footer={<BottomNav />}>
      <View style={styles.header}>
        <View style={styles.wordmark}>
          <View style={styles.logoDot}>
            <T variant="title" tone="primaryInk" style={{ fontSize: 20 }}>
              O
            </T>
          </View>
          <T variant="display" style={{ fontSize: 30 }}>
            Oddly
          </T>
        </View>
        <Button label={t('quick.cta')} variant="secondary" size="sm" onPress={() => router.push('/how-to-play')} />
      </View>

      <View style={{ gap: space.sm }}>
        <T variant="label" tone="primary">
          {t('lanes.kicker')}
        </T>
        <T variant="hero">{t('lanes.title')}</T>
        <T variant="body" tone="soft">
          {t('brand.tagline')}
        </T>
      </View>

      <View style={{ gap: space.md }}>
        {LANES.map((lane) => {
          const style = LANE_STYLE[lane.id];
          return (
            <Card
              key={lane.id}
              onPress={() => openLane(lane.id)}
              accessibilityLabel={`${t(`lanes.${lane.id}.title` as never)}. ${t(`lanes.${lane.id}.sub` as never)}`}
              accessibilityHint={`Opens ${t(`lanes.${lane.id}.title` as never)} modes`}
              padded={false}
              style={{ backgroundColor: style.bg, borderColor: style.bg, overflow: 'hidden' }}
            >
              <View style={styles.laneInner}>
                <View style={{ flex: 1, gap: 6 }}>
                  <T variant="title" style={{ color: style.ink }}>
                    {t(`lanes.${lane.id}.title` as never)}
                  </T>
                  <T variant="small" style={{ color: style.soft }}>
                    {t(`lanes.${lane.id}.sub` as never)}
                  </T>
                  <View style={[styles.metaPill, { backgroundColor: style.chip }]}>
                    <T variant="label" style={{ color: style.chipInk }}>
                      {t(`lanes.${lane.id}.meta` as never)}
                    </T>
                  </View>
                </View>
                <View style={styles.avatarStack}>
                  {[lane.id === 'couples' ? 2 : 0, lane.id === 'couples' ? 6 : 3, 9].map((avatar, index) => (
                    <View key={`${lane.id}-${index}`} style={[styles.avatarBubble, index > 0 ? styles.avatarOverlap : null]}>
                      <Avatar index={avatar} size={44} />
                    </View>
                  ))}
                </View>
                <View style={[styles.chev, { backgroundColor: style.chip }]}>
                  <Icon name="chevron" size={18} color={style.chipInk} />
                </View>
              </View>
            </Card>
          );
        })}
      </View>

      {daily ? (
        <Card style={{ gap: space.sm }}>
          <T variant="label" tone="primary">
            {t('daily.kicker')}
          </T>
          <T variant="headline">{daily.text}</T>
          <T variant="caption" tone="faint">
            {t('daily.sub')}
          </T>
          <Button
            label={t('daily.cta')}
            variant="secondary"
            size="sm"
            onPress={() =>
              router.push({
                pathname: '/setup',
                params: { lane: 'couples', mode: 'who-said-sorry-first', pack: daily.packId },
              })
            }
          />
        </Card>
      ) : null}

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={styles.flame}>
          <Icon name="flame" size={22} color={PARTY.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T variant="bodyBold">{statsLine}</T>
          <T variant="caption" tone="faint">
            {t('lanes.howBody')}
          </T>
        </View>
      </Card>

      <View style={styles.footerRow}>
        <Chip label={t('store.packCount')} tone="locked" />
        <Chip label={t('modes.plusTag')} tone="sun" icon="sparkle" />
        <T variant="caption" tone="faint" style={{ flex: 1, textAlign: 'right' }}>
          {t('brand.legal')}
        </T>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  logoDot: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: PARTY.primary,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-6deg' }],
  },
  laneInner: { flexDirection: 'row', alignItems: 'center', padding: space.lg, gap: space.md },
  metaPill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, marginTop: 2 },
  avatarStack: { flexDirection: 'row', alignItems: 'center' },
  avatarBubble: { borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', overflow: 'hidden' },
  avatarOverlap: { marginLeft: -14 },
  chev: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  flame: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: PARTY.bgAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingTop: space.sm, paddingBottom: space.lg },
});
