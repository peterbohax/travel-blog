# Travel blog (EN / HU)

Static Astro site on Cloudflare Pages (free: unlimited static traffic, no Workers, no cron).

## Writing a story
1. Edit `src/content/posts/<story>/en.md` **or** `hu.md` (a few lines are enough).
2. `npm run translate -- <story>` fills the other language with local Qwen (LM Studio).
3. Set `draft: false` in both files to publish it.

New story = copy an existing folder, change the front matter.

## Photos and videos
`npm run nas-sync` copies new phone photos and videos from the NAS into `public/media`.
You pick them by hand in the picker (`/e-4834e9297140d63f/pick/`): full-size photos, full videos. Nothing is picked automatically.

## Route
`src/data/trips.json` is regenerated on every build from the travel app's data. It includes finished stays only, with no dates and no upcoming locations.

## Publish
`npm run deploy`: builds and uploads to Cloudflare Pages.
