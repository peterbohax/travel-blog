import { getCollection } from 'astro:content';
import type { Lang } from './i18n/ui';
import stops from './data/trips.json';
import dayTrips from './data/daytrips.json';

export const slugOf = (id: string) => id.split('/')[0];

// Drafts show while writing (npm run dev) and never in the published site.
export async function posts(lang: Lang) {
  const all = await getCollection('posts', (p) => p.id.endsWith(`/${lang}`) && (import.meta.env.DEV || !p.data.draft));
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

// Country comes from the stop the post belongs to.
export const countryOf = (place: string) => [...stops, ...dayTrips].find((s) => s.city === place)?.cc ?? '';
export const isVideo = (src: string) => /\.(mp4|mov|webm)$/i.test(src);
