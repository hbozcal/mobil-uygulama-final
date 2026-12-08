import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppBootstrap } from '../../src/hooks/useAppBootstrap';
import { colors, elevation, radii, touch } from '../../src/theme';

/**
 * Footer / tab bar — 21st Bottom Menu (icon + label) + Origin UI icon tabs.
 * Mahalle · İlan ver · İlanlarım
 */
type TabIconName = ComponentProps<typeof Ionicons>['name'];

function TabItem({
  label,
  focused,
  icon,
  iconFocused,
}: {
  label: string;
  focused: boolean;
  icon: TabIconName;
  iconFocused: TabIconName;
}) {
  const tint = focused ? colors.ink : colors.mutedSoft;
  return (
    <View style={styles.tabItem}>
      <View style={[styles.iconWell, focused && styles.iconWellOn]}>
        <Ionicons name={focused ? iconFocused : icon} size={22} color={tint} />
      </View>
      <Text
        style={[styles.tabText, { color: tint }]}
        accessibilityElementsHidden
        importantForAccessibility="no"
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

export default function TabsLayout() {
  const { ready, session, error } = useAppBootstrap();
  const insets = useSafeAreaInsets();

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

  const tabBarHeight = 64 + Math.max(insets.bottom, 8);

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
          borderTopWidth: StyleSheet.hairlineWidth,
          height: tabBarHeight,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
          ...elevation.card,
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
          tabBarLabel: ({ focused }) => (
            <TabItem
              label="Mahalle"
              focused={focused}
              icon="home-outline"
              iconFocused="home"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="ilan-ver"
        options={{
          title: 'İlan ver',
          tabBarAccessibilityLabel: 'İlan ver',
          tabBarLabel: ({ focused }) => (
            <TabItem
              label="İlan ver"
              focused={focused}
              icon="add-circle-outline"
              iconFocused="add-circle"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="ilanlarim"
        options={{
          title: 'İlanlarım',
          tabBarAccessibilityLabel: 'İlanlarım',
          tabBarLabel: ({ focused }) => (
            <TabItem
              label="İlanlarım"
              focused={focused}
              icon="person-outline"
              iconFocused="person"
            />
          ),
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
    justifyContent: 'center',
    minHeight: touch.min,
    minWidth: 72,
    gap: 2,
  },
  iconWell: {
    width: 40,
    height: 28,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWellOn: {
    backgroundColor: colors.soft,
  },
  tabText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    lineHeight: 14,
  },
});
