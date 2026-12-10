import { Ionicons } from '@expo/vector-icons';
import { type Href, Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { ListingDetailSkeleton } from '../../src/components/ListingDetailSkeleton';
import { StatusStepper } from '../../src/components/StatusStepper';
import { AppText, PrimaryButton, SecondaryButton, Surface } from '../../src/components/ui';
import { isFavoriteListing, toggleFavoriteListing } from '../../src/lib/favorites';
import { buildListingShareMessage } from '../../src/lib/listingLink';
import {
  containsPhoneOrIban,
  scrubContactLeaks,
} from '../../src/lib/contactPrivacy';
import { formatRelativeTimeTr } from '../../src/lib/relativeTime';
import { reportSilent } from '../../src/lib/reportError';
import { getSession } from '../../src/lib/session';
import {
  acceptResponseByOwner,
  completeListing,
  getListingById,
  listResponses,
  respondToListing,
  withdrawListing,
} from '../../src/repository/listingsRepo';
import {
  countPendingOutbox,
  startMahalleRealtime,
  syncMahalle,
} from '../../src/repository/syncRepo';
import { colors, radii, spacing } from '../../src/theme';
import {
  blockUser,
  filterBlockedResponses,
  getBlockedUidSet,
} from '../../src/lib/blocks';
import { createReport, type ReportTargetType } from '../../src/services/reportsApi';
import type { Listing, ListingResponse } from '../../src/types';

function acceptedHelper(responses: ListingResponse[]): ListingResponse | undefined {
  return responses.find((r) => r.kind === 'accept');
}

export default function IlanDetayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Listing | null>(null);
  const [responses, setResponses] = useState<ListingResponse[]>([]);
  const [uid, setUid] = useState<string>('');
  const [displayName, setDisplayName] = useState('Komşu');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pendingOps, setPendingOps] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    label: string;
  } | null>(null);
  const [favorited, setFavorited] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [reportReasonKey, setReportReasonKey] = useState<string | null>(null);

  const REPORT_REASONS = [
    'Spam',
    'Uygunsuz içerik',
    'Dolandırıcılık şüphesi',
    'Kişisel bilgi paylaşımı',
    'Diğer',
  ] as const;

  const refresh = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    const s = await getSession();
    setUid(s.uid);
    setDisplayName(s.displayName);
    setPendingOps(await countPendingOutbox());
    if (s.mahalleId) {
      try {
        await syncMahalle(s.mahalleId);
        setPendingOps(await countPendingOutbox());
      } catch (e) {
        reportSilent(e, { where: 'ilan.detail.syncMahalle' });
      }
    }
    const row = await getListingById(id);
    setItem(row);
    if (row) {
      setFavorited(await isFavoriteListing(row.id));
    } else {
      setFavorited(false);
    }
    const blocked = await getBlockedUidSet();
    const rawResponses = row ? await listResponses(row.id) : [];
    setResponses(filterBlockedResponses(rawResponses, blocked));
    setLoading(false);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    let stop: (() => void) | undefined;
    (async () => {
      const s = await getSession();
      if (!s.mahalleId) return;
      stop = startMahalleRealtime(s.mahalleId, () => {
        refresh();
      });
    })();
    return () => stop?.();
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  async function onRespond(kind: 'reply' | 'offer_help' = 'reply') {
    if (!item || !uid) return;
    setBusy(true);
    try {
      let defaultMsg =
        kind === 'offer_help' ? 'Yardım edebilirim.' : message.trim() || 'Yanıtlandı';
      if (containsPhoneOrIban(defaultMsg)) {
        Alert.alert(
          'Numara gizlendi',
          'Güvenlik için telefon/IBAN mesajda paylaşılmaz. Metin temizlenerek gönderilecek.',
        );
        defaultMsg = scrubContactLeaks(defaultMsg);
      }
      const result = await respondToListing({
        listingId: item.id,
        from: { id: uid, displayName },
        message: scrubContactLeaks(defaultMsg),
        kind: 'reply',
      });
      setMessage('');
      if (result.queued) {
        Alert.alert(
          'Gönderilmeyi bekliyor',
          'Yanıt telefonda saklandı. İnternet gelince mahalledeki komşulara otomatik ulaşır.',
        );
      } else {
        setToast('Yanıtın iletildi.');
      }
      await refresh();
    } catch (e) {
      Alert.alert('Yanıt', e instanceof Error ? e.message : 'İşlem başarısız');
    } finally {
      setBusy(false);
    }
  }

  async function onOwnerAccept(responseId: string) {
    if (!item || !uid) return;
    setBusy(true);
    try {
      await acceptResponseByOwner({
        listingId: item.id,
        responseId,
        ownerId: uid,
      });
      setToast('Yanıt kabul edildi. Yardım için anlaştınız.');
      await refresh();
    } catch (e) {
      Alert.alert('Kabul', e instanceof Error ? e.message : 'İşlem başarısız');
    } finally {
      setBusy(false);
    }
  }

  function confirmOwnerAccept(response: ListingResponse) {
    Alert.alert(
      'Bu yanıtı kabul et',
      `${response.fromUserName} ile devam etmek istiyor musun? Diğer yanıtlar listede kalır; iş birliğini bu komşuyla sürdürebilirsin.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Kabul et',
          onPress: () => onOwnerAccept(response.id),
        },
      ],
    );
  }

  function confirmWithdraw() {
    if (!item) return;
    Alert.alert(
      'İlanı geri çek',
      'İlan mahalle listesinden kalkar. Bu işlem geri alınamaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Geri çek',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await withdrawListing(item.id, uid);
              router.replace('/(tabs)/ilanlarim' as Href);
            } catch (e) {
              Alert.alert('Geri çek', e instanceof Error ? e.message : 'İşlem başarısız');
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  }

  function openReport(type: ReportTargetType, targetId: string, label: string) {
    setMoreOpen(false);
    setReportTarget({ type, id: targetId, label });
    setReportReason('');
    setReportReasonKey(null);
    setReportOpen(true);
  }

  async function submitReport() {
    if (!reportTarget) return;
    const reason =
      reportReasonKey === 'Diğer' || !reportReasonKey
        ? reportReason.trim()
        : reportReasonKey + (reportReason.trim() ? `: ${reportReason.trim()}` : '');
    if (!reason) {
      Alert.alert('Şikâyet', 'Bir neden seç veya kısaca yaz.');
      return;
    }
    setBusy(true);
    try {
      await createReport({
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        reason,
      });
      setReportOpen(false);
      setReportTarget(null);
      Alert.alert('Teşekkürler', 'Şikâyetin alındı. Moderasyon ekibi inceleyecek.');
    } catch (e) {
      Alert.alert('Şikâyet', e instanceof Error ? e.message : 'Gönderilemedi');
    } finally {
      setBusy(false);
    }
  }

  function confirmBlockAuthor() {
    if (!item || item.authorId === uid) return;
    Alert.alert(
      'Kullanıcıyı engelle',
      `${item.authorName} adlı komşunun ilan ve yanıtları akışında görünmez. Devam edilsin mi?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Engelle',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await blockUser(item.authorId);
              router.back();
            } catch (e) {
              Alert.alert('Engelle', e instanceof Error ? e.message : 'İşlem başarısız');
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  }

  async function onShare() {
    if (!item) return;
    try {
      await Share.share({
        message: buildListingShareMessage(item),
        title: item.title,
      });
    } catch (e) {
      reportSilent(e, { where: 'ilan.detail.share', extra: { cancelled: true } });
    }
  }

  async function onToggleFavorite() {
    if (!item) return;
    const added = await toggleFavoriteListing(item.id);
    setFavorited(added);
    setToast(added ? 'Favorilere eklendi.' : 'Favorilerden çıkarıldı.');
  }

  async function onComplete() {
    if (!item || !uid) return;
    setBusy(true);
    try {
      await completeListing(item.id, uid);
      setToast('İlan tamamlandı olarak işaretlendi.');
      await refresh();
    } catch (e) {
      Alert.alert('Tamamla', e instanceof Error ? e.message : 'İşlem başarısız');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ title: 'İlan' }} />
        <ListingDetailSkeleton />
      </>
    );
  }

  if (!item) {
    return (
      <View style={styles.center}>
        <AppText variant="caption">İlan bulunamadı veya kaldırılmış.</AppText>
      </View>
    );
  }

  const isNeed = item.type === 'need';
  const isOwner = item.authorId === uid;
  const done = item.status === 'completed';
  const helper = acceptedHelper(responses);
  const ownerPickedHelper = !!helper;

  return (
    <>
      <Stack.Screen
        options={{
          title: 'İlan',
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable
                onPress={onShare}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="İlanı paylaş"
                style={styles.headerHit}
              >
                <Ionicons name="share-outline" size={22} color={colors.ink} />
              </Pressable>
              <Pressable
                onPress={onToggleFavorite}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={favorited ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                style={styles.headerHit}
              >
                <Ionicons
                  name={favorited ? 'heart' : 'heart-outline'}
                  size={22}
                  color={favorited ? colors.need : colors.ink}
                />
              </Pressable>
              <Pressable
                onPress={() => setMoreOpen(true)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Diğer işlemler"
                style={styles.headerHit}
              >
                <Ionicons name="ellipsis-vertical" size={20} color={colors.ink} />
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView
        contentContainerStyle={styles.wrap}
        style={{ backgroundColor: colors.canvas }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.badge,
            { backgroundColor: isNeed ? colors.needBg : colors.offerBg },
          ]}
        >
          <Ionicons
            name={isNeed ? 'hand-left-outline' : 'gift-outline'}
            size={12}
            color={isNeed ? colors.need : colors.offer}
            style={{ marginRight: 4 }}
          />
          <AppText
            variant="label"
            style={{ color: isNeed ? colors.need : colors.offer }}
          >
            {isNeed ? 'İhtiyaç' : 'Teklif'}
          </AppText>
        </View>
        <AppText variant="display" style={{ fontSize: 24, lineHeight: 30, marginBottom: 8 }}>
          {item.title}
        </AppText>
        <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
          {item.authorName} · {formatRelativeTimeTr(item.createdAt)}
        </AppText>
        <StatusStepper status={item.status} />
        {toast ? (
          <View style={styles.toastBanner}>
            <AppText variant="bodyStrong" style={{ color: colors.offer, fontSize: 13 }}>
              {toast}
            </AppText>
          </View>
        ) : null}
        {pendingOps > 0 ? (
          <View style={styles.pendingBanner} accessibilityRole="alert">
            <AppText variant="bodyStrong" style={{ color: colors.need, fontSize: 13 }}>
              Gönderilmeyi bekliyor ({pendingOps})
            </AppText>
            <AppText variant="caption" style={{ color: colors.need, marginTop: 2 }}>
              Bağlantı gelince diğer komşularla birleşir.
            </AppText>
          </View>
        ) : null}
        {!!item.description && (
          <AppText variant="body" style={{ marginBottom: spacing.md, fontSize: 16, lineHeight: 24 }}>
            {item.description}
          </AppText>
        )}
        {!!item.imageUri && (
          <Image
            source={{ uri: item.imageUri }}
            style={styles.photo}
            accessibilityLabel="İlan fotoğrafı"
          />
        )}

        {isOwner && !done && (
          <View style={[styles.row, { marginBottom: spacing.md }]}>
            <View style={{ flex: 1 }}>
              <SecondaryButton
                label="Düzenle"
                onPress={() => router.push(`/ilan/${item.id}/duzenle` as Href)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <SecondaryButton
                label={busy ? '…' : 'İlanı geri çek'}
                onPress={confirmWithdraw}
              />
            </View>
          </View>
        )}

        {ownerPickedHelper ? (
          <Surface style={styles.acceptedBanner}>
            <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
              {helper!.fromUserName} ile anlaştınız
            </AppText>
            <AppText variant="caption" style={{ marginTop: 4, lineHeight: 20 }}>
              Buluşmayı kalabalık, aydınlık bir yerde yapın. Telefon numarası paylaşmayın; kısa
              mesajlaşmaya uygulama içinden devam edin.
            </AppText>
          </Surface>
        ) : null}

        <AppText variant="label" style={{ marginBottom: 8, color: colors.muted }}>
          Yanıtlar ({responses.length})
        </AppText>
        {responses.length === 0 ? (
          <AppText variant="caption" style={{ marginBottom: spacing.md }}>
            Henüz yanıt yok. Komşular yanıtlayınca burada görünür.
          </AppText>
        ) : (
          responses.map((r) => {
            const isChosen = helper?.id === r.id;
            return (
              <Surface key={r.id} style={styles.response}>
                <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
                  {r.fromUserName}
                  {isChosen ? ' · seçildi' : ''}
                </AppText>
                <AppText variant="caption" style={{ marginTop: 4 }}>
                  {scrubContactLeaks(r.message)}
                </AppText>
                {r.fromUserId !== uid ? (
                  <Pressable
                    onPress={() =>
                      openReport('response', r.id, `${r.fromUserName} yanıtı`)
                    }
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel="Yanıtı şikâyet et"
                    style={{ marginTop: 6, alignSelf: 'flex-start' }}
                  >
                    <AppText variant="caption" style={{ color: colors.muted, fontSize: 12 }}>
                      Şikâyet et
                    </AppText>
                  </Pressable>
                ) : null}
                {isOwner && !done && !ownerPickedHelper && r.fromUserId !== uid ? (
                  <View style={{ marginTop: 10 }}>
                    <PrimaryButton
                      label={busy ? '…' : 'Bu yanıtı kabul et'}
                      onPress={() => confirmOwnerAccept(r)}
                      disabled={busy}
                      tone="offer"
                    />
                  </View>
                ) : null}
              </Surface>
            );
          })
        )}

        {!isOwner && !done && (
          <View style={{ marginTop: spacing.sm, marginBottom: spacing.md }}>
            <TextInput
              style={styles.input}
              value={message}
              onChangeText={setMessage}
              placeholder="Kısa yanıt yaz…"
              placeholderTextColor={colors.mutedSoft}
              accessibilityLabel="Yanıt mesajı"
              maxLength={280}
            />
            <AppText variant="caption" style={{ marginBottom: 8, color: colors.mutedSoft }}>
              {message.length}/280 · Telefon numarası yazma
            </AppText>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <SecondaryButton
                  label={busy ? '…' : 'Yanıtla'}
                  onPress={() => {
                    if (!busy) onRespond('reply');
                  }}
                />
              </View>
              <View style={{ flex: 1.35 }}>
                <PrimaryButton
                  label={busy ? '…' : 'Yardım edebilirim'}
                  onPress={() => onRespond('offer_help')}
                  disabled={busy}
                  tone="offer"
                />
              </View>
            </View>
            <AppText variant="caption" style={{ marginTop: 8, lineHeight: 18 }}>
              “Yardım edebilirim” hazır yanıt gönderir; “Yanıtla” yazdığın metni iletir.
            </AppText>
          </View>
        )}

        {isOwner && !done && (
          <View style={{ marginBottom: spacing.md }}>
            <PrimaryButton
              label={busy ? '…' : 'Tamamlandı olarak işaretle'}
              onPress={onComplete}
              disabled={busy}
            />
          </View>
        )}

        {!tipDismissed ? (
          <Surface style={styles.tip}>
            <View style={styles.tipHead}>
              <AppText variant="label" style={{ color: colors.muted }}>
                Güven ipucu
              </AppText>
              <Pressable
                onPress={() => setTipDismissed(true)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Güven ipucunu kapat"
              >
                <AppText variant="caption" style={{ color: colors.offer }}>
                  Anladım
                </AppText>
              </Pressable>
            </View>
            <AppText variant="caption" style={{ lineHeight: 20, marginTop: 4 }}>
              {ownerPickedHelper
                ? 'İlk buluşmada yanınızda birini getirin veya site ortak alanında görüşün. Telefon paylaşmayın.'
                : 'Kalabalık, aydınlık yerde buluşun. Telefon numarası kartta yok; yanıt uygulama içinden gelir.'}
            </AppText>
          </Surface>
        ) : (
          <Pressable
            onPress={() => setTipDismissed(false)}
            style={{ marginBottom: spacing.md, minHeight: 48, justifyContent: 'center' }}
            accessibilityRole="button"
            accessibilityLabel="Güvenlik ipuçlarını göster"
          >
            <AppText variant="caption" style={{ color: colors.offer }}>
              Güvenlik ipuçları
            </AppText>
          </Pressable>
        )}

        {pendingOps > 0 ? (
          <AppText variant="caption" style={styles.note}>
            Çevrimdışı yapılan işlemler bağlantı gelince birleşir.
          </AppText>
        ) : null}
      </ScrollView>

      <Modal
        visible={moreOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMoreOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setMoreOpen(false)}>
          <View style={styles.modalCard}>
            <AppText variant="headline" style={{ marginBottom: spacing.sm }}>
              Diğer
            </AppText>
            <Pressable
              style={styles.menuRow}
              onPress={() => {
                setMoreOpen(false);
                onShare();
              }}
              accessibilityRole="button"
              accessibilityLabel="Paylaş"
            >
              <Ionicons name="share-outline" size={20} color={colors.ink} />
              <AppText variant="bodyStrong" style={{ marginLeft: 10 }} numberOfLines={1}>
                Paylaş
              </AppText>
            </Pressable>
            <Pressable
              style={styles.menuRow}
              onPress={() => openReport('listing', item.id, item.title)}
              accessibilityRole="button"
              accessibilityLabel="Şikâyet et"
            >
              <Ionicons name="flag-outline" size={20} color={colors.ink} />
              <AppText variant="bodyStrong" style={{ marginLeft: 10 }} numberOfLines={1}>
                Şikâyet et
              </AppText>
            </Pressable>
            {!isOwner ? (
              <Pressable
                style={styles.menuRow}
                onPress={() => {
                  setMoreOpen(false);
                  confirmBlockAuthor();
                }}
                accessibilityRole="button"
                accessibilityLabel="Kullanıcıyı engelle"
              >
                <Ionicons name="ban-outline" size={20} color={colors.danger} />
                <AppText
                  variant="bodyStrong"
                  style={{ marginLeft: 10, color: colors.danger }}
                  numberOfLines={1}
                >
                  Engelle
                </AppText>
              </Pressable>
            ) : null}
            <View style={{ marginTop: spacing.sm }}>
              <SecondaryButton label="Kapat" onPress={() => setMoreOpen(false)} />
            </View>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={reportOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setReportOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <AppText variant="headline" style={{ marginBottom: 6 }}>
              Şikâyet et
            </AppText>
            <AppText variant="caption" style={{ marginBottom: spacing.sm, lineHeight: 20 }}>
              {reportTarget?.label ?? 'İçerik'}
            </AppText>
            <View style={styles.reasonWrap}>
              {REPORT_REASONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setReportReasonKey(r)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: reportReasonKey === r }}
                  accessibilityLabel={`Şikâyet nedeni: ${r}`}
                  style={[
                    styles.reasonChip,
                    reportReasonKey === r && styles.reasonChipOn,
                  ]}
                >
                  <AppText
                    variant="caption"
                    numberOfLines={1}
                    style={{
                      fontFamily: 'Inter_600SemiBold',
                      color: reportReasonKey === r ? colors.white : colors.ink,
                    }}
                  >
                    {r}
                  </AppText>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              value={reportReason}
              onChangeText={setReportReason}
              placeholder={
                reportReasonKey === 'Diğer' || !reportReasonKey
                  ? 'Kısaca sorunu anlat…'
                  : 'İsteğe bağlı not…'
              }
              placeholderTextColor={colors.mutedSoft}
              multiline
              accessibilityLabel="Şikâyet nedeni"
            />
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <SecondaryButton label="Vazgeç" onPress={() => setReportOpen(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label={busy ? '…' : 'Gönder'}
                  onPress={submitReport}
                  disabled={busy}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', marginRight: 4 },
  headerHit: { paddingHorizontal: 6, paddingVertical: 4 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  wrap: { padding: spacing.lg, backgroundColor: colors.canvas, paddingBottom: 48 },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.sm,
    marginBottom: 12,
  },
  photo: {
    width: '100%',
    height: 220,
    borderRadius: radii.lg,
    backgroundColor: colors.line,
    marginBottom: spacing.md,
  },
  response: { marginBottom: spacing.sm, shadowOpacity: 0, elevation: 0 },
  input: {
    minHeight: 48,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', gap: 10 },
  tip: { marginBottom: spacing.md, shadowOpacity: 0, elevation: 0 },
  tipHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  note: { lineHeight: 18, marginBottom: spacing.md },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingVertical: 4,
  },
  reasonWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.sm,
  },
  reasonChip: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    justifyContent: 'center',
  },
  reasonChipOn: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  pendingBanner: {
    backgroundColor: colors.needBg,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  toastBanner: {
    backgroundColor: colors.offerBg,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  acceptedBanner: {
    marginBottom: spacing.md,
    backgroundColor: colors.offerBg,
    shadowOpacity: 0,
    elevation: 0,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
});