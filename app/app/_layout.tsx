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
import { AppProviders } from '../src/providers/AppProviders';
import { colors, motion, useTheme } from '../src/theme';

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
          name="profil-ad"
          options={{ title: 'Görünen ad', headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="dogrula-email"
          options={{ title: 'E-posta doğrula', headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="dogrula-telefon"
          options={{ title: 'Telefon doğrula', headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="mahalle-sec"
          options={{ title: 'Mahalle seç', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="ilerleme" options={{ title: 'İlerleyiş' }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="ilan/[id]" options={{ title: 'İlan' }} />
        <Stack.Screen name="ilan/[id]/duzenle" options={{ title: 'İlanı düzenle' }} />
      </Stack>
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
