import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import { reportSilent } from './reportError';

/**
 * JPEG’e yeniden kodlayarak EXIF (GPS vb.) şeridini kaldırır.
 * Manipülasyon başarısızsa orijinal URI döner (offline taslak bozulmasın).
 */
export async function stripExif(uri: string): Promise<string> {
  try {
    const result = await ImageManipulator.manipulateAsync(uri, [], {
      compress: 0.85,
      format: ImageManipulator.SaveFormat.JPEG,
    });
    return result.uri;
  } catch (e) {
    reportSilent(e, { where: 'photos.stripExif' });
    return uri;
  }
}

/** Kamera/galeri URI'sini EXIF’siz JPEG olarak uygulama belgelerine yazar. */
export async function persistPhoto(uri: string): Promise<string> {
  const clean = await stripExif(uri);
  const base = FileSystem.documentDirectory;
  if (!base) return clean;

  const dir = `${base}listing-photos/`;
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
  const dest = `${dir}${Date.now().toString(36)}.jpg`;
  await FileSystem.copyAsync({ from: clean, to: dest });
  return dest;
}
