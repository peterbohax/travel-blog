import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One folder per post: index.en.md, index.hu.md and its images (layout used by the /admin editor).
const posts = defineCollection({
  loader: glob({ pattern: '*/index.{en,hu}.md', base: './src/content/posts', generateId: ({ entry }) => entry.replace(/\/index\.(en|hu)\.md$/, '/$1') }),
  schema: ({ image }) =>
    z.object({
      title: z.string().optional(),
      date: z.coerce.date(),
      place: z.string(),
      media: z.array(z.string()).default([]), // /media/… files picked in the editor (NAS photos and videos)
      cover: image().optional(),
      coverCredit: z.object({ text: z.string(), url: z.string().url() }).optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { posts };
