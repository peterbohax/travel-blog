# Travel blog (EN / HU)

Static Astro site on Cloudflare Pages (free: unlimited static traffic, no Workers, no cron).

## Writing a story
1. Edit `src/content/posts/<story>/en.md` **or** `hu.md` (a few lines are enough).
2. `npm run translate -- <story>` fills the other language with local Qwen (LM Studio).
3. Set `draft: false` in both files to publish it.

New story = copy an existing folder, change the front matter.

## Photos from the phone
- **Default:** on the iPhone, add the photos to an album named after the story (e.g. `hanoi`). iCloud syncs it to the Mac. Then run `npm run photos -- hanoi`.
- **From the NAS:** sync the phone to the NAS (Synology Photos / QNAP Qfile / Immich auto-backup), mount the share in Finder, then run `npm run photos -- hanoi "/Volumes/<share>/<folder>"`.

Photos get resized to 2400px, rotated, and stripped of all metadata, GPS included. The first photo becomes the cover unless `cover:` is set.

## Route
`src/data/trips.json` is regenerated on every build from the travel app's data. It includes finished stays only, with no dates and no upcoming locations.

## Publish
`npm run deploy`: builds and uploads to Cloudflare Pages.
