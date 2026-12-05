// Builds src/data/trips.json from the travel app's data: every stop in order, with arrival date and nights.
// Stops start on or before today; future plans are never published.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const SRC = process.env.TRAVEL_JSON || `${process.env.HOME}/Documents/Projects/Personal/travel-app/data/travel-app.json`;
// Cloudflare's builder has no travel-app data: keep the committed trips.json there.
if (!existsSync(SRC)) {
  console.log('travel data not found, keeping src/data/trips.json');
  process.exit(0);
}
const d = JSON.parse(readFileSync(SRC, 'utf8'));
const today = new Date().toISOString().slice(0, 10);
const START = '2026-10-02'; // the trip starts here: leaving Europe for Asia

// Night by night: a short trip overrides the long base it overlaps with, so returning to a base shows as a new arrival.
const nights = new Map();
for (const s of d.stays.filter((s) => s.from <= today && s.to > START)) {
  for (let t = new Date(s.from < START ? START : s.from); t < new Date(s.to) && t.toISOString().slice(0, 10) < today; t.setUTCDate(t.getUTCDate() + 1)) {
    const k = t.toISOString().slice(0, 10);
    if (!nights.has(k) || nights.get(k).nights > s.nights) nights.set(k, s);
  }
}

const stops = [];
let prevDay = null;
for (const k of [...nights.keys()].sort()) {
  const s = nights.get(k);
  const last = stops.at(-1);
  const contiguous = prevDay && (new Date(k) - new Date(prevDay)) / 864e5 === 1;
  if (last && last.city === s.city && contiguous) last.nights++;
  else stops.push({ city: s.city, cc: s.cc, from: k, nights: 1, coords: d.coords[s.city] || null });
  prevDay = k;
}

// A short hop (≤2 nights) away from a base doesn't split the base: the base stays one stop, the hop is listed on its own.
for (let i = 1; i < stops.length - 1; i++) {
  const [a, hop, b] = [stops[i - 1], stops[i], stops[i + 1]];
  if (a.city === b.city && hop.nights <= 2) {
    a.nights += hop.nights + b.nights;
    stops.splice(i + 1, 1);
  }
}

// The stop that runs past today is where I am now.
const current = d.stays.find((s) => s.from <= today && s.to > today && s.city === stops.at(-1)?.city);
if (current) stops.at(-1).now = true;

writeFileSync(new URL('../src/data/trips.json', import.meta.url), JSON.stringify(stops, null, 2) + '\n');
console.log(`${stops.length} stops`);

// Keep the editor's place list in sync with the stops.
import { readdirSync } from 'node:fs';
const pub = new URL('../public/', import.meta.url);
const dir = readdirSync(pub).find((d) => d.startsWith('e-'));
if (dir) {
  const cfg = new URL(`${dir}/config.yml`, pub);
  const day = JSON.parse(readFileSync(new URL('../src/data/daytrips.json', import.meta.url), 'utf8'));
  const places = [...new Set([...stops, ...day].sort((a, b) => a.from.localeCompare(b.from)).map((s) => s.city))];
  writeFileSync(cfg, readFileSync(cfg, 'utf8').replace(/(name: place,.*?options: )\[[^\]]*\]/, `$1${JSON.stringify(places)}`));
}
