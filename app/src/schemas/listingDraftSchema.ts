import { z } from 'zod';

export const listingDraftSchema = z.object({
  type: z.enum(['need', 'offer']),
  title: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().min(1, 'titleRequired').max(120)),
  description: z.string().max(2000),
});

export type ListingDraftFormValues = z.infer<typeof listingDraftSchema>;

export const listingEditSchema = listingDraftSchema.pick({ title: true, description: true });

export type ListingEditFormValues = z.infer<typeof listingEditSchema>;