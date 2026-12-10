import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUiToastStore } from '../../store/uiToastStore';
import { colors, elevation, radii, spacing } from '../../theme';
import { AppText } from '../ui';

/** Global toast — Alert yerine; listing detail dışındaki ekranlar için. */
export function UiToastHost() {
  const message = useUiToastStore((s) => s.message);
  const clear = useUiToastStore((s) => s.clear);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => clear(), 4000);
    return () => clearTimeout(timer);
  }, [message, clear]);

  if (!message) return null;

  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 56 }]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <View style={styles.card}>
        <AppText variant="body" style={styles.text}>
          {message}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    zIndex: 1000,
  },
  card: {
    backgroundColor: colors.ink,
    borderRadius: radii.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...elevation.card,
  },
  text: { color: colors.white, fontSize: 14, lineHeight: 20 },
});
