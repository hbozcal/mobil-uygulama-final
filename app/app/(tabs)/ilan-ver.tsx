import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Network from 'expo-network';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText, PrimaryButton, SecondaryButton } from '../../src/components/ui';
import { persistPhoto } from '../../src/lib/photos';
import { getSession } from '../../src/lib/session';
import {
  clearDraft,
  getLatestDraft,
  publishListing,
  saveDraft,
} from '../../src/repository/listingsRepo';
import { colors, radii, spacing, touch } from '../../src/theme';
import type { ListingType } from '../../src/types';

export default function IlanVerScreen() {
  const [type, setType] = useState<ListingType>('need');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | undefined>();
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const d = await getLatestDraft();
      if (d) {
        setDraftId(d.localId);
        setType(d.type);
        setTitle(d.title);
        setDescription(d.description);
        setPhotoUri(d.photoLocalUri ?? null);
      }
      const state = await Network.getNetworkStateAsync();
      setOnline(!!state.isConnected && state.isInternetReachable !== false);
    })();
  }, []);

  /** Yeni yazımda eski başarı mesajını gizle — yalnızca yayın sonrası gösterilir */
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  function clearToastOnEdit() {
    if (toast) setToast(null);
  }

  async function persistDraft(pendingPublish = 0) {
    const saved = await saveDraft({
      localId: draftId,
      type,
      title,
      description,
      photoLocalUri: photoUri,
      pendingPublish,
    });
    setDraftId(saved.localId);
    return saved;
  }

  async function pickPhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      const gal = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!gal.granted) {
        Alert.alert('İzin gerekli', 'Kamera veya galeri izni verin.');
        return;
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      exif: false,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(await persistPhoto(result.assets[0].uri));
    }
  }

  async function takePhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Kamera izni', 'Fotoğraf çekmek için kamera izni gerekir.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7, exif: false });
    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(await persistPhoto(result.assets[0].uri));
    }
  }

  async function onPublish() {
    if (!title.trim()) {
      Alert.alert('Eksik', 'Başlık zorunlu.');
      return;
    }
    setBusy(true);
    try {
      const net = await Network.getNetworkStateAsync();
      const isOnline = !!net.isConnected && net.isInternetReachable !== false;
      setOnline(isOnline);

      if (!isOnline) {
        await persistDraft(1);
        setToast('Çevrimdışı kaydedildi. Bağlantı gelince otomatik yayınlanır.');
        return;
      }

      const session = await getSession();
      if (!session.mahalleId) {
        Alert.alert('Mahalle yok', 'Önce mahalle seç.');
        return;
      }

      await publishListing({
        type,
        title,
        description,
        authorId: session.uid,
        authorName: session.displayName,
        mahalleId: session.mahalleId,
        imageUri: photoUri,
      });

      if (draftId) await clearDraft(draftId);
      setTitle('');
      setDescription('');
      setPhotoUri(null);
      setDraftId(undefined);
      setToast('Yayınlandı');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.wrap}
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: colors.canvas }}
    >
      {!online && (
        <View style={styles.banner} accessibilityRole="alert">
          <Ionicons name="cloud-offline-outline" size={18} color={colors.need} />
          <AppText variant="bodyStrong" style={{ color: colors.need, fontSize: 13, flex: 1 }}>
            Çevrimdışısın. İlan bağlantı gelince yayınlanır.
          </AppText>
        </View>
      )}

      <AppText variant="label" style={styles.label}>
        Tür
      </AppText>
      <View style={styles.row}>
        {(['need', 'offer'] as ListingType[]).map((t) => {
          const active = type === t;
          const c = t === 'need' ? colors.need : colors.offer;
          return (
            <Pressable
              key={t}
              onPress={() => {
                clearToastOnEdit();
                setType(t);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t === 'need' ? 'İhtiyaç' : 'Teklif'}
              style={[
                styles.typeBtn,
                active && { backgroundColor: c, borderColor: c },
              ]}
            >
              <Ionicons
                name={t === 'need' ? 'hand-left-outline' : 'gift-outline'}
                size={18}
                color={active ? colors.white : colors.ink}
                style={{ marginRight: 6 }}
              />
              <AppText
                variant="bodyStrong"
                style={{ color: active ? colors.white : colors.ink }}
              >
                {t === 'need' ? 'İhtiyaç' : 'Teklif'}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <AppText variant="label" style={styles.label}>
        Başlık
      </AppText>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={(v) => {
          clearToastOnEdit();
          setTitle(v);
        }}
        onBlur={() => persistDraft(0)}
        placeholder="Örn. Matkap lazım bugün"
        placeholderTextColor={colors.mutedSoft}
        accessibilityLabel="Başlık"
      />

      <AppText variant="label" style={styles.label}>
        Açıklama
      </AppText>
      <TextInput
        style={[styles.input, styles.area]}
        value={description}
        onChangeText={(v) => {
          clearToastOnEdit();
          setDescription(v);
        }}
        onBlur={() => persistDraft(0)}
        placeholder="Kısa not — telefon numarası yazma"
        placeholderTextColor={colors.mutedSoft}
        multiline
        accessibilityLabel="Açıklama"
      />

      <View style={styles.privacyNote}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.offer} />
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
            Telefon numarası bu formda yok
          </AppText>
          <AppText variant="caption" style={{ marginTop: 2, color: colors.mutedSoft }}>
            Yanıtlar uygulama içi mesajla gelir.
          </AppText>
        </View>
      </View>

      <AppText variant="label" style={styles.label}>
        Fotoğraf
      </AppText>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <SecondaryButton label="Kamera" onPress={takePhoto} />
        </View>
        <View style={{ flex: 1 }}>
          <SecondaryButton label="Galeri" onPress={pickPhoto} />
        </View>
      </View>
      {photoUri ? (
        <Image
          source={{ uri: photoUri }}
          style={styles.preview}
          accessibilityLabel="Seçilen fotoğraf"
        />
      ) : null}

      <View style={{ marginTop: spacing.lg }}>
        <PrimaryButton
          label={busy ? 'Kaydediliyor…' : 'Yayınla'}
          onPress={onPublish}
          disabled={busy}
          tone={type === 'need' ? 'need' : 'offer'}
        />
      </View>

      {toast ? (
        <AppText variant="bodyStrong" style={styles.toast}>
          {toast}
        </AppText>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, backgroundColor: colors.canvas, paddingBottom: 48 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.needBg,
    padding: spacing.sm,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  label: { marginBottom: 6, marginTop: 10, color: colors.muted },
  row: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  typeBtn: {
    flex: 1,
    minHeight: touch.min,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  input: {
    minHeight: touch.min,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    marginBottom: 4,
  },
  area: { minHeight: 90, textAlignVertical: 'top' },
  privacyNote: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  preview: {
    width: '100%',
    height: 180,
    borderRadius: radii.lg,
    marginTop: 10,
    backgroundColor: colors.line,
  },
  toast: { marginTop: 14, color: colors.offer, textAlign: 'center' },
});
