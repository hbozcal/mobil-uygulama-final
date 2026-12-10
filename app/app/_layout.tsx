import 'react-native-gesture-handler';

import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AppErrorBoundary } from '../src/components/AppErrorBoundary';
import { UiToastHost } from '../src/components/ui/UiToastHost';
import { t } from '../src/i18n';
import { initSentry } from '../src/lib/sentry';
import { AppProviders } from '../src/providers/AppProviders';
import { colors, motion, useTheme } from '../src/theme';

// DSN yoksa no-op; AppErrorBoundary → reportSilent → captureException
initSentry();

function ThemedStatusBar() {
  const { scheme } = useTheme();
  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;
}

function RootNavigator() {
  const { colors: c } = useTheme();
  return (
    <>
      <ThemedStatusBar />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.canvas },
          headerTintColor: c.ink,
          headerTitleStyle: {
            fontFamily: 'Inter_700Bold',
            fontSize: 17,
            color: c.ink,
          },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: c.canvas },
          animation: 'slide_from_right',
          animationDuration: motion.medium,
          gestureEnabled: true,
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen
          name="kvkk"
          options={{ title: t('stack.kvkk'), headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen name="gizlilik" options={{ title: t('stack.gizlilik') }} />
        <Stack.Screen
          name="profil-ad"
          options={{ title: t('stack.profilAd'), headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="dogrula-email"
          options={{ title: t('stack.dogrulaEmail'), headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="dogrula-telefon"
          options={{ title: t('stack.dogrulaTelefon'), headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="mahalle-sec"
          options={{ title: t('stack.mahalleSec'), animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="ilerleme" options={{ title: t('stack.ilerleme') }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="ilan/[id]" options={{ title: t('stack.ilan') }} />
        <Stack.Screen name="ilan/[id]/duzenle" options={{ title: t('stack.ilanDuzenle') }} />
      </Stack>
      <UiToastHost />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [fontTimeout, setFontTimeout] = useState(Platform.OS === 'web');

  useEffect(() => {
    // Web'de font CDN gecikirse UI'yi kilitleme
    const t = setTimeout(() => setFontTimeout(true), Platform.OS === 'web' ? 1200 : 8000);
    return () => clearTimeout(t);
  }, []);

  if (!fontsLoaded && !fontTimeout) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return (
    <AppErrorBoundary>
      <AppProviders>
        <RootNavigator />
      </AppProviders>
    </AppErrorBoundary>
  );
}
