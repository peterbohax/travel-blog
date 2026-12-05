// Fills in the missing language of every post (English ↔ Hungarian) with the local model in LM Studio.
//   npm run translate
// Only the text is translated; the other fields are already shared between the two languages.
import { execFileSync, spawn } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';

spawn(`${homedir()}/.claude/bin/battery-guard.sh`, [String(process.pid)], { stdio: 'ignore', detached: true }).unref();

const MODEL = execFileSync(`${homedir()}/.claude/bin/localmodel`, ['fast'], { encoding: 'utf8' }).trim();
try { execFileSync(`${homedir()}/.lmstudio/bin/lms`, ['load', MODEL, '-y'], { stdio: 'ignore' }); } catch {}

const dir = new URL('../src/content/posts/', import.meta.url).pathname;
const names = { en: 'English', hu: 'Hungarian' };
const split = (s) => { const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(s); return { head: m[1], body: m[2].trim() }; };

async function translate(text, from, to) {
  const res = await fetch('http://localhost:1235/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      chat_template_kwargs: { enable_thinking: false },
      messages: [
        { role: 'system', content: `Translate this travel blog text from ${names[from]} to ${names[to]}. Keep the author's casual, personal voice, the Markdown formatting and place names. Output only the translation.` },
        { role: 'user', content: text },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LM Studio: ${res.status} ${await res.text()}`);
  return (await res.json()).choices[0].message.content.trim();
}

let done = 0;
for (const slug of readdirSync(dir)) {
  const files = { en: `${dir}${slug}/index.en.md`, hu: `${dir}${slug}/index.hu.md` };
  let posts;
  try { posts = { en: split(readFileSync(files.en, 'utf8')), hu: split(readFileSync(files.hu, 'utf8')) }; } catch { continue; }
  for (const [from, to] of [['hu', 'en'], ['en', 'hu']]) {
    if (posts[from].body && !posts[to].body) {
      const out = await translate(posts[from].body, from, to);
      writeFileSync(files[to], `---\n${posts[to].head}\n---\n\n${out}\n`);
      console.log(`${slug}: ${from} → ${to}`);
      done++;
    }
  }
}
console.log(`${done} translated`);
