import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { t } from '../i18n';
import { persistPhoto } from '../lib/photos';
import { reportSilent } from '../lib/reportError';
import { useUiToastStore } from '../store/uiToastStore';

const LIBRARY_OPTS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.7,
  exif: false,
};

const CAMERA_OPTS: ImagePicker.ImagePickerOptions = {
  quality: 0.7,
  exif: false,
};

type UsePhotoPickerOptions = {
  onPhoto: (uri: string) => void;
};

export function usePhotoPicker({ onPhoto }: UsePhotoPickerOptions) {
  const toast = useUiToastStore((s) => s.show);
  const [busy, setBusy] = useState(false);

  const applyAsset = useCallback(
    async (result: ImagePicker.ImagePickerResult) => {
      if (result.canceled || !result.assets[0]?.uri) return;
      setBusy(true);
      try {
        onPhoto(await persistPhoto(result.assets[0].uri));
      } catch (e) {
        reportSilent(e, { where: 'usePhotoPicker.persist' });
        toast(t('photoPicker.persistFailed'));
      } finally {
        setBusy(false);
      }
    },
    [onPhoto, toast],
  );

  const pickFromGallery = useCallback(async () => {
    const gal = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!gal.granted) {
      toast(t('photoPicker.galleryDenied'));
      return;
    }
    await applyAsset(await ImagePicker.launchImageLibraryAsync(LIBRARY_OPTS));
  }, [applyAsset, toast]);

  const takePhoto = useCallback(async () => {
    const cam = await ImagePicker.requestCameraPermissionsAsync();
    if (!cam.granted) {
      toast(t('photoPicker.cameraFallbackGallery'));
      await pickFromGallery();
      return;
    }
    await applyAsset(await ImagePicker.launchCameraAsync(CAMERA_OPTS));
  }, [applyAsset, pickFromGallery, toast]);

  return { pickFromGallery, takePhoto, busy };
}