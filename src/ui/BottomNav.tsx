import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, usePathname } from 'expo-router';

import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { T } from './Type';

type NavId = 'play' | 'store' | 'support' | 'settings';

const ITEMS: { id: NavId; href: '/' | '/store' | '/support' | '/settings'; icon: IconName; labelKey: string }[] = [
  { id: 'play', href: '/', icon: 'flame', labelKey: 'nav.play' },
  { id: 'store', href: '/store', icon: 'bag', labelKey: 'nav.packs' },
  { id: 'support', href: '/support', icon: 'sparkle', labelKey: 'nav.support' },
  { id: 'settings', href: '/settings', icon: 'sliders', labelKey: 'nav.settings' },
];

/** Persistent bottom tab bar for the top-level screens. */
export function BottomNav() {
  const { t } = useGame();
  const { palette } = useTheme();
  const pathname = usePathname();

  return (
    <View style={[styles.bar, { backgroundColor: palette.surface, borderColor: palette.line }]}>
      {ITEMS.map((item) => {
        const active = pathname === item.href;
        const color = active ? palette.primary : palette.inkFaint;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t(item.labelKey as never)}
            onPress={() => {
              if (!active) router.replace(item.href);
            }}
            style={({ pressed }) => [
              styles.item,
              active ? { backgroundColor: palette.primary + '14' } : null,
              pressed ? styles.pressed : null,
            ]}
          >
            <Icon name={item.icon} size={22} color={color} />
            <T variant="caption" style={{ color }} numberOfLines={1}>
              {t(item.labelKey as never)}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: space.sm, borderRadius: radius.md },
  pressed: { opacity: 0.7 },
});
