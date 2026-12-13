import React from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { IconButton } from './IconButton';
import { T } from './Type';

export function Screen(props: {
  children: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  contentStyle?: ViewStyle;
  testID?: string;
}) {
  const { palette, gradient, dark } = useTheme();
  const padded = props.padded ?? true;

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]} testID={props.testID}>
      <LinearGradient colors={gradient} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={[styles.blob, styles.blobTop, { backgroundColor: dark ? palette.accent : palette.sun }]} />
        <View style={[styles.blob, styles.blobBottom, { backgroundColor: dark ? palette.primary : palette.rose }]} />
      </View>
      <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
        <View style={styles.column}>
          {props.scroll === false ? (
            <View style={[styles.content, padded ? styles.padded : null, props.contentStyle]}>{props.children}</View>
          ) : (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[styles.scrollContent, padded ? styles.padded : null, props.contentStyle]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {props.children}
            </ScrollView>
          )}
          {props.footer ? <View style={[styles.footer, padded ? styles.footerPad : null]}>{props.footer}</View> : null}
        </View>
      </SafeAreaView>
    </View>
  );
}

export function TopBar(props: {
  title?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  backLabel?: string;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.topBar}>
      <View style={styles.topSide}>
        {props.onBack ? (
          <IconButton name="back" onPress={props.onBack} accessibilityLabel={props.backLabel ?? 'Go back'} />
        ) : null}
      </View>
      {props.title ? (
        <T variant="label" tone="soft" style={{ flex: 1 }} center numberOfLines={1}>
          {props.title}
        </T>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      <View style={[styles.topSide, { justifyContent: 'flex-end', flexDirection: 'row', gap: space.sm }]}>
        {props.right ?? null}
      </View>
      <View pointerEvents="none" style={[styles.topRule, { backgroundColor: palette.line }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  safe: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, gap: space.lg, paddingTop: space.sm },
  content: { flex: 1, gap: space.lg, paddingTop: space.sm },
  padded: { paddingHorizontal: space.xl, paddingBottom: space.lg },
  footer: { paddingTop: space.md, paddingBottom: space.sm },
  footerPad: { paddingHorizontal: space.xl },
  blob: { position: 'absolute', borderRadius: 999, opacity: 0.16 },
  blobTop: { width: 260, height: 260, top: -110, right: -90 },
  blobBottom: { width: 220, height: 220, bottom: -80, left: -90 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    gap: space.sm,
  },
  topSide: { minWidth: 44, justifyContent: 'center' },
  topRule: { position: 'absolute', left: space.xl, right: space.xl, bottom: 0, height: StyleSheet.hairlineWidth, opacity: 0.6 },
});
