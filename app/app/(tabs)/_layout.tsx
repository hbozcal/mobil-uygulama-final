import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useAppBootstrap } from '../../src/hooks/useAppBootstrap';
import { colors, touch } from '../../src/theme';

/**
 * Tab bar: Figma 01–06 active top indicator + 21st Mobile Navigation Tabs
 * (border-b-2 active state). Material 3: min 48dp touch.
 */
function TabLabel({ label, focused }: { label: string; focused: boolean }) {
  return (
    <View style={styles.tabItem}>
      <View style={[styles.indicator, focused && styles.indicatorOn]} />
      <Text
        style={[styles.tabText, { color: focused ? colors.ink : colors.mutedSoft }]}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {label}
      </Text>
    </View>
  );
}

export default function TabsLayout() {
  const { ready, session, error } = useAppBootstrap();

  if (error) {
    return (
      <View style={styles.gate}>
        <Text style={{ color: colors.danger, fontFamily: 'Inter_600SemiBold' }}>{error}</Text>
      </View>
    );
  }

  if (!ready || !session) {
    return (
      <View style={styles.gate}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  if (!session.mahalleId) {
    return <Redirect href="/mahalle-sec" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.canvas },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: 'Inter_700Bold', fontSize: 17 },
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: 72,
          paddingTop: 0,
        },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.mutedSoft,
        tabBarShowLabel: true,
        sceneStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'KomşuKapısı',
          tabBarAccessibilityLabel: 'Mahalle',
          tabBarLabel: ({ focused }) => <TabLabel label="Mahalle" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="ilan-ver"
        options={{
          title: 'İlan ver',
          tabBarAccessibilityLabel: 'İlan ver',
          tabBarLabel: ({ focused }) => <TabLabel label="İlan ver" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="ilanlarim"
        options={{
          title: 'İlanlarım',
          tabBarAccessibilityLabel: 'İlanlarım',
          tabBarLabel: ({ focused }) => <TabLabel label="İlanlarım" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  gate: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    minHeight: touch.min,
    minWidth: 64,
    paddingTop: 4,
  },
  indicator: {
    width: 44,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'transparent',
    marginBottom: 10,
  },
  indicatorOn: { backgroundColor: colors.ink },
  tabText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    lineHeight: 16,
  },
});
