import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radii, spacing, touch } from '../../theme';
import { AppText } from '../ui';

export function VerificationBanner({ onDismiss }: { onDismiss: () => void }) {
  return (
    <View style={styles.verifyBanner} accessibilityRole="summary">
      <Pressable
        onPress={() => router.push('/mahalle-sec')}
        style={styles.main}
        accessibilityRole="button"
        accessibilityLabel="Davet kodu gir"
        accessibilityHint="Mahalle doğrulama ekranını açar"
      >
        <Ionicons name="shield-outline" size={16} color={colors.need} />
        <AppText variant="caption" style={styles.text}>
          Mahallen doğrulanmadı. Davet kodunu gir.
        </AppText>
      </Pressable>
      <Pressable
        onPress={onDismiss}
        style={styles.dismiss}
        accessibilityRole="button"
        accessibilityLabel="Bannerı kapat"
      >
        <Ionicons name="close" size={18} color={colors.need} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  verifyBanner: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.needBg,
    borderRadius: radii.md,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dismiss: {
    minWidth: touch.min,
    minHeight: touch.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, color: colors.need, lineHeight: 18 },
});
