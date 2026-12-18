import React from 'react';
import { View } from 'react-native';

import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { T } from '@/ui/Type';

/** First-launch gate: pick English or Español before the app starts. */
export function LanguageGate() {
  const { t, setPref } = useGame();
  const { palette } = useTheme();
  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.md }}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 20,
            backgroundColor: palette.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <T variant="title" tone="primaryInk" style={{ fontSize: 28 }}>
            O
          </T>
        </View>
        <T variant="hero" center>
          {t('language.title')}
        </T>
        <T variant="body" tone="soft" center>
          {t('language.body')}
        </T>
        <View style={{ alignSelf: 'stretch', gap: space.sm, marginTop: space.md }}>
          <Button
            label="English"
            size="lg"
            full
            onPress={() => setPref({ locale: 'en', localeChosen: true })}
          />
          <Button
            label="Español"
            size="lg"
            variant="secondary"
            full
            onPress={() => setPref({ locale: 'es', localeChosen: true })}
          />
        </View>
      </View>
    </Screen>
  );
}
