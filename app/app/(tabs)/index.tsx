import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { DisasterBanner } from '../../src/components/mahalle/DisasterBanner';
import { ListingList } from '../../src/components/mahalle/ListingList';
import { MahalleFilterBar } from '../../src/components/mahalle/MahalleFilterBar';
import { MahalleHeader } from '../../src/components/mahalle/MahalleHeader';
import { MahalleSearchBar } from '../../src/components/mahalle/MahalleSearchBar';
import { VerificationBanner } from '../../src/components/mahalle/VerificationBanner';
import { AppText } from '../../src/components/ui';
import { ConfirmModal } from '../../src/components/ui/ConfirmModal';
import { useMahalleScreen } from '../../src/hooks/useMahalleScreen';
import { t } from '../../src/i18n';
import { GEO } from '../../src/lib/geoPolicy';
import { useFormKeyboard } from '../../src/lib/useFormKeyboard';
import { colors, spacing, useThemeColors } from '../../src/theme';

export default function MahalleScreen() {
  const s = useMahalleScreen();
  const themeColors = useThemeColors();
  const kb = useFormKeyboard();
  const mismatch = s.gpsMismatch;

  const listHeader = (
    <View style={[styles.listHeader, { backgroundColor: themeColors.canvas }]}>
      <MahalleFilterBar
        filter={s.filters.filter}
        counts={s.counts}
        favoriteCount={s.favoriteIds.size}
        onChange={s.filters.setFilter}
      />
      {s.disasterMode ? <DisasterBanner /> : null}
      {s.unverifiedBanner ? (
        <VerificationBanner
          onDismiss={s.dismissVerifyBanner}
          onVerify={() => {
            void s.verifyWithLocation();
          }}
          verifying={s.verifyingLocation}
        />
      ) : null}
      {s.statusNote ? (
        <AppText variant="caption" style={styles.sync}>
          {s.statusNote}
        </AppText>
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.wrap, { backgroundColor: themeColors.canvas }]}
      behavior={kb.behavior}
      keyboardVerticalOffset={kb.keyboardVerticalOffset}
    >
      <ConfirmModal
        visible={!!mismatch}
        title={t('mahalleSec.foundTitle')}
        message={
          mismatch
            ? t('mahalleSec.foundBody', {
                city: mismatch.neighborhood.city,
                district: mismatch.neighborhood.district,
                name: mismatch.neighborhood.name,
                hint: mismatch.placeHint,
                baseKm: GEO.BASE_RADIUS_M / 1000,
              })
            : ''
        }
        confirmLabel={t('mahalleSec.foundUse')}
        cancelLabel={t('mahalleSec.foundManual')}
        busy={s.verifyingLocation}
        onCancel={s.dismissGpsMismatch}
        onConfirm={() => {
          void s.acceptGpsMismatch();
        }}
      />
      <MahalleHeader mahalleName={s.mahalleName} browseRadiusM={s.browseRadiusM} />
      <MahalleSearchBar
        query={s.filters.query}
        onChangeQuery={s.filters.setQuery}
        onClear={s.filters.clearQuery}
      />
      <ListingList
        items={s.visible}
        filter={s.filters.filter}
        favoriteIds={s.favoriteIds}
        cacheEmpty={s.cacheEmpty}
        favoriteCount={s.favoriteIds.size}
        initialLoading={s.initialLoading}
        loadingFeed={s.loadingFeed}
        serverFeed={s.serverFeed}
        refreshing={s.refreshing}
        canLoadMore={s.canLoadMore}
        loadingMore={s.loadingMore}
        onRefresh={s.onRefresh}
        onLoadMore={() => {
          void s.loadMore();
        }}
        onToggleFavorite={s.onToggleFavorite}
        listHeader={listHeader}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.canvas },
  listHeader: {
    marginHorizontal: -spacing.md,
    marginBottom: spacing.sm,
    paddingBottom: spacing.xs,
  },
  sync: {
    marginHorizontal: spacing.md,
    marginTop: 8,
    color: colors.offer,
    fontFamily: 'Inter_600SemiBold',
  },
});
