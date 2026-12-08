import { getEffectiveApiBaseUrl } from './apiConfig';
import { apiFetchForm } from './apiClient';

export type MediaUploadResult = {
  id: string;
  url: string;
};

export async function uploadMedia(localUri: string): Promise<MediaUploadResult> {
  const form = new FormData();
  const name = localUri.split('/').pop()?.split('?')[0] ?? 'photo.jpg';
  const lower = name.toLowerCase();
  const type = lower.endsWith('.png')
    ? 'image/png'
    : lower.endsWith('.webp')
      ? 'image/webp'
      : 'image/jpeg';

  form.append('file', {
    uri: localUri,
    name,
    type,
  } as unknown as Blob);

  return apiFetchForm<MediaUploadResult>('/v1/media', form);
}

export function resolveMediaUrl(url: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const base = getEffectiveApiBaseUrl();
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}

export function isLocalMediaUri(uri: string): boolean {
  const u = uri.toLowerCase();
  return (
    u.startsWith('file://') ||
    u.startsWith('content://') ||
    u.startsWith('ph://') ||
    u.startsWith('assets-library://')
  );
}