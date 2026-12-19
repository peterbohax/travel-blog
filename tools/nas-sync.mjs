// Copies new phone photos/videos from the NAS backup straight into the GitHub repo's public/media (the editor's Assets).
// Nothing is kept on the Mac: files pass through a temp folder that is deleted at the end.
//   npm run nas-sync
// Reads the NAS through the DSM web session in Claude's dedicated Chrome tab (~/.claude/claude-chrome-tab-id),
// so no NAS password is stored anywhere. Photos → 2400px JPEG, videos → 1080p MP4; all metadata (GPS too) stripped.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const NAS = 'https://peterbohax920.quickconnect.to/';
const ROOT = '/home/Photos/MobileBackup/Xiaomi15/DCIM/Camera';
const SINCE = '2026-10-02'; // the trip's start
const REPO = 'peterbohax/travel-blog';
const GH = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim();
const gh = (path, init = {}) => fetch(`https://api.github.com/repos/${REPO}/${path}`, { ...init, headers: { Authorization: `Bearer ${GH}`, Accept: 'application/vnd.github+json', ...(init.headers || {}) } });
const CHUNK = 400_000; // base64 chars per transfer call
const MAX_VIDEO = 23 * 1024 * 1024; // under the Pages 25 MiB per-file limit

const [W, T] = readFileSync(join(homedir(), '.claude/claude-chrome-tab-id'), 'utf8').trim().split(/\s+/);
const tmp = mkdtempSync(join(tmpdir(), 'nas-sync-'));
const jsFile = join(tmp, 'run.js');
const tab = `(first tab of (first window whose id is ${W}) whose id is ${T})`;
const js = (code) => {
  writeFileSync(jsFile, code);
  return execFileSync('osascript', ['-e', `tell application "Google Chrome" to execute ${tab} javascript (read POSIX file "${jsFile}" as «class utf8»)`], { encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (code, ms = 120_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(1000)) {
    const v = js(code);
    if (v && v !== 'missing value' && v !== 'pending') return v;
  }
  throw new Error('timed out waiting for the NAS tab');
};

execFileSync('osascript', ['-e', `tell application "Google Chrome" to set URL of ${tab} to "${NAS}"`]);
await sleep(8000);

// Session token + recursive listing of the backup folder.
js(`window.__sync = 'pending'; (async () => {
  const tok = (await (await fetch('/webman/login.cgi')).json()).SynoToken;
  if (!tok) { window.__sync = 'ERR not logged in to the NAS'; return; }
  window.__tok = tok;
  const list = async (p) => {
    const r = await fetch('/webapi/entry.cgi?api=SYNO.FileStation.List&version=2&method=list&limit=5000&additional=%5B%22time%22%2C%22size%22%5D&folder_path=' + encodeURIComponent(p), { headers: { 'X-SYNO-TOKEN': tok } });
    const d = await r.json();
    if (!d.success) return [];
    let out = [];
    for (const f of d.data.files) out = out.concat(f.isdir ? await list(f.path) : [{ path: f.path, name: f.name, size: f.additional.size, mtime: f.additional.time.mtime }]);
    return out;
  };
  window.__sync = JSON.stringify(await list(${JSON.stringify(ROOT)}));
})(); 'started'`);
const listing = await until('window.__sync');
if (listing.startsWith('ERR')) throw new Error(listing);

// --photos skips videos (they take much longer to convert)
const MEDIA = process.argv.includes('--photos') ? /\.(jpe?g|heic|heif|png)$/i : /\.(jpe?g|heic|heif|png|mp4|mov)$/i;
const existing = await gh('contents/public/media?ref=main');
const have = new Set(existing.ok ? (await existing.json()).map((f) => parse(f.name).name) : []);
const outName = (f) => {
  const m = /(\d{4})(\d{2})(\d{2})_(\d{6})/.exec(f.name);
  const day = m ? `${m[1]}-${m[2]}-${m[3]}` : new Date(f.mtime * 1000).toISOString().slice(0, 10);
  return { day, base: `${day}-${parse(f.name).name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` };
};
const todo = JSON.parse(listing).filter((f) => MEDIA.test(f.name)).map((f) => ({ ...f, ...outName(f) })).filter((f) => f.day >= SINCE && !have.has(f.base));
console.log(`${todo.length} new files on the NAS`);
const OUT = join(tmp, 'out');
const uploaded = [];
mkdirSync(OUT, { recursive: true });

for (const f of todo) {
  // Download into the tab as base64, then pull it over in chunks.
  js(`window.__b64 = 'pending'; (async () => {
    const r = await fetch('/webapi/entry.cgi?api=SYNO.FileStation.Download&version=2&method=download&mode=download&path=' + encodeURIComponent(JSON.stringify([${JSON.stringify(f.path)}])), { headers: { 'X-SYNO-TOKEN': window.__tok } });
    const buf = new Uint8Array(await r.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    window.__b64 = btoa(s);
  })(); 'started'`);
  const len = Number(await until(`window.__b64 === 'pending' ? 'pending' : String(window.__b64.length)`, 600_000));
  let b64 = '';
  for (let i = 0; i < len; i += CHUNK) b64 += js(`window.__b64.slice(${i}, ${i + CHUNK})`);
  js(`window.__b64 = null; 'ok'`);
  const raw = join(tmp, f.name);
  writeFileSync(raw, Buffer.from(b64, 'base64'));

  if (/\.(mp4|mov)$/i.test(f.name)) {
    // Cloudflare Pages serves files up to 25 MiB: long clips get a lower bitrate (and 720p if needed) so every video fits.
    const out = join(OUT, `${f.base}.mp4`);
    const enc = (long, rate) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-map_metadata', '-1', '-vf', `scale='if(gt(iw,ih),min(${long},iw),-2)':'if(gt(iw,ih),-2,min(${long},ih))'`, '-c:v', 'libx264', ...(rate ? ['-b:v', `${rate}k`, '-maxrate', `${rate}k`, '-bufsize', `${rate * 2}k`] : ['-crf', '26']), '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out]);
    enc(1920);
    if (statSync(out).size > MAX_VIDEO) {
      const secs = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', raw], { encoding: 'utf8' }));
      const rate = Math.floor((MAX_VIDEO * 8) / 1000 / secs) - 110;
      enc(rate < 2500 ? 1280 : 1920, rate);
    }
  } else {
    let input = raw;
    if (/\.hei[cf]$/i.test(f.name)) {
      input = join(tmp, `${parse(f.name).name}.jpg`);
      execFileSync('sips', ['-s', 'format', 'jpeg', raw, '--out', input], { stdio: 'ignore' });
    }
    await sharp(input).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true, progressive: true }).toFile(join(OUT, `${f.base}.jpg`));
  }
  const file = readdirSync(OUT).find((x) => parse(x).name === f.base);
  // Upload as a blob now (so nothing piles up locally); one commit for the whole batch at the end = one site rebuild.
  const blob = await gh('git/blobs', { method: 'POST', body: JSON.stringify({ content: readFileSync(join(OUT, file)).toString('base64'), encoding: 'base64' }) });
  if (!blob.ok) throw new Error(`GitHub upload failed for ${file}: ${blob.status}`);
  uploaded.push({ path: `public/media/${file}`, mode: '100644', type: 'blob', sha: (await blob.json()).sha });
  rmSync(join(OUT, file));
  rmSync(raw);
  console.log(`  ${file}`);
  if (uploaded.length >= 15) await commitBatch();
}
// Commit what's uploaded so far (one commit = one site update); called every 15 files so a stop loses little.
async function commitBatch() {
  if (!uploaded.length) return;
  const head = await (await gh('git/ref/heads/main')).json();
  const base = await (await gh(`git/commits/${head.object.sha}`)).json();
  const tree = await (await gh('git/trees', { method: 'POST', body: JSON.stringify({ base_tree: base.tree.sha, tree: uploaded }) })).json();
  const commit = await (await gh('git/commits', { method: 'POST', body: JSON.stringify({ message: `Add ${uploaded.length} photos/videos from the NAS`, tree: tree.sha, parents: [head.object.sha] }) })).json();
  const upd = await gh('git/refs/heads/main', { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
  if (!upd.ok) throw new Error(`commit failed: ${upd.status}`);
  console.log(`committed ${uploaded.length} files`);
  uploaded.length = 0;
}
await commitBatch();
rmSync(tmp, { recursive: true });
execFileSync('osascript', ['-e', `tell application "Google Chrome" to set URL of ${tab} to "about:blank"`]);
