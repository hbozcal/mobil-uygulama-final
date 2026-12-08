/**
 * Derin bağlantı ve paylaşım URL’leri.
 *
 * Uygulama şeması (app.json `scheme`): `komsukapisi`
 * İlan detay: `komsukapisi://ilan/{id}` — expo-router `app/ilan/[id].tsx`
 *
 * Web (yayıncılık öncesi yer tutucu): `https://komsukapisi.app/ilan/{id}`
 */

export const LISTING_WEB_ORIGIN = 'https://komsukapisi.app';

export function listingAppSchemeUrl(id: string): string {
  return `komsukapisi://ilan/${encodeURIComponent(id)}`;
}

export function listingWebUrl(id: string): string {
  return `${LISTING_WEB_ORIGIN}/ilan/${encodeURIComponent(id)}`;
}

export function buildListingShareMessage(item: {
  id: string;
  title: string;
  type: 'need' | 'offer';
}): string {
  const kind = item.type === 'need' ? 'İhtiyaç' : 'Teklif';
  const deep = listingAppSchemeUrl(item.id);
  const web = listingWebUrl(item.id);
  return `${kind}: ${item.title}\n\nKomşuKapısı’nda aç:\n${deep}\n${web}`;
}