import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { t } from '../../i18n';
import { colors, radii, spacing, touch } from '../../theme';

export function MahalleSearchBar({
  query,
  onChangeQuery,
  onClear,
}: {
  query: string;
  onChangeQuery: (q: string) => void;
  onClear: () => void;
}) {
  return (
    <View style={styles.searchWrap}>
      <Ionicons name="search" size={18} color={colors.mutedSoft} style={styles.searchIcon} />
      <TextInput
        style={styles.search}
        value={query}
        onChangeText={onChangeQuery}
        placeholder={t('mahalleHome.searchPlaceholder')}
        placeholderTextColor={colors.mutedSoft}
        clearButtonMode="while-editing"
        accessibilityLabel={t('mahalleHome.searchA11y')}
        returnKeyType="search"
      />
      {query.length > 0 ? (
        <Pressable
          onPress={onClear}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('mahalleHome.clearSearchA11y')}
          style={styles.clear}
        >
          <Ionicons name="close-circle" size={18} color={colors.mutedSoft} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    minHeight: touch.min,
    paddingHorizontal: 12,
  },
  searchIcon: { marginRight: 8 },
  clear: {
    minWidth: touch.min,
    minHeight: touch.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    flex: 1,
    minHeight: touch.min - 2,
    paddingVertical: 10,
    color: colors.ink,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
});
