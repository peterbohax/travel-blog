import { getCollection } from 'astro:content';
import type { Lang } from './i18n/ui';

export const slugOf = (id: string) => id.split('/')[0];

// Drafts show while writing (npm run dev) and never in the published site.
export async function posts(lang: Lang) {
  const all = await getCollection('posts', (p) => p.id.endsWith(`/${lang}`) && (import.meta.env.DEV || !p.data.draft));
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const photoFiles = import.meta.glob<{ default: ImageMetadata }>('/src/content/posts/*/photos/*.{jpg,jpeg,png,webp}', { eager: true });

export const photosOf = (slug: string) =>
  Object.entries(photoFiles)
    .filter(([path]) => path.split('/')[4] === slug)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, mod]) => mod.default);
