import { z } from 'zod';

const text = z.string().trim().min(1);
export const profileSchema = z.object({
  name: text,
  city: text,
  bookingEmail: z.email().optional(),
  measurements: z.object({
    height: text,
    bust: text,
    waist: text,
    hips: text,
    shoe: text,
    hair: text,
    eyes: text,
  }),
  showMeasurements: z.boolean(),
  bio: text,
  socials: z.array(
    z.object({
      label: text,
      url: z.url().refine((value) => value.startsWith('https://')),
    }),
  ),
});
export const imageSchema = z.object({
  id: text,
  src: z.string().regex(/^\/images\/[a-z0-9-]+\.(webp|png|jpg)$/),
  alt: text,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  minimumLongEdge: z.number().int().positive().default(1440),
  allowSquareSource: z.boolean().default(false),
  source: z
    .string()
    .regex(/^assests\/[^/]+\.(png|jpe?g|webp)$/i)
    .optional(),
  focalPoint: z
    .object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) })
    .default({ x: 50, y: 20 }),
  category: z.enum(['fashion', 'commercial']),
  shootTitle: text,
  photographer: text,
  year: text,
  featured: z.boolean(),
  reelPosterId: text.optional(),
  media: z
    .array(
      z.discriminatedUnion('type', [
        z.object({ type: z.literal('image'), imageId: text }),
        z.object({
          type: z.literal('instagram'),
          url: z
            .string()
            .regex(/^https:\/\/www\.instagram\.com\/reel\/[A-Za-z0-9_-]+\/$/),
        }),
      ]),
    )
    .min(1)
    .optional(),
});
export const clientSchema = z.object({ name: text });

const pageCopy = z.object({
  title: text,
  description: text,
  heading: text,
  lead: text,
  kicker: text,
});
export const siteSchema = z.object({
  entry: z.object({
    description: text,
    commercialLead: text,
    fashionLead: text,
  }),
  commercial: pageCopy,
  fashion: pageCopy.omit({ lead: true }),
  compCard: pageCopy,
  contact: pageCopy,
  notFound: pageCopy,
});
