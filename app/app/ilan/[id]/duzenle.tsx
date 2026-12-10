import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { type Href, Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText, PrimaryButton, SecondaryButton } from '../../../src/components/ui';
import { persistPhoto } from '../../../src/lib/photos';
import { getSession } from '../../../src/lib/session';
import { getListingById, updateListingFields } from '../../../src/repository/listingsRepo';
import { colors, radii, spacing, touch } from '../../../src/theme';
import type { Listing } from '../../../src/types';

export default function IlanDuzenleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Listing | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!id) {
        setLoading(false);
        return;
      }
      const row = await getListingById(id);
      if (!row) {
        setLoading(false);
        return;
      }
      const s = await getSession();
      if (row.authorId !== s.uid) {
        Alert.alert('Yetki', 'Yalnızca kendi ilanını düzenleyebilirsin.', [
          { text: 'Tamam', onPress: () => router.back() },
        ]);
        setLoading(false);
        return;
      }
      setItem(row);
      setTitle(row.title);
      setDescription(row.description);
      setPhotoUri(row.imageUri ?? null);
      setLoading(false);
    })();
  }, [id]);

  async function pickPhoto() {
    const gal = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!gal.granted) {
      Alert.alert('İzin gerekli', 'Galeri izni verin.');
      return;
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

  async function onSave() {
    if (!item || !id) return;
    if (!title.trim()) {
      Alert.alert('Eksik', 'Başlık zorunlu.');
      return;
    }
    setBusy(true);
    try {
      const s = await getSession();
      const result = await updateListingFields({
        listingId: id,
        actorId: s.uid,
        title,
        description,
        imageUri: photoUri,
      });
      if (result.queued) {
        Alert.alert(
          'Kaydedildi',
          'Değişiklikler telefonda saklandı. İnternet gelince diğer komşulara yansır.',
        );
      }
      router.replace(`/ilan/${id}` as Href);
    } catch (e) {
      Alert.alert('Düzenle', e instanceof Error ? e.message : 'İşlem başarısız');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  if (!item) {
    return (
      <View style={styles.center}>
        <AppText variant="caption">İlan bulunamadı.</AppText>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'İlanı düzenle' }} />
      <ScrollView contentContainerStyle={styles.wrap} style={{ backgroundColor: colors.canvas }}>
        <AppText variant="label" style={styles.label}>
          Başlık
        </AppText>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="Kısa başlık"
          placeholderTextColor={colors.mutedSoft}
          accessibilityLabel="Başlık"
        />
        <AppText variant="label" style={styles.label}>
          Açıklama
        </AppText>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={description}
          onChangeText={setDescription}
          placeholder="Komşulara ne lazım?"
          placeholderTextColor={colors.mutedSoft}
          multiline
          accessibilityLabel="Açıklama"
        />
        {!!photoUri && (
          <Image source={{ uri: photoUri }} style={styles.photo} accessibilityLabel="Fotoğraf" />
        )}
        <Pressable
          onPress={pickPhoto}
          style={({ pressed }) => [styles.photoBtn, pressed && { opacity: 0.9 }]}
          accessibilityRole="button"
          accessibilityLabel="Fotoğraf seç"
        >
          <Ionicons name="image-outline" size={20} color={colors.ink} />
          <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
            {photoUri ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle'}
          </AppText>
        </Pressable>
        {photoUri ? (
          <SecondaryButton
            label="Fotoğrafı kaldır"
            onPress={() => setPhotoUri(null)}
          />
        ) : null}
        <View style={{ marginTop: spacing.md, gap: 10 }}>
          <PrimaryButton label={busy ? '…' : 'Kaydet'} onPress={onSave} disabled={busy} />
          <SecondaryButton label="Vazgeç" onPress={() => router.back()} />
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  wrap: { padding: spacing.lg, paddingBottom: 48 },
  label: { color: colors.muted, marginBottom: 6 },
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
    marginBottom: spacing.md,
  },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  photo: {
    width: '100%',
    height: 200,
    borderRadius: radii.lg,
    backgroundColor: colors.line,
    marginBottom: spacing.sm,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    marginBottom: spacing.sm,
  },
});