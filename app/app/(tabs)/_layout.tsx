import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs, useFocusEffect } from 'expo-router';
import type { ComponentProps } from 'react';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppBootstrap } from '../../src/hooks/useAppBootstrap';
import { t } from '../../src/i18n';
import { totalInboxUnread } from '../../src/lib/inboxThreads';
import { nextOnboardingHref } from '../../src/lib/session';
import { useUiLocale } from '../../src/store/localeStore';
import { colors, elevation, touch } from '../../src/theme';

/**
 * Tab bar: ikon yalnız tabBarIcon'da (label içine koyma → tofu / çift ikon).
 * Referans: 21st.dev Bottom Nav Bar (icon+label, safe-area).
 * https://21st.dev/@arunachalam/components/bottom-nav-bar
 */
type TabIconName = ComponentProps<typeof Ionicons>['name'];

function TabIcon({
  focused,
  icon,
  iconFocused,
}: {
  focused: boolean;
  icon: TabIconName;
  iconFocused: TabIconName;
}) {
  const tint = focused ? colors.ink : colors.mutedSoft;
  return (
    <View style={[styles.iconWell, focused && styles.iconWellOn]}>
      <Ionicons name={focused ? iconFocused : icon} size={22} color={tint} />
    </View>
  );
}

export default function TabsLayout() {
  const { ready, session, error } = useAppBootstrap();
  const insets = useSafeAreaInsets();
  const [inboxUnread, setInboxUnread] = useState(0);
  // Locale değişince tab başlıkları yenilensin
  useUiLocale((s) => s.locale);

  useFocusEffect(
    useCallback(() => {
      if (!session?.uid || !session.mahalleId) {
        setInboxUnread(0);
        return;
      }
      let alive = true;
      void totalInboxUnread(session.uid, session.mahalleId).then((n) => {
        if (alive) setInboxUnread(n);
      });
      return () => {
        alive = false;
      };
    }, [session]),
  );

  if (error) {
    return (
      <View style={[styles.gate, { paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: 24 }]} accessibilityRole="alert">
        <Text style={{ color: colors.danger, fontFamily: 'Inter_600SemiBold' }}>{error}</Text>
      </View>
    );
  }

  if (!ready || !session) {
    return (
      <View style={[styles.gate, { paddingTop: insets.top, paddingBottom: insets.bottom }]} accessibilityLabel={t('common.loading')}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  const gate = nextOnboardingHref(session);
  if (gate !== '/(tabs)') {
    return <Redirect href={gate} />;
  }

  const bottomPad = Math.max(insets.bottom, 10);
  const tabBarHeight = 56 + bottomPad;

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
          paddingBottom: bottomPad,
          ...elevation.card,
        },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.mutedSoft,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontFamily: 'Inter_600SemiBold',
          fontSize: 11,
          lineHeight: 14,
          marginBottom: 0,
        },
        tabBarIconStyle: { marginTop: 2 },
        sceneStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.homeTitle'),
          tabBarLabel: t('tabs.mahalle'),
          tabBarAccessibilityLabel: t('tabs.mahalle'),
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} icon="home-outline" iconFocused="home" />
          ),
        }}
      />
      <Tabs.Screen
        name="ilan-ver"
        options={{
          title: t('tabs.ilanVer'),
          tabBarLabel: t('tabs.ilanVer'),
          tabBarAccessibilityLabel: t('tabs.ilanVer'),
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              icon="add-circle-outline"
              iconFocused="add-circle"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="gelen-kutusu"
        options={{
          title: t('tabs.inbox'),
          tabBarLabel: t('tabs.inbox'),
          tabBarAccessibilityLabel:
            inboxUnread > 0
              ? t('tabs.inboxBadgeA11y', { count: String(inboxUnread > 9 ? '9+' : inboxUnread) })
              : t('tabs.inbox'),
          tabBarBadge: inboxUnread > 0 ? (inboxUnread > 9 ? '9+' : inboxUnread) : undefined,
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              icon="chatbubbles-outline"
              iconFocused="chatbubbles"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="ilanlarim"
        options={{
          title: t('tabs.ilanlarim'),
          tabBarLabel: t('tabs.ilanlarim'),
          tabBarAccessibilityLabel: t('tabs.ilanlarim'),
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} icon="person-outline" iconFocused="person" />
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
  iconWell: {
    width: 40,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: touch.icon,
  },
  iconWellOn: {
    backgroundColor: colors.soft,
  },
});
