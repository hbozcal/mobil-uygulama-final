import { Ionicons } from '@expo/vector-icons';
import * as Network from 'expo-network';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import { ListingCard } from '../../src/components/ListingCard';
import { ConfirmModal } from '../../src/components/ui/ConfirmModal';
import { AppText, PrimaryButton, SecondaryButton } from '../../src/components/ui';
import { t } from '../../src/i18n';
import { wipeLocalAccountData } from '../../src/lib/accountDeletion';
import {
  readDisasterModeFlag,
  setDisasterMode,
} from '../../src/lib/disasterMode';
import { unreadCountsForOwnedListings } from '../../src/lib/inboxThreads';
import {
  isPushEnabledLocally,
  registerPushNotifications,
  unregisterPushNotifications,
} from '../../src/lib/push';
import { reportSilent } from '../../src/lib/reportError';
import { getSession, nextOnboardingHref } from '../../src/lib/session';
import { verifySessionMahalleWithGps } from '../../src/lib/verifyMahalleSession';
import { withTimeout } from '../../src/lib/withTimeout';
import { APP_LOCALES, useUiLocale, type AppLocale } from '../../src/store/localeStore';
import { useSessionStore } from '../../src/store/sessionStore';
import { useUiToastStore } from '../../src/store/uiToastStore';
import {
  closeListing,
  flushPendingDrafts,
  listByAuthor,
  listPendingDrafts,
} from '../../src/repository/listingsRepo';
import { startMahalleRealtime, syncMahalle } from '../../src/repository/syncRepo';
import { colors, radii, spacing, touch } from '../../src/theme';
import type { Draft, Listing } from '../../src/types';

export default function IlanlarimScreen() {
  const locale = useUiLocale((s) => s.locale);
  const setLocale = useUiLocale((s) => s.setLocale);
  const setLocalSession = useSessionStore((s) => s.setLocal);
  const patchSession = useSessionStore((s) => s.patch);
  const [items, setItems] = useState<Listing[]>([]);
  const [pending, setPending] = useState<Draft[]>([]);
  const [mahalleId, setMahalleId] = useState<string | null>(null);
  const [mahalleVerified, setMahalleVerified] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [unreadById, setUnreadById] = useState<Record<string, number>>({});
  const [disasterOn, setDisasterOn] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const loadGenRef = useRef(0);
  const verifiedEpoch = useRef(0);
  const verifyLock = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const gen = ++loadGenRef.current;
    const epoch = verifiedEpoch.current;
    const current = () => mountedRef.current && gen === loadGenRef.current;
    try {
      const s = await getSession();
      if (!current()) return;
      if (verifiedEpoch.current === epoch) setMahalleVerified(s.mahalleVerified === true);
      if (s.mahalleId) {
        setMahalleId(s.mahalleId);
        let online = false;
        try {
          const net = await withTimeout(Network.getNetworkStateAsync(), 4_000, 'online-timeout');
          online = !!net.isConnected && net.isInternetReachable !== false;
        } catch (e) {
          reportSilent(e, { where: 'ilanlarim.online' });
        }
        if (!current()) return;
        if (online) {
          try {
            await flushPendingDrafts({
              uid: s.uid,
              displayName: s.displayName,
              mahalleId: s.mahalleId,
            });
          } catch (e) {
            reportSilent(e, { where: 'ilanlarim.flushDrafts' });
          }
          if (!current()) return;
          try {
            await syncMahalle(s.mahalleId);
          } catch (e) {
            reportSilent(e, { where: 'ilanlarim.syncMahalle' });
          }
        }
      }
      if (!current()) return;
      const owned = await listByAuthor(s.uid);
      if (!current()) return;
      setItems(owned);
      const drafts = await listPendingDrafts();
      if (!current()) return;
      setPending(drafts);
      const pushOn = await isPushEnabledLocally();
      if (!current()) return;
      setPushEnabled(pushOn);
      const disaster = s.disasterMode === true || (await readDisasterModeFlag());
      if (!current()) return;
      setDisasterOn(disaster);
      if (s.mahalleId) {
        const unread = await unreadCountsForOwnedListings(s.uid, s.mahalleId, owned);
        if (!current()) return;
        setUnreadById(unread);
      } else {
        setUnreadById({});
      }
    } catch (e) {
      reportSilent(e, { where: 'ilanlarim.load' });
    }
  }, []);

  async function toggleDisaster() {
    const next = !disasterOn;
    await setDisasterMode(next);
    setDisasterOn(next);
    useUiToastStore
      .getState()
      .show(next ? t('disaster.enabledToast') : t('disaster.disabledToast'));
  }

  async function confirmDeleteData() {
    const toast = useUiToastStore.getState().show;
    setDeleteBusy(true);
    try {
      const fresh = await wipeLocalAccountData();
      setLocalSession(fresh);
      setDeleteOpen(false);
      toast(t('ilanlarim.deleteDone'));
      router.replace(nextOnboardingHref(fresh) as Href);
    } catch (e) {
      toast(e instanceof Error ? e.message : t('common.failed'));
    } finally {
      setDeleteBusy(false);
    }
  }

  async function verifyMahalleOptional() {
    if (verifyLock.current || mahalleVerified) return;
    verifyLock.current = true;
    const toast = useUiToastStore.getState().show;
    setVerifyBusy(true);
    try {
      const s = await getSession();
      const result = await verifySessionMahalleWithGps(s);
      if (!mountedRef.current) return;
      if (result.ok) {
        await patchSession({ mahalleVerified: true });
        if (!mountedRef.current) return;
        verifiedEpoch.current += 1;
        setMahalleVerified(true);
        toast(t('mahalleHome.verifyOk'));
        return;
      }
      toast(result.message || t('mahalleSec.locUnknown'));
    } catch (e) {
      reportSilent(e, { where: 'ilanlarim.verifyMahalle' });
      if (mountedRef.current) toast(t('mahalleSec.locTimeout'));
    } finally {
      verifyLock.current = false;
      if (mountedRef.current) setVerifyBusy(false);
    }
  }

  async function togglePush() {
    const toast = useUiToastStore.getState().show;
    setPushBusy(true);
    try {
      if (pushEnabled) {
        await unregisterPushNotifications();
        setPushEnabled(false);
        toast(t('ilanlarim.pushDisabledMsg'));
      } else {
        const result = await registerPushNotifications();
        setPushEnabled(result.enabled);
        if (result.stub) {
          toast(t('ilanlarim.pushStubMsg'));
        } else if (result.enabled) {
          toast(t('ilanlarim.pushEnabledMsg'));
        } else {
          toast(t('ilanlarim.pushDeniedMsg'));
        }
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : t('common.failed'));
    } finally {
      setPushBusy(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    if (!mahalleId) return;
    return startMahalleRealtime(mahalleId, () => {
      load();
    });
  }, [mahalleId, load]);

  async function onClose(id: string) {
    const s = await getSession();
    await closeListing(id, s.uid);
    await load();
  }

  return (
    <View style={styles.wrap}>
      {pending.length > 0 && (
        <View style={styles.pendingBox} accessibilityRole="summary">
          <Ionicons name="time-outline" size={18} color={colors.need} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" style={{ color: colors.need }}>
              {t('ilanlarim.pendingTitle', { count: pending.length })}
            </AppText>
            <AppText variant="caption" style={{ color: colors.need, marginTop: 4 }}>
              {t('ilanlarim.pendingHint')}
            </AppText>
          </View>
        </View>
      )}

      <FlatList
        style={styles.list}
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 40, flexGrow: 1 }}
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={7}
        updateCellsBatchingPeriod={50}
        removeClippedSubviews={Platform.OS !== 'web'}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="document-text-outline" size={36} color={colors.mutedSoft} />
            <AppText variant="caption" style={styles.empty}>
              {t('ilanlarim.empty')}
            </AppText>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footerBlocks}>
            <Pressable
              onPress={() => router.push('/ilerleme' as Href)}
              style={({ pressed }) => [styles.roadmapLink, pressed && { opacity: 0.9 }]}
              accessibilityRole="button"
              accessibilityLabel={t('ilanlarim.roadmapA11y')}
            >
              <Ionicons name="map-outline" size={18} color={colors.offer} />
              <AppText variant="bodyStrong" style={{ flex: 1, fontSize: 14, color: colors.offer }}>
                {t('ilanlarim.roadmap')}
              </AppText>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
            </Pressable>
          <View style={styles.privacy}>
            <View style={styles.privacyTitle}>
              <Ionicons name="lock-closed-outline" size={16} color={colors.ink} />
              <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                {t('ilanlarim.privacyTitle')}
              </AppText>
            </View>
            <Pressable
              onPress={() => router.push('/gizlilik' as Href)}
              accessibilityRole="button"
              accessibilityLabel={t('ilanlarim.privacyPolicyA11y')}
              style={{ marginTop: 8, marginBottom: 4 }}
            >
              <AppText variant="caption" style={{ color: colors.offer }}>
                {t('ilanlarim.privacyPolicy')}
              </AppText>
            </Pressable>
            <AppText variant="caption" style={{ marginTop: 6, color: colors.mutedSoft }}>
              {t('ilanlarim.locationOff')}
            </AppText>
            {mahalleId ? (
              <View style={{ marginTop: 12 }}>
                <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                  {t('ilanlarim.verifyOptionalTitle')}
                </AppText>
                <AppText variant="caption" style={{ color: colors.mutedSoft, marginTop: 4 }}>
                  {mahalleVerified
                    ? t('ilanlarim.verifyOptionalDone')
                    : t('ilanlarim.verifyOptionalHint')}
                </AppText>
                {!mahalleVerified ? (
                  <View style={{ marginTop: 10 }}>
                    <SecondaryButton
                      label={
                        verifyBusy
                          ? t('ilanlarim.verifyOptionalBusy')
                          : t('ilanlarim.verifyOptionalAction')
                      }
                      onPress={() => {
                        void verifyMahalleOptional();
                      }}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}
            <AppText variant="caption" style={{ color: colors.mutedSoft, marginTop: 4 }}>
              {pushEnabled ? t('ilanlarim.pushOn') : t('ilanlarim.pushOff')}
            </AppText>
            <View style={{ marginTop: 10 }}>
              <SecondaryButton
                label={
                  pushBusy
                    ? t('common.busy')
                    : pushEnabled
                      ? t('ilanlarim.pushDisable')
                      : t('ilanlarim.pushEnable')
                }
                onPress={togglePush}
              />
            </View>
            <AppText
              variant="bodyStrong"
              style={{ fontSize: 13, marginTop: 14 }}
              accessibilityRole="header"
            >
              {t('disaster.sectionTitle')}
            </AppText>
            <AppText variant="caption" style={{ color: colors.mutedSoft, marginTop: 4 }}>
              {disasterOn ? t('disaster.onHint') : t('disaster.offHint')}
            </AppText>
            <View style={{ marginTop: 10 }}>
              <SecondaryButton
                label={disasterOn ? t('disaster.disable') : t('disaster.enable')}
                onPress={() => {
                  void toggleDisaster();
                }}
              />
            </View>
            <View style={{ marginTop: 14 }}>
              <PrimaryButton
                label={t('ilanlarim.deleteData')}
                onPress={() => setDeleteOpen(true)}
                tone="need"
              />
            </View>
            <AppText
              variant="bodyStrong"
              style={{ fontSize: 13, marginTop: 14 }}
              accessibilityRole="header"
            >
              {t('common.language')}
            </AppText>
            <View
              style={styles.localeRow}
              accessibilityRole="radiogroup"
              accessibilityLabel={t('common.languageA11y')}
            >
              {APP_LOCALES.map((code: AppLocale) => {
                const on = locale === code;
                return (
                  <Pressable
                    key={code}
                    onPress={() => setLocale(code)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={t(`locale.${code}`)}
                    style={[styles.localeChip, on && styles.localeChipOn]}
                  >
                    <AppText
                      variant="caption"
                      style={{ color: on ? colors.ink : colors.mutedSoft, fontSize: 12 }}
                    >
                      {t(`locale.${code}`)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
          </View>
        }
        renderItem={({ item }) => (
          <View>
            <ListingCard
              item={item}
              unreadCount={unreadById[item.id]}
              onPress={() => router.push(`/ilan/${item.id}` as Href)}
            />
            {item.status !== 'completed' && (
              <View style={{ marginBottom: spacing.md, marginTop: -2, gap: 8 }}>
                <View style={styles.ownerRow}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <SecondaryButton
                      label={t('ilanlarim.edit')}
                      onPress={() => router.push(`/ilan/${item.id}/duzenle` as Href)}
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <SecondaryButton
                      label={t('ilanlarim.detail')}
                      onPress={() => router.push(`/ilan/${item.id}` as Href)}
                    />
                  </View>
                </View>
                <PrimaryButton
                  label={t('ilanlarim.markComplete')}
                  onPress={() => onClose(item.id)}
                />
              </View>
            )}
          </View>
        )}
      />
      <ConfirmModal
        visible={deleteOpen}
        title={t('ilanlarim.deleteConfirmTitle')}
        message={t('ilanlarim.deleteConfirmBody')}
        confirmLabel={t('ilanlarim.deleteConfirmAction')}
        destructive
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) setDeleteOpen(false);
        }}
        onConfirm={() => {
          void confirmDeleteData();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.canvas },
  list: { flex: 1, minHeight: 0 },
  pendingBox: {
    margin: spacing.md,
    marginBottom: 0,
    backgroundColor: colors.needBg,
    borderRadius: radii.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  emptyBox: { alignItems: 'center', marginTop: 48, gap: 12, paddingHorizontal: 24 },
  empty: { textAlign: 'center', lineHeight: 22 },
  footerBlocks: { gap: spacing.sm },
  roadmapLink: {
    marginTop: spacing.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  privacy: {
    marginTop: 0,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  privacyTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  localeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  localeChip: {
    minHeight: touch.min,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.white,
    justifyContent: 'center',
  },
  localeChipOn: {
    borderColor: colors.offer,
    backgroundColor: colors.soft,
  },
  ownerRow: { flexDirection: 'row', gap: 10 },
});
