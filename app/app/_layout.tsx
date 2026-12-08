import 'react-native-gesture-handler';

import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { colors, motion } from '../src/theme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.canvas },
          headerTintColor: colors.ink,
          headerTitleStyle: {
            fontFamily: 'Inter_700Bold',
            fontSize: 17,
            color: colors.ink,
          },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.canvas },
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
