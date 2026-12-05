# Travel blog (EN / HU)

Static Astro site on Cloudflare Pages (free: unlimited static traffic, no Workers, no cron).

## Writing a story
1. Edit `src/content/posts/<story>/en.md` **or** `hu.md` (a few lines are enough).
2. `npm run translate -- <story>` fills the other language with local Qwen (LM Studio).
3. Set `draft: false` in both files to publish it.

New story = copy an existing folder, change the front matter.

## Photos from the phone
Phone → NAS (DS920+) → Mac → blog:
1. One-time setup on the phone: in the **Synology Drive** app, turn on Photo Backup with the destination `My Drive/PhoneBackup`.
2. Synology Drive Client on the Mac syncs My Drive to `~/Movies/TV`, so the backup shows up in `~/Movies/TV/PhoneBackup`.
3. `npm run photos -- <story>` picks the photos taken during that story's stays, within 60 km of its places (60 photos max). Delete the ones you don't want.

Photos get resized to 2400px and rotated; all metadata, GPS included, is stripped. HEIC files are converted. The first photo becomes the cover unless `cover:` is set.

## Route
`src/data/trips.json` is regenerated on every build from the travel app's data. It includes finished stays only, with no dates and no upcoming locations.

## Publish
`npm run deploy`: builds and uploads to Cloudflare Pages.
