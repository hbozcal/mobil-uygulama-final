import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, PrimaryButton, Surface } from '../src/components/ui';
import { t } from '../src/i18n';
import { colors, spacing } from '../src/theme';

export default function GizlilikScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.wrap,
        { paddingTop: spacing.lg, paddingBottom: insets.bottom + spacing.lg },
      ]}
      style={{ flex: 1, backgroundColor: colors.canvas }}
    >
      <AppText variant="title" style={{ marginBottom: spacing.sm }}>
        {t('gizlilik.title')}
      </AppText>
      <AppText variant="caption" style={{ marginBottom: spacing.md, color: colors.mutedSoft }}>
        {t('gizlilik.updated')}
      </AppText>
      <Surface style={{ marginBottom: spacing.lg }}>
        <AppText variant="body" style={{ fontSize: 15, lineHeight: 24 }}>
          {t('gizlilik.body')}
        </AppText>
      </Surface>
      <View>
        <PrimaryButton label={t('gizlilik.close')} onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.lg },
});
