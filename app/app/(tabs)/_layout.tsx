import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { useAppBootstrap } from '../../src/hooks/useAppBootstrap';
import { colors } from '../../src/theme';

function TabLabel({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: 11, fontWeight: focused ? '700' : '500', color: focused ? colors.ink : colors.muted }}>
      {label}
    </Text>
  );
}

export default function TabsLayout() {
  const { ready, session, error } = useAppBootstrap();

  if (error) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft }}>
        <Text style={{ color: colors.need }}>{error}</Text>
      </View>
    );
  }

  if (!ready || !session) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft }}>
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
        headerStyle: { backgroundColor: colors.soft },
        headerTintColor: colors.ink,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line },
        tabBarActiveTintColor: colors.ink,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'KomşuKapısı',
          tabBarLabel: ({ focused }) => <TabLabel label="Mahalle" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="ilan-ver"
        options={{
          title: 'İlan ver',
          tabBarLabel: ({ focused }) => <TabLabel label="İlan ver" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="ilanlarim"
        options={{
          title: 'İlanlarım',
          tabBarLabel: ({ focused }) => <TabLabel label="İlanlarım" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
