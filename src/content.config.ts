import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  profileSchema,
  imageSchema,
  clientSchema,
  siteSchema,
} from './lib/content-schemas';

export const collections = {
  profile: defineCollection({
    loader: glob({ pattern: '*.json', base: './src/content/profile' }),
    schema: profileSchema,
  }),
  images: defineCollection({
    loader: glob({ pattern: '*.json', base: './src/content/images' }),
    schema: imageSchema,
  }),
  site: defineCollection({
    loader: glob({ pattern: '*.json', base: './src/content/site' }),
    schema: siteSchema,
  }),
  clients: defineCollection({
    loader: glob({ pattern: '*.json', base: './src/content/clients' }),
    schema: clientSchema,
  }),
};
