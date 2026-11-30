import * as FileSystem from 'expo-file-system/legacy';

/** Kamera/galeri URI'sini uygulama belgelerine kopyalar (offline taslak için kalıcı). */
export async function persistPhoto(uri: string): Promise<string> {
  const base = FileSystem.documentDirectory;
  if (!base) return uri;

  const dir = `${base}listing-photos/`;
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
  const ext = uri.split('.').pop()?.split('?')[0] || 'jpg';
  const dest = `${dir}${Date.now().toString(36)}.${ext}`;
  await FileSystem.copyAsync({ from: uri, to: dest });
  return dest;
}
