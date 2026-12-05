// Pulls phone photos into a story: resized, rotated, all metadata (GPS too) stripped.
//   npm run photos -- <slug>            → picks photos from the phone backup on the NAS (synced to the Mac by Synology Drive)
//                                          taken during the story's stays, within 60 km of its places
//   npm run photos -- <slug> <folder>   → takes every photo in a folder instead
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, parse } from 'node:path';
import exifr from 'exifr';
import sharp from 'sharp';

const BACKUP = process.env.PHOTO_SOURCE || `${process.env.HOME}/Movies/TV/PhoneBackup`;
const TRAVEL = process.env.TRAVEL_JSON || `${process.env.HOME}/Documents/Projects/Personal/travel-app/data/travel-app.json`;
const MAX = 60;
const IMG = /\.(jpe?g|heic|heif|png|webp|tiff?)$/i;

const [slug, folder] = process.argv.slice(2);
if (!slug) throw new Error('usage: npm run photos -- <slug> [folder]');
const story = new URL(`../src/content/posts/${slug}/`, import.meta.url).pathname;
if (!existsSync(story)) throw new Error(`no story folder: src/content/posts/${slug}`);
const dest = join(story, 'photos');

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return f.startsWith('.') ? [] : statSync(p).isDirectory() ? walk(p) : IMG.test(f) ? [p] : [];
});

const km = ([a, b], [c, d]) => {
  const r = Math.PI / 180, x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

let files;
if (folder) files = walk(folder);
else {
  if (!existsSync(BACKUP)) throw new Error(`phone backup not found at ${BACKUP}`);
  const places = [...readFileSync(join(story, 'index.en.md'), 'utf8').matchAll(/places: \[(.*)\]/g)][0][1].split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
  const travel = JSON.parse(readFileSync(TRAVEL, 'utf8'));
  const stays = travel.stays.filter((s) => places.includes(s.city));
  const spots = places.map((p) => travel.coords[p]).filter(Boolean);
  files = [];
  for (const f of walk(BACKUP)) {
    const meta = await exifr.parse(f, { pick: ['DateTimeOriginal', 'latitude', 'longitude'] }).catch(() => null);
    const day = meta?.DateTimeOriginal?.toISOString().slice(0, 10);
    if (!day || !stays.some((s) => day >= s.from && day <= s.to)) continue;
    if (meta.latitude != null && spots.length && !spots.some((c) => km(c, [meta.latitude, meta.longitude]) < 60)) continue;
    files.push(f);
  }
  files = files.sort().filter((_, i, a) => a.length <= MAX || i % Math.ceil(a.length / MAX) === 0);
}

mkdirSync(dest, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'blog-photos-'));
let added = 0;
for (const f of files) {
  const out = join(dest, `${parse(f).name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`);
  if (existsSync(out)) continue;
  let input = f;
  if (/\.hei[cf]$/i.test(f)) {
    // sharp's prebuilt binaries can't read iPhone HEIC; macOS sips can
    input = join(tmp, `${parse(f).name}.jpg`);
    execFileSync('sips', ['-s', 'format', 'jpeg', f, '--out', input], { stdio: 'ignore' });
  }
  await sharp(input).rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(out);
  added++;
}
rmSync(tmp, { recursive: true });
console.log(`${added} new photos in ${slug} (${files.length - added} already there). Delete the ones you don't want from src/content/posts/${slug}/photos/.`);
