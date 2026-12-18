import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Baloo2_700Bold, Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2';
import { Nunito_400Regular, Nunito_600SemiBold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';

import { initInstallPrompt } from '@/platform/install';
import { registerPwaServiceWorker } from '@/platform/pwa';
import { SoundProvider } from '@/platform/SoundProvider';
import { LanguageGate } from '@/screens/LanguageGate';
import { GameProvider, useGame } from '@/state/GameProvider';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { palettes } from '@/theme/tokens';

function Shell({ fontsReady, children }: { fontsReady: boolean; children: React.ReactNode }) {
  const { hydrated, themeName, prefs } = useGame();
  const ready = fontsReady && hydrated;

  return (
    <ThemeProvider name={themeName} scale={prefs.bigType ? 1.14 : 1}>
      <SoundProvider enabled={prefs.sound}>
        <StatusBar style={themeName === 'night' ? 'light' : 'dark'} />
        {ready ? (
          prefs.localeChosen ? children : <LanguageGate />
        ) : (
          <View style={{ flex: 1, backgroundColor: palettes[themeName].bg }} accessibilityLabel="Loading Oddly" />
        )}
      </SoundProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  // Web PWA: cache the app shell after first load so it can be installed
  // and reopened offline. Production web builds only (see platform/pwa.ts).
  registerPwaServiceWorker();
  initInstallPrompt();

  const [fontsLoaded] = useFonts({
    Baloo2_700Bold,
    Baloo2_800ExtraBold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_800ExtraBold,
  });

  return (
    <SafeAreaProvider>
      <GameProvider>
        <Shell fontsReady={fontsLoaded}>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: 'transparent' },
            }}
          />
        </Shell>
      </GameProvider>
    </SafeAreaProvider>
  );
}
