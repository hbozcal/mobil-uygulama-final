import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { type Href, Stack, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText, PrimaryButton, SecondaryButton } from '../../../src/components/ui';
import { ConfirmModal } from '../../../src/components/ui/ConfirmModal';
import { listingEditIsDirty } from '../../../src/hooks/listingDetailHelpers';
import { usePhotoPicker } from '../../../src/hooks/usePhotoPicker';
import { t } from '../../../src/i18n';
import { useFormKeyboard } from '../../../src/lib/useFormKeyboard';
import { toAppError } from '../../../src/lib/errors';
import { reportSilent } from '../../../src/lib/reportError';
import {
  listingEditSchema,
  type ListingEditFormValues,
} from '../../../src/schemas/listingDraftSchema';
import { getListingById, updateListingFields } from '../../../src/repository/listingsRepo';
import { useSessionStore, useSessionUid } from '../../../src/store/sessionStore';
import { useUiToastStore } from '../../../src/store/uiToastStore';
import { colors, radii, spacing, touch } from '../../../src/theme';
import type { Listing } from '../../../src/types';

export default function IlanDuzenleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useSessionUid();
  const sessionHydrated = useSessionStore((s) => s.hydrated);
  const navigation = useNavigation();
  const toast = useUiToastStore((s) => s.show);
  const kb = useFormKeyboard();

  const [item, setItem] = useState<Listing | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [allowLeave, setAllowLeave] = useState(false);
  const baselineRef = useRef({ title: '', description: '', photoUri: null as string | null });
  const pendingNavRef = useRef<{ type: string } | null>(null);

  const {
    control,
    watch,
    reset,
    handleSubmit,
  } = useForm<ListingEditFormValues>({
    resolver: zodResolver(listingEditSchema),
    defaultValues: { title: '', description: '' },
  });

  const title = watch('title');
  const description = watch('description') ?? '';

  const { pickFromGallery, takePhoto, busy: photoBusy } = usePhotoPicker({
    onPhoto: setPhotoUri,
  });

  const dirty = item
    ? listingEditIsDirty(baselineRef.current, {
        title,
        description,
        photoUri,
      })
    : false;

  useEffect(() => {
    if (!sessionHydrated) return;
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
      if (!uid || row.authorId !== uid) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }
      setItem(row);
      reset({ title: row.title, description: row.description });
      const photo = row.imageUri ?? null;
      setPhotoUri(photo);
      baselineRef.current = {
        title: row.title,
        description: row.description,
        photoUri: photo,
      };
      setLoading(false);
    })();
  }, [id, uid, sessionHydrated, reset]);

  usePreventRemove(Boolean(item) && dirty && !busy && !allowLeave, ({ data }) => {
    pendingNavRef.current = data.action;
    setDiscardOpen(true);
  });

  const leaveScreen = useCallback(() => {
    setAllowLeave(true);
    setDiscardOpen(false);
    if (pendingNavRef.current) {
      navigation.dispatch(pendingNavRef.current);
      pendingNavRef.current = null;
      return;
    }
    router.back();
  }, [navigation]);

  const onSave = handleSubmit(async (values) => {
    if (!item || !id) return;
    setBusy(true);
    try {
      const result = await updateListingFields({
        listingId: id,
        actorId: uid,
        title: values.title,
        description: values.description ?? '',
        imageUri: photoUri,
      });
      if (result.queued) {
        toast(t('listingEdit.toastSavedQueued'));
      }
      setAllowLeave(true);
      router.replace(`/ilan/${id}` as Href);
    } catch (e) {
      const err = toAppError(e);
      reportSilent(err, { where: 'IlanDuzenle.onSave' });
      toast(err.message || t('listingEdit.toastSaveFailed'));
    } finally {
      setBusy(false);
    }
  }, () => {
    toast(t('listingEdit.toastTitleRequired'));
  });

  const onCancel = useCallback(() => {
    if (dirty && !busy) {
      pendingNavRef.current = null;
      setDiscardOpen(true);
      return;
    }
    router.back();
  }, [dirty, busy]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  if (accessDenied) {
    return (
      <View style={styles.center}>
        <AppText variant="caption" style={{ marginBottom: spacing.md, textAlign: 'center' }}>
          {t('listingEdit.accessDenied')}
        </AppText>
        <SecondaryButton label={t('listingEdit.cancelButton')} onPress={() => router.back()} />
      </View>
    );
  }

  if (!item) {
    return (
      <View style={styles.center}>
        <AppText variant="caption">{t('listingEdit.notFound')}</AppText>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: t('listingEdit.screenTitle') }} />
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
        <AppText variant="label" style={styles.label}>
          {t('listingEdit.titleLabel')}
        </AppText>
        <Controller
          control={control}
          name="title"
          render={({ field: { value, onChange } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              placeholder={t('listingEdit.titlePlaceholder')}
              placeholderTextColor={colors.mutedSoft}
              accessibilityLabel={t('listingEdit.titleLabel')}
            />
          )}
        />
        <AppText variant="label" style={styles.label}>
          {t('listingEdit.descriptionLabel')}
        </AppText>
        <Controller
          control={control}
          name="description"
          render={({ field: { value, onChange } }) => (
            <TextInput
              style={[styles.input, styles.multiline]}
              value={value ?? ''}
              onChangeText={onChange}
              placeholder={t('listingEdit.descriptionPlaceholder')}
              placeholderTextColor={colors.mutedSoft}
              multiline
              accessibilityLabel={t('listingEdit.descriptionLabel')}
            />
          )}
        />
        {!!photoUri && (
          <Image
            source={{ uri: photoUri }}
            style={styles.photo}
            accessibilityLabel={t('listingEdit.photoA11y')}
          />
        )}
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
          <SecondaryButton
            label={t('listingEdit.removePhoto')}
            onPress={() => setPhotoUri(null)}
          />
        ) : null}
        <View style={{ marginTop: spacing.md, gap: 10 }}>
          <PrimaryButton
            label={busy ? t('listingEdit.saveBusy') : t('listingEdit.saveButton')}
            onPress={() => void onSave()}
            disabled={busy || photoBusy}
          />
          <SecondaryButton label={t('listingEdit.cancelButton')} onPress={onCancel} />
        </View>
      </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={discardOpen}
        title={t('listingEdit.unsavedTitle')}
        message={t('listingEdit.unsavedBody')}
        confirmLabel={t('listingEdit.unsavedDiscard')}
        destructive
        onCancel={() => {
          setDiscardOpen(false);
          pendingNavRef.current = null;
        }}
        onConfirm={() => {
          setDiscardOpen(false);
          leaveScreen();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
    padding: spacing.lg,
  },
  wrap: { padding: spacing.lg, paddingBottom: 48 },
  label: { color: colors.muted, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 10, marginBottom: spacing.sm },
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
});