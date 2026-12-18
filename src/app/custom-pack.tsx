import React, { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';

import { MIN_CUSTOM_WORDS, parseCustomWords } from '@/content/custom';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';

export default function CustomPackScreen() {
  const { t, customPacks, saveCustomPack, deleteCustomPack } = useGame();
  const { palette } = useTheme();
  const [title, setTitle] = useState('');
  const [raw, setRaw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const words = useMemo(() => parseCustomWords(raw), [raw]);

  const save = () => {
    if (words.length < MIN_CUSTOM_WORDS) {
      setError(t('custom.tooFew', { count: MIN_CUSTOM_WORDS }));
      return;
    }
    const id = saveCustomPack({ title, words });
    if (!id) {
      setError(t('custom.tooFew', { count: MIN_CUSTOM_WORDS }));
      return;
    }
    setError(null);
    router.push({ pathname: '/setup', params: { lane: 'friends', mode: 'odd-one-out', pack: id } });
  };

  return (
    <Screen
      footer={
        <View style={{ gap: space.sm }}>
          {error ? (
            <T variant="caption" tone="bad" center>
              {error}
            </T>
          ) : null}
          <Button label={t('custom.save')} size="lg" full onPress={save} />
        </View>
      }
    >
      <TopBar title={t('custom.title')} onBack={() => router.back()} backLabel={t('common.a11yBack')} />

      <View style={{ gap: space.xs }}>
        <Chip label={t('custom.kicker')} tone="sun" icon="sparkle" />
        <T variant="display">{t('custom.title')}</T>
        <T variant="small" tone="soft">
          {t('custom.body')}
        </T>
      </View>

      <Card style={{ gap: space.md }}>
        <View style={{ gap: space.xs }}>
          <T variant="label" tone="soft">
            {t('custom.name')}
          </T>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={t('custom.namePlaceholder')}
            placeholderTextColor={palette.inkFaint}
            accessibilityLabel={t('custom.name')}
            maxLength={32}
            style={[styles.input, { color: palette.ink, borderColor: palette.line, backgroundColor: palette.surfaceAlt }]}
          />
        </View>
        <View style={{ gap: space.xs }}>
          <T variant="label" tone="soft">
            {t('custom.words')}
          </T>
          <TextInput
            value={raw}
            onChangeText={(value) => {
              setRaw(value);
              setError(null);
            }}
            placeholder={t('custom.wordsPlaceholder')}
            placeholderTextColor={palette.inkFaint}
            accessibilityLabel={t('custom.words')}
            multiline
            textAlignVertical="top"
            style={[styles.area, { color: palette.ink, borderColor: palette.line, backgroundColor: palette.surfaceAlt }]}
          />
          <T variant="caption" tone="faint">
            {t('custom.wordsCount', { count: words.length })}
          </T>
        </View>
      </Card>

      <View style={{ gap: space.sm }}>
        <T variant="label" tone="soft">
          {t('custom.mine')}
        </T>
        {customPacks.length === 0 ? (
          <T variant="caption" tone="faint">
            {t('custom.empty')}
          </T>
        ) : (
          customPacks.map((pack) => (
            <Card key={pack.id} style={styles.packRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <T variant="bodyBold">{pack.title}</T>
                <T variant="caption" tone="faint">
                  {t('custom.wordsCount', { count: pack.items.length })}
                </T>
              </View>
              <Button label={t('custom.delete')} variant="ghost" size="sm" onPress={() => deleteCustomPack(pack.id)} />
            </Card>
          ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: 17,
    fontFamily: 'Nunito_600SemiBold',
  },
  area: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: 16,
    fontFamily: 'Nunito_600SemiBold',
    minHeight: 120,
  },
  packRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
