import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import type { ModeId } from '@/content/types';
import { MODE_MAP } from '@/game/modes';
import { useGame } from '@/state/GameProvider';
import type { TKey } from '@/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';

const STEPS: Partial<Record<ModeId, number>> = {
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

export default function HowToScreen() {
  const params = useLocalSearchParams<{ mode?: string; lane?: string }>();
  const mode = (params.mode && MODE_MAP[params.mode as ModeId] ? params.mode : 'odd-one-out') as ModeId;
  const lane = params.lane === 'couples' || params.lane === 'gatherings' ? params.lane : 'friends';
  const { t } = useGame();
  const { palette } = useTheme();
  const stepCount = STEPS[mode] ?? 3;
  const [scene, setScene] = useState(0);
  const [paused, setPaused] = useState(false);
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (paused) return;
    const interval = setInterval(() => setScene((current) => (current + 1) % stepCount), 2600);
    return () => clearInterval(interval);
  }, [paused, stepCount]);

  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: true }).start();
  }, [scene, fade]);

  return (
    <Screen
      footer={
        <View style={{ gap: space.sm }}>
          <Button
            label={t('how.gotIt')}
            size="lg"
            full
            onPress={() =>
              router.replace({ pathname: '/setup', params: { lane, mode } })
            }
          />
          <Button label={t('common.back')} variant="ghost" full onPress={() => router.back()} />
        </View>
      }
    >
      <TopBar title={t('modes.look')} onBack={() => router.back()} backLabel={t('common.a11yBack')} />

      <View style={{ gap: space.xs }}>
        <T variant="display">{t('how.title', { mode: t(`mode.${mode}.title` as TKey) })}</T>
        <T variant="small" tone="soft">
          {t(`mode.${mode}.tagline` as TKey)}
        </T>
      </View>

      <View style={[styles.stage, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        <Animated.View
          style={{
            opacity: fade,
            transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: space.md,
          }}
        >
          <SceneIllustration mode={mode} index={scene} />
        </Animated.View>
        <View style={styles.dots}>
          {Array.from({ length: stepCount }, (_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                { backgroundColor: index === scene ? palette.primary : palette.line, width: index === scene ? 22 : 8 },
              ]}
            />
          ))}
        </View>
      </View>

      <Card style={{ gap: space.sm }}>
        <T variant="label" tone="primary">
          {`${scene + 1} ${t('common.of')} ${stepCount}`}
        </T>
        <T variant="headline">{t(`mode.${mode}.step${scene + 1}` as TKey)}</T>
        <T variant="caption" tone="faint">
          {t('how.tip')}
        </T>
      </Card>

      <View style={styles.controls}>
        <Button
          label={t('common.back')}
          variant="secondary"
          onPress={() => {
            setPaused(true);
            setScene((current) => (current - 1 + stepCount) % stepCount);
          }}
          style={{ flex: 1 }}
        />
        <Button
          label={t('how.next')}
          onPress={() => {
            setPaused(true);
            setScene((current) => (current + 1) % stepCount);
          }}
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  );
}

function SceneIllustration({ mode, index }: { mode: ModeId; index: number }) {
  const { palette } = useTheme();
  const { t } = useGame();

  if (index === 0) {
    return (
      <>
        <View style={[styles.secretCard, { backgroundColor: palette.surfaceAlt, borderColor: palette.line }]}>
          <Chip label={t('secret.oddWord')} tone="locked" />
          <T variant="display" center>
            SOURDOUGH
          </T>
        </View>
        <T variant="caption" tone="faint" center>
          {t('secret.holdHint')}
        </T>
      </>
    );
  }

  if (index === 1) {
    return (
      <>
        <View style={styles.passRow}>
          <Avatar index={2} size={64} />
          <View style={styles.arrow}>
            <Icon name="chevron" size={26} color={palette.primary} />
          </View>
          <View style={[styles.phone, { backgroundColor: palette.surfaceAlt, borderColor: palette.line }]}>
            <View style={[styles.phoneCard, { backgroundColor: palette.primary + '22' }]}>
              <T variant="caption" center tone="primary">
                {t('secret.oddWord')}
              </T>
            </View>
          </View>
        </View>
        <T variant="caption" tone="faint" center>
          {t('handoff.body')}
        </T>
      </>
    );
  }

  if (index === 2) {
    return (
      <>
        <View style={styles.voteRow}>
          {[1, 5, 8].map((avatar, position) => (
            <View
              key={avatar}
              style={[
                styles.voteTile,
                {
                  borderColor: position === 1 ? palette.primary : palette.line,
                  backgroundColor: position === 1 ? palette.primary + '16' : palette.surfaceAlt,
                },
              ]}
            >
              <Avatar index={avatar} size={44} />
              {position === 1 ? <Icon name="check" size={16} color={palette.primary} /> : null}
            </View>
          ))}
        </View>
        <T variant="caption" tone="faint" center>
          {t(`mode.${mode}.step3` as TKey)}
        </T>
      </>
    );
  }

  return (
    <>
      <View style={[styles.secretCard, { backgroundColor: palette.surfaceAlt, borderColor: palette.line }]}>
        <Chip label={t('guess.chip')} tone="locked" />
        <T variant="title" center>
          {t('guess.body')}
        </T>
      </View>
      <T variant="caption" tone="faint" center>
        {t(`mode.${mode}.step4` as TKey)}
      </T>
    </>
  );
}

const styles = StyleSheet.create({
  stage: { borderWidth: 1, borderRadius: radius.xl, padding: space.lg, gap: space.lg, minHeight: 280 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { height: 8, borderRadius: 4 },
  secretCard: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.sm, minWidth: 220, alignItems: 'center' },
  passRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  arrow: { transform: [{ rotate: '180deg' }] },
  phone: { width: 72, height: 116, borderRadius: 16, borderWidth: 2, padding: 6, justifyContent: 'center' },
  phoneCard: { borderRadius: 10, padding: 8, minHeight: 54, justifyContent: 'center' },
  voteRow: { flexDirection: 'row', gap: space.sm },
  voteTile: { borderWidth: 1, borderRadius: radius.md, padding: space.sm, alignItems: 'center', gap: 4, width: 78 },
  controls: { flexDirection: 'row', gap: space.sm },
});
