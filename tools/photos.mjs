// Adds phone photos to a story: resized, rotated, all metadata (GPS too) stripped.
//   npm run photos -- <slug>            → exports the Apple Photos album named <slug> (iCloud-synced from the phone)
//   npm run photos -- <slug> <folder>   → takes every photo in a folder (e.g. the NAS share, mounted in Finder)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const [slug, folder] = process.argv.slice(2);
if (!slug) throw new Error('usage: npm run photos -- <slug> [folder]');
const dest = new URL(`../src/content/posts/${slug}/photos/`, import.meta.url).pathname;
if (!existsSync(dest)) throw new Error(`no story folder: src/content/posts/${slug}`);

let src = folder;
if (!src) {
  src = mkdtempSync(join(tmpdir(), 'blog-photos-'));
  execFileSync('osascript', ['-e', `tell application "Photos" to export (get media items of album "${slug}") to (POSIX file "${src}" as alias) without using originals`], { stdio: 'inherit' });
}

const files = readdirSync(src).filter((f) => /\.(jpe?g|heic|heif|png|webp|tiff?)$/i.test(f));
mkdirSync(dest, { recursive: true });
let added = 0;
for (const f of files) {
  const out = join(dest, `${parse(f).name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`);
  if (existsSync(out)) continue;
  await sharp(join(src, f)).rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(out);
  added++;
}
if (!folder) rmSync(src, { recursive: true });
console.log(`${added} new photos in ${slug} (${files.length - added} already there)`);
