import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import * as Network from 'expo-network';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Image,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText, PrimaryButton, SecondaryButton } from '../../src/components/ui';
import { useDebouncedDraft } from '../../src/hooks/useDebouncedDraft';
import { usePhotoPicker } from '../../src/hooks/usePhotoPicker';
import { t } from '../../src/i18n';
import { GEO } from '../../src/lib/geoPolicy';
import { reportSilent } from '../../src/lib/reportError';
import { withTimeout } from '../../src/lib/withTimeout';
import { useFormKeyboard } from '../../src/lib/useFormKeyboard';
import {
  listingDraftSchema,
  type ListingDraftFormValues,
} from '../../src/schemas/listingDraftSchema';
import {
  clearDraft,
  getLatestDraft,
  publishListing,
} from '../../src/repository/listingsRepo';
import {
  useSession,
  useSessionProfile,
  useSessionStore,
} from '../../src/store/sessionStore';
import { useUiToastStore } from '../../src/store/uiToastStore';
import { colors, radii, spacing, touch } from '../../src/theme';
import type { ListingType } from '../../src/types';

function firstParam(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? '';
  return v ?? '';
}

export default function IlanVerScreen() {
  const { uid, displayName, mahalleId } = useSessionProfile();
  const session = useSession();
  const sessionHydrated = useSessionStore((s) => s.hydrated);
  const params = useLocalSearchParams<{
    type?: string;
    title?: string;
    description?: string;
    disaster?: string;
  }>();
  const toast = useUiToastStore((s) => s.show);
  const kb = useFormKeyboard();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | undefined>();
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);
  const prefillsApplied = useRef(false);

  const {
    control,
    watch,
    reset,
    handleSubmit,
  } = useForm<ListingDraftFormValues>({
    resolver: zodResolver(listingDraftSchema),
    defaultValues: { type: 'need', title: '', description: '' },
    mode: 'onSubmit',
  });

  const type = watch('type');
  const title = watch('title');
  const description = watch('description') ?? '';

  const { persistNow, setBaselineFromLoaded } = useDebouncedDraft(
    {
      localId: draftId,
      type,
      title,
      description,
      photoLocalUri: photoUri,
    },
    { debounceMs: 800, onDraftId: setDraftId },
  );

  const { pickFromGallery, takePhoto, busy: photoBusy } = usePhotoPicker({
    onPhoto: setPhotoUri,
  });

  useEffect(() => {
    (async () => {
      const paramTitle = firstParam(params.title).trim();
      const paramDesc = firstParam(params.description).trim();
      const paramType = firstParam(params.type);
      const fromDisaster =
        firstParam(params.disaster) === '1' ||
        (!!paramTitle && !!paramDesc);

      if (fromDisaster && !prefillsApplied.current) {
        prefillsApplied.current = true;
        const listingType: ListingType =
          paramType === 'offer' ? 'offer' : 'need';
        reset({
          type: listingType,
          title: paramTitle,
          description: paramDesc,
        });
        setBaselineFromLoaded({
          type: listingType,
          title: paramTitle,
          description: paramDesc,
          photoLocalUri: null,
        });
      } else {
        const d = await getLatestDraft();
        if (d) {
          setDraftId(d.localId);
          reset({
            type: d.type,
            title: d.title,
            description: d.description,
          });
          setPhotoUri(d.photoLocalUri ?? null);
          setBaselineFromLoaded({
            localId: d.localId,
            type: d.type,
            title: d.title,
            description: d.description,
            photoLocalUri: d.photoLocalUri ?? null,
          });
        } else {
          setBaselineFromLoaded({
            type: 'need',
            title: '',
            description: '',
            photoLocalUri: null,
          });
        }
      }
      try {
        const state = await withTimeout(
          Network.getNetworkStateAsync(),
          4_000,
          'online-timeout',
        );
        setOnline(!!state.isConnected && state.isInternetReachable !== false);
      } catch (e) {
        reportSilent(e, { where: 'ilan-ver.online' });
        setOnline(false);
      }
    })();
  }, [reset, setBaselineFromLoaded, params.title, params.description, params.type, params.disaster]);

  const submitPublish = handleSubmit(async (values) => {
    setBusy(true);
    try {
      let isOnline = false;
      try {
        const net = await withTimeout(Network.getNetworkStateAsync(), 4_000, 'online-timeout');
        isOnline = !!net.isConnected && net.isInternetReachable !== false;
      } catch (e) {
        reportSilent(e, { where: 'ilan-ver.publishOnline' });
      }
      setOnline(isOnline);

      if (!isOnline) {
        const saved = await persistNow(1);
        setDraftId(saved.localId);
        toast(t('ilanVer.toastOfflineDraft'));
        return;
      }

      if (!mahalleId) {
        toast(t('ilanVer.toastMahalleRequired'));
        return;
      }
      if (!sessionHydrated || !uid) {
        toast(t('common.busy'));
        return;
      }

      await publishListing({
        type: values.type,
        title: values.title,
        description: values.description ?? '',
        authorId: uid,
        authorName: displayName,
        mahalleId,
        imageUri: photoUri,
        h3Index: session?.h3Index,
        visibilityRadiusMeters: session?.browseRadiusMeters ?? GEO.BASE_RADIUS_M,
      });

      if (draftId) await clearDraft(draftId);
      reset({ type: 'need', title: '', description: '' });
      setPhotoUri(null);
      setDraftId(undefined);
      setBaselineFromLoaded({
        type: 'need',
        title: '',
        description: '',
        photoLocalUri: null,
      });
      toast(t('ilanVer.toastPublished'));
    } finally {
      setBusy(false);
    }
  }, () => {
    toast(t('ilanVer.toastTitleRequired'));
  });

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={kb.behavior}
      keyboardVerticalOffset={kb.keyboardVerticalOffset}
    >
    <ScrollView
      contentContainerStyle={[styles.wrap, { paddingBottom: 48 + kb.androidInset }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      style={{ flex: 1, backgroundColor: colors.canvas }}
    >
      {!online && (
        <View style={styles.banner} accessibilityRole="alert">
          <Ionicons name="cloud-offline-outline" size={18} color={colors.need} />
          <AppText variant="bodyStrong" style={{ color: colors.need, fontSize: 13, flex: 1 }}>
            {t('ilanVer.offlineBanner')}
          </AppText>
        </View>
      )}

      <AppText variant="label" style={styles.label}>
        {t('ilanVer.typeLabel')}
      </AppText>
      <Controller
        control={control}
        name="type"
        render={({ field: { value, onChange } }) => (
          <View style={styles.row}>
            {(['need', 'offer'] as ListingType[]).map((listingType) => {
              const active = value === listingType;
              const c = listingType === 'need' ? colors.need : colors.offer;
              return (
                <Pressable
                  key={listingType}
                  onPress={() => onChange(listingType)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={
                    listingType === 'need' ? t('ilanVer.typeNeed') : t('ilanVer.typeOffer')
                  }
                  style={[
                    styles.typeBtn,
                    active && { backgroundColor: c, borderColor: c },
                  ]}
                >
                  <Ionicons
                    name={listingType === 'need' ? 'hand-left-outline' : 'gift-outline'}
                    size={18}
                    color={active ? colors.white : colors.ink}
                    style={{ marginRight: 6 }}
                  />
                  <AppText
                    variant="bodyStrong"
                    numberOfLines={2}
                    style={{
                      flexShrink: 1,
                      textAlign: 'center',
                      color: active ? colors.white : colors.ink,
                    }}
                  >
                    {listingType === 'need' ? t('ilanVer.typeNeed') : t('ilanVer.typeOffer')}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        )}
      />

      <AppText variant="label" style={styles.label}>
        {t('ilanVer.titleLabel')}
      </AppText>
      <Controller
        control={control}
        name="title"
        render={({ field: { value, onChange, onBlur } }) => (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder={t('ilanVer.titlePlaceholder')}
            placeholderTextColor={colors.mutedSoft}
            accessibilityLabel={t('ilanVer.titleLabel')}
          />
        )}
      />

      <AppText variant="label" style={styles.label}>
        {t('ilanVer.descriptionLabel')}
      </AppText>
      <Controller
        control={control}
        name="description"
        render={({ field: { value, onChange, onBlur } }) => (
          <TextInput
            style={[styles.input, styles.area]}
            value={value ?? ''}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder={t('ilanVer.descriptionPlaceholder')}
            placeholderTextColor={colors.mutedSoft}
            multiline
            accessibilityLabel={t('ilanVer.descriptionLabel')}
          />
        )}
      />

      <View style={styles.privacyNote}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.offer} />
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
            {t('ilanVer.privacyTitle')}
          </AppText>
          <AppText variant="caption" style={{ marginTop: 2, color: colors.mutedSoft }}>
            {t('ilanVer.privacyHint')}
          </AppText>
        </View>
      </View>

      <AppText variant="label" style={styles.label}>
        {t('ilanVer.photoLabel')}
      </AppText>
      <View style={styles.row}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <SecondaryButton
            label={t('ilanVer.cameraButton')}
            onPress={() => {
              if (!photoBusy) void takePhoto();
            }}
          />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <SecondaryButton
            label={t('ilanVer.galleryButton')}
            onPress={() => {
              if (!photoBusy) void pickFromGallery();
            }}
          />
        </View>
      </View>
      {photoUri ? (
        <Image
          source={{ uri: photoUri }}
          style={styles.preview}
          accessibilityLabel={t('ilanVer.photoPreviewA11y')}
        />
      ) : null}

      <View style={{ marginTop: spacing.lg }}>
        <PrimaryButton
          label={busy ? t('ilanVer.publishBusy') : t('ilanVer.publishButton')}
          onPress={() => void submitPublish()}
          disabled={busy || photoBusy}
          tone={type === 'need' ? 'need' : 'offer'}
        />
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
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
    minWidth: 0,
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
});