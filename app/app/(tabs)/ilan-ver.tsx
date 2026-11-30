import * as ImagePicker from 'expo-image-picker';
import * as Network from 'expo-network';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { persistPhoto } from '../../src/lib/photos';
import { getSession } from '../../src/lib/session';
import {
  clearDraft,
  getLatestDraft,
  publishListing,
  saveDraft,
} from '../../src/repository/listingsRepo';
import { colors, spacing } from '../../src/theme';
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
        Alert.alert('İzin gerekli', 'Kamera veya galeri izni verin (kısıt prototipi).');
        return;
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(await persistPhoto(result.assets[0].uri));
    }
  }

  async function takePhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Kamera izni', 'Kişisel kısıt prototipi için kamera izni gerekir.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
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
        setToast('Çevrimdışı: taslak kaydedildi. Bağlantı gelince Mahalle’den yenile / tekrar yayınla.');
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
      setToast('İlanın mahallene düştü.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      {!online && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>Çevrimdışı — taslak sqlite’a yazılır (kısıt prototipi).</Text>
        </View>
      )}

      <Text style={styles.label}>Tür</Text>
      <View style={styles.row}>
        {(['need', 'offer'] as ListingType[]).map((t) => {
          const active = type === t;
          const c = t === 'need' ? colors.need : colors.offer;
          return (
            <Pressable
              key={t}
              onPress={() => setType(t)}
              style={[styles.typeBtn, active && { backgroundColor: c, borderColor: c }]}
            >
              <Text style={[styles.typeText, active && { color: colors.white }]}>
                {t === 'need' ? 'İhtiyaç' : 'Teklif'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Başlık *</Text>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        onBlur={() => persistDraft(0)}
        placeholder="Örn. Matkap lazım bugün"
        placeholderTextColor={colors.muted}
      />

      <Text style={styles.label}>Açıklama</Text>
      <TextInput
        style={[styles.input, styles.area]}
        value={description}
        onChangeText={setDescription}
        onBlur={() => persistDraft(0)}
        placeholder="Kısa not (telefon yazma)"
        placeholderTextColor={colors.muted}
        multiline
      />

      <Text style={styles.label}>Fotoğraf (kamera / galeri — kişisel kısıt)</Text>
      <View style={styles.row}>
        <Pressable style={styles.secondary} onPress={takePhoto}>
          <Text style={styles.secondaryText}>Kamera</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={pickPhoto}>
          <Text style={styles.secondaryText}>Galeri</Text>
        </Pressable>
      </View>
      {photoUri ? <Image source={{ uri: photoUri }} style={styles.preview} /> : null}

      <Pressable
        style={[styles.publish, busy && { opacity: 0.6 }]}
        onPress={onPublish}
        disabled={busy}
      >
        <Text style={styles.publishText}>{busy ? 'Kaydediliyor…' : 'Yayınla'}</Text>
      </Pressable>

      {toast ? <Text style={styles.toast}>{toast}</Text> : null}
      <Text style={styles.note}>Telefon alanı yok (HCI). Taslaklar expo-sqlite’da tutulur.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, backgroundColor: colors.soft },
  banner: {
    backgroundColor: colors.needBg,
    padding: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  bannerText: { color: colors.need, fontWeight: '600' },
  label: { fontWeight: '700', color: colors.ink, marginBottom: 6, marginTop: 8 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  typeBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  typeText: { fontWeight: '700', color: colors.ink },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: colors.ink,
    marginBottom: 4,
  },
  area: { minHeight: 90, textAlignVertical: 'top' },
  secondary: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryText: { fontWeight: '600', color: colors.ink },
  preview: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginTop: 10,
    backgroundColor: colors.line,
  },
  publish: {
    marginTop: 20,
    backgroundColor: colors.need,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  publishText: { color: colors.white, fontWeight: '700', fontSize: 16 },
  toast: { marginTop: 14, color: colors.offer, fontWeight: '600', textAlign: 'center' },
  note: { marginTop: 16, color: colors.muted, fontSize: 12, lineHeight: 18 },
});
