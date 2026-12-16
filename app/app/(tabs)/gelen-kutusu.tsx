import { Ionicons } from '@expo/vector-icons';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../../src/components/ui';
import { t } from '../../src/i18n';
import { listInboxThreads, type InboxThread } from '../../src/lib/inboxThreads';
import { formatRelativeTimeTr } from '../../src/lib/relativeTime';
import { reportSilent } from '../../src/lib/reportError';
import { getSession } from '../../src/lib/session';
import { colors, elevation, radii, spacing } from '../../src/theme';

export default function GelenKutusuScreen() {
  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const s = await getSession();
      if (!s.mahalleId) {
        setThreads([]);
        return;
      }
      setThreads(await listInboxThreads(s.uid, s.mahalleId));
    } catch (e) {
      reportSilent(e, { where: 'gelen-kutusu.load' });
      setThreads([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <View style={styles.wrap}>
      <FlatList
        style={styles.list}
        data={threads}
        keyExtractor={(i) => i.listingId}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 40, flexGrow: 1 }}
        initialNumToRender={8}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews={Platform.OS !== 'web'}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="chatbubbles-outline" size={36} color={colors.mutedSoft} />
            <AppText variant="caption" style={styles.empty}>
              {loading ? t('common.loading') : t('inbox.empty')}
            </AppText>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/ilan/${item.listingId}` as Href)}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.92 }]}
            accessibilityRole="button"
            accessibilityLabel={t('inbox.threadA11y', {
              title: item.listingTitle,
              when: formatRelativeTimeTr(item.lastAt),
            })}
          >
            <View style={styles.rowIcon}>
              <Ionicons
                name={item.role === 'owner' ? 'home-outline' : 'hand-left-outline'}
                size={20}
                color={colors.offer}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.titleRow}>
                <AppText variant="headline" numberOfLines={1} style={{ flex: 1 }}>
                  {item.listingTitle}
                </AppText>
                {item.unread > 0 ? (
                  <View style={styles.unreadDot}>
                    <AppText variant="caption" style={styles.unreadText}>
                      {item.unread > 9 ? '9+' : String(item.unread)}
                    </AppText>
                  </View>
                ) : null}
              </View>
              <AppText variant="caption" numberOfLines={2} style={{ marginTop: 4 }}>
                {item.lastMessage}
              </AppText>
              <AppText
                variant="caption"
                style={{ marginTop: 6, color: colors.mutedSoft }}
              >
                {formatRelativeTimeTr(item.lastAt)}
                {' · '}
                {item.role === 'owner' ? t('inbox.roleOwner') : t('inbox.roleHelper')}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.canvas },
  list: { flex: 1, minHeight: 0 },
  emptyBox: { alignItems: 'center', marginTop: 48, gap: 12, paddingHorizontal: 24 },
  empty: { textAlign: 'center', lineHeight: 22 },
  row: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...elevation.card,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.offerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  unreadDot: {
    backgroundColor: colors.need,
    borderRadius: radii.sm,
    paddingHorizontal: 7,
    paddingVertical: 2,
    minWidth: 22,
    alignItems: 'center',
  },
  unreadText: {
    color: colors.white,
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
});
