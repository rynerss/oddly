import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { reveal as revealHaptic, tap } from '@/platform/haptics';

import { Button } from './Button';
import { Icon } from './Icon';
import { T } from './Type';

/**
 * Pass-the-phone privacy control: the secret is only on screen while a thumb
 * is down, then it auto-hides and advances so the next person never sees it.
 */
export function HoldToReveal(props: {
  children: React.ReactNode;
  hint: string;
  holdLabel: string;
  autoHideSeconds?: number;
  continueLabel: string;
  onContinue: () => void;
  onReveal?: () => void;
}) {
  const { palette } = useTheme();
  const [revealed, setRevealed] = useState(false);
  const [hidingIn, setHidingIn] = useState<number | null>(null);
  const revealedRef = useRef(false);
  const [fade] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdown = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimers = () => {
    if (timer.current) clearTimeout(timer.current);
    if (countdown.current) clearInterval(countdown.current);
    timer.current = null;
    countdown.current = null;
  };

  useEffect(() => clearTimers, []);

  const show = () => {
    if (revealedRef.current) return;
    clearTimers();
    revealedRef.current = true;
    setRevealed(true);
    revealHaptic();
    props.onReveal?.();
    Animated.timing(fade, { toValue: 1, duration: 120, useNativeDriver: true }).start();
  };

  const beginAutoHide = () => {
    if (!revealedRef.current) return;
    const seconds = props.autoHideSeconds ?? 2;
    setHidingIn(seconds);
    countdown.current = setInterval(() => {
      setHidingIn((current) => {
        if (current === null) return null;
        return current > 1 ? current - 1 : 1;
      });
    }, 1000);
    timer.current = setTimeout(() => {
      clearTimers();
      setHidingIn(null);
      revealedRef.current = false;
      setRevealed(false);
      Animated.timing(fade, { toValue: 0, duration: 120, useNativeDriver: true }).start();
      props.onContinue();
    }, seconds * 1000);
  };

  const continueNow = () => {
    clearTimers();
    setHidingIn(null);
    revealedRef.current = false;
    setRevealed(false);
    fade.setValue(0);
    tap();
    props.onContinue();
  };

  if (revealed) {
    return (
      <Animated.View style={{ opacity: fade, flex: 1, gap: space.lg }}>
        <View style={styles.revealedWrap}>{props.children}</View>
        <View style={{ gap: space.sm }}>
          <Button
            label={hidingIn ? `${props.continueLabel} · ${hidingIn}` : props.continueLabel}
            onPress={continueNow}
            variant="secondary"
            full
          />
          <T variant="caption" tone="faint" center>
            {props.hint}
          </T>
        </View>
      </Animated.View>
    );
  }

  return (
    <View style={styles.holdWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={props.holdLabel}
        accessibilityHint={props.hint}
        accessibilityActions={[{ name: 'activate', label: props.holdLabel }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'activate') {
            show();
            beginAutoHide();
          }
        }}
        onPressIn={show}
        onPress={() => {
          show();
          beginAutoHide();
        }}
        onPressOut={beginAutoHide}
        style={({ pressed }) => [
          styles.holdButton,
          {
            borderColor: palette.primary,
            backgroundColor: pressed ? palette.surfaceAlt : palette.surface,
          },
        ]}
      >
        <View style={[styles.holdInner, { backgroundColor: palette.primary + '22' }]}>
          <Icon name="eye" size={34} color={palette.primary} />
          <T variant="bodyBold" tone="primary" center>
            {props.holdLabel}
          </T>
        </View>
      </Pressable>
      <T variant="caption" tone="faint" center>
        {props.hint}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  holdWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg },
  holdButton: {
    width: 224,
    height: 224,
    maxWidth: '80%',
    borderRadius: 999,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.md,
  },
  holdInner: { alignItems: 'center', justifyContent: 'center', gap: space.sm, width: '100%', height: '100%', borderRadius: 999 },
  revealedWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
