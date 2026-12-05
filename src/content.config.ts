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
      order: z.number(),
      country: z.string().length(2),
      places: z.array(z.string()).default([]),
      cover: image().optional(),
      coverCredit: z.object({ text: z.string(), url: z.string().url() }).optional(),
      draft: z.boolean().default(false),
      storm: z
        .object({
          track: z.string(),
          flight: z.object({ from: z.tuple([z.number(), z.number()]), to: z.tuple([z.number(), z.number()]), label: z.string() }),
          highlight: z.string(),
          highlightLabel: z.string(),
          bounds: z.tuple([z.tuple([z.number(), z.number()]), z.tuple([z.number(), z.number()])]).optional(),
        })
        .optional(),
    }),
});

export const collections = { posts };
