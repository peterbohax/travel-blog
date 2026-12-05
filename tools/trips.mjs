// Builds src/data/trips.json from the travel app's data: finished stays only, grouped into country chapters.
// No dates are published, only order and length. Upcoming locations are never published.
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = process.env.TRAVEL_JSON || `${process.env.HOME}/Documents/Projects/Personal/travel-app/data/travel-app.json`;
const SKIP = /airport|orly|cdg|vecsés|expedition/i;
const d = JSON.parse(readFileSync(SRC, 'utf8'));
const today = new Date().toISOString().slice(0, 10);

const stays = d.stays
  .filter((s) => s.to <= today && !SKIP.test(s.city))
  .sort((a, b) => a.from.localeCompare(b.from));

// Night by night: a short trip overrides the long base it overlaps with.
const nights = new Map();
for (const s of stays) {
  for (let t = new Date(s.from); t < new Date(s.to); t.setUTCDate(t.getUTCDate() + 1)) {
    const k = t.toISOString().slice(0, 10);
    if (!nights.has(k) || nights.get(k).nights > s.nights) nights.set(k, s);
  }
}

const out = [];
for (const k of [...nights.keys()].sort()) {
  const s = nights.get(k);
  let c = out.at(-1);
  if (!c || c.cc !== s.cc) out.push((c = { cc: s.cc, days: 0, cities: [] }));
  c.days++;
  if (!c.cities.some((x) => x.name === s.city)) c.cities.push({ name: s.city, coords: d.coords[s.city] || null });
}
// One-night hops are dropped; the chapters around them join back up.
const chapters = [];
for (const c of out.filter((c) => c.days > 1)) {
  const prev = chapters.at(-1);
  if (prev?.cc !== c.cc) { chapters.push(c); continue; }
  prev.days += c.days;
  for (const x of c.cities) if (!prev.cities.some((y) => y.name === x.name)) prev.cities.push(x);
}
writeFileSync(new URL('../src/data/trips.json', import.meta.url), JSON.stringify(chapters, null, 2) + '\n');
console.log(`${chapters.length} chapters`);
