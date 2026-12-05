import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One folder per story: en.md, hu.md and a photos/ folder filled by `npm run photos`.
const posts = defineCollection({
  loader: glob({ pattern: '*/{en,hu}.md', base: './src/content/posts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      date: z.coerce.date(),
      country: z.string().length(2),
      places: z.array(z.string()).default([]),
      cover: image().optional(),
      coverCredit: z.object({ text: z.string(), url: z.string().url() }).optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { posts };
