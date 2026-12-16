import { Ionicons } from '@expo/vector-icons';
import { type Href, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { DISASTER_NEED_TEMPLATES } from '../../lib/disasterMode';
import { colors, radii, spacing, touch } from '../../theme';
import { AppText } from '../ui';

export function DisasterBanner() {
  return (
    <View style={styles.wrap} accessibilityRole="summary">
      <View style={styles.header}>
        <Ionicons name="warning-outline" size={18} color={colors.need} />
        <AppText variant="bodyStrong" style={styles.title}>
          {t('disaster.bannerTitle')}
        </AppText>
      </View>
      <AppText variant="caption" style={styles.body}>
        {t('disaster.bannerBody')}
      </AppText>
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {DISASTER_NEED_TEMPLATES.map((tpl) => (
          <Pressable
            key={tpl.id}
            onPress={() => {
              const title = encodeURIComponent(t(tpl.titleKey));
              const description = encodeURIComponent(t(tpl.descriptionKey));
              router.push(
                `/(tabs)/ilan-ver?type=need&title=${title}&description=${description}&disaster=1` as Href,
              );
            }}
            style={({ pressed }) => [styles.chip, pressed && { opacity: 0.88 }]}
            accessibilityRole="button"
            accessibilityLabel={t(tpl.titleKey)}
          >
            <AppText variant="caption" style={styles.chipText}>
              {t(tpl.titleKey)}
            </AppText>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.needBg,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.need,
    gap: 8,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: colors.need, fontSize: 14, flex: 1 },
  body: { color: colors.need, lineHeight: 18 },
  chips: { gap: 8, paddingTop: 4 },
  chip: {
    minHeight: touch.min,
    paddingHorizontal: 12,
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.need,
  },
  chipText: { color: colors.need, fontSize: 12 },
});
