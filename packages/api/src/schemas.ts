import { normalizeStatus } from '@komsukapisi/core';
import { z } from 'zod';

/** API’den gelen durum (legacy `closed` dahil) → ListingStatus */
const listingStatusSchema = z
  .union([z.enum(['open', 'responded', 'completed', 'closed']), z.string()])
  .transform((s) => normalizeStatus(s));

export const listingSchema = z.object({
  id: z.string(),
  type: z.enum(['need', 'offer']),
  title: z.string(),
  description: z.string().default(''),
  status: listingStatusSchema,
  authorId: z.string(),
  authorName: z.string(),
  mahalleId: z.string(),
  imageUri: z.string().nullish(),
  createdAt: z.number(),
  updatedAt: z.number(),
  visibilityRadiusMeters: z.number().optional(),
  h3Index: z.string().optional(),
});

export const listingResponseSchema = z.object({
  id: z.string(),
  listingId: z.string(),
  fromUserId: z.string(),
  fromUserName: z.string(),
  message: z.string(),
  kind: z.enum(['reply', 'accept', 'complete']),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export const mahalleListingsPageSchema = z.object({
  items: z.array(listingSchema),
  total: z.number(),
  limit: z.number(),
  offset: z.number(),
});

/** Eski API dizi, yeni API sayfa nesnesi */
export const mahalleListingsResponseSchema = z.union([
  z.array(listingSchema),
  mahalleListingsPageSchema,
]);

export const createResponseResultSchema = z.object({
  response: listingResponseSchema,
  listing: listingSchema,
});

export const neighborhoodSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string().optional().default(''),
  district: z.string().optional().default('Merkez'),
  lat: z.number().optional(),
  lng: z.number().optional(),
  h3Index: z.string().optional(),
});

export const apiSessionSchema = z.object({
  uid: z.string(),
  displayName: z.string(),
  mahalleId: z.string().nullable(),
  token: z.string().optional(),
  displayNameSet: z.boolean().optional(),
  mahalleVerified: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  browseRadiusMeters: z.number().optional(),
  radiusTier: z.union([z.literal(1), z.literal(2)]).optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  h3Index: z.string().optional(),
  email: z.string().optional(),
  emailVerified: z.boolean().optional(),
  /** İstemci kalıcı yazmaz; şema geriye dönük uyumluluk için opsiyonel */
  phonePrivate: z.string().optional(),
  phoneVerified: z.boolean().optional(),
  updatedAt: z.number().optional(),
});

export const verifyNeighborhoodSchema = z.object({
  ok: z.boolean(),
  mahalleId: z.string(),
  session: apiSessionSchema.optional(),
});

export const mediaUploadSchema = z.object({
  id: z.string(),
  url: z.string(),
});

export const blockEntrySchema = z.object({
  blockedUid: z.string(),
  createdAt: z.number(),
});

export const okSchema = z.object({ ok: z.boolean() });

export const reportSchema = z.object({
  id: z.string(),
  fromUid: z.string(),
  targetType: z.enum(['listing', 'response', 'user']),
  targetId: z.string(),
  reason: z.string(),
  mahalleId: z.string().optional(),
  createdAt: z.number(),
});

/**
 * Snapshot satırı: `withdrawn` açık ilana çevrilmez (istemci soft-delete).
 * Tip olarak ListingStatus + withdrawn string korunur; merge katmanı süzer.
 */
const snapshotListingSchema = listingSchema
  .omit({ status: true })
  .extend({ status: z.string() })
  .transform((row) => {
    if (row.status === 'withdrawn') {
      return { ...row, status: 'withdrawn' as ListingParsed['status'] };
    }
    return { ...row, status: normalizeStatus(row.status) };
  });

export const mahalleSnapshotSchema = z.object({
  mahalleId: z.string(),
  listings: z.array(snapshotListingSchema),
  responses: z.array(listingResponseSchema),
  revisedAt: z.number(),
});

/** DELETE / boş gövde */
export const emptyOkSchema = z.unknown().transform(() => undefined);

export const httpUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine((u) => /^https?:\/\//i.test(u), { message: 'URL http(s) olmalı' });

export type ListingParsed = z.infer<typeof listingSchema>;
export type ApiSessionParsed = z.infer<typeof apiSessionSchema>;
