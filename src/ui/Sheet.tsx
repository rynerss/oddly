import React from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Bottom sheet that lives inside the screen instead of a native Modal.
 * Keeping it in-tree guarantees the height is bounded on web and on device,
 * so the actions at the bottom can always be reached.
 */
export function Sheet(props: {
  visible: boolean;
  onClose: () => void;
  closeLabel: string;
  children: React.ReactNode;
  maxHeightRatio?: number;
}) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  if (!props.visible) return null;

  return (
    <View style={styles.root} accessibilityViewIsModal>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={props.closeLabel}
        onPress={props.onClose}
        style={[StyleSheet.absoluteFill, styles.backdrop]}
      />
      <View
        style={[
          styles.sheet,
          {
            backgroundColor: palette.surface,
            borderColor: palette.line,
            maxHeight: height * (props.maxHeightRatio ?? 0.86),
            paddingBottom: Math.max(insets.bottom, space.lg),
          },
        ]}
      >
        <View style={[styles.handle, { backgroundColor: palette.line }]} />
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {props.children}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', zIndex: 100 },
  backdrop: { backgroundColor: 'rgba(10,5,16,0.6)' },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    paddingTop: space.md,
  },
  handle: { width: 44, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: space.sm },
  scroll: { flexShrink: 1 },
  content: { paddingHorizontal: space.xl, paddingBottom: space.md, gap: space.lg },
});
