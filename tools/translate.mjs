#!/usr/bin/env node
// Fills the missing language of a story with the local Qwen model (LM Studio).
//   npm run translate -- <slug>      → translates whichever of en.md / hu.md you edited last into the other one
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';

spawn(`${process.env.HOME}/.claude/bin/battery-guard.sh`, [String(process.pid)], { stdio: 'ignore', detached: true }).unref();

const slug = process.argv[2];
if (!slug) throw new Error('usage: npm run translate -- <slug>');
const dir = new URL(`../src/content/posts/${slug}/`, import.meta.url).pathname;
const [from, to] = statSync(dir + 'index.en.md').mtimeMs >= statSync(dir + 'index.hu.md').mtimeMs ? ['en', 'hu'] : ['hu', 'en'];
const names = { en: 'English', hu: 'Hungarian' };
const MODEL = process.env.LMS_MODEL || 'qwen/qwen3.8-27b';

try { execFileSync(`${process.env.HOME}/.lmstudio/bin/lms`, ['load', MODEL, '-y'], { stdio: 'ignore' }); } catch {}

const res = await fetch('http://localhost:1235/v1/chat/completions', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    model: MODEL,
    temperature: 0.3,
    chat_template_kwargs: { enable_thinking: false },
    messages: [
      { role: 'system', content: `Translate this Markdown travel blog post from ${names[from]} to ${names[to]}. Keep the YAML front matter keys, numbers, country code, place names and Markdown structure unchanged; translate only the title, summary and body text. Keep the author's casual, personal voice. Output only the translated file.` },
      { role: 'user', content: readFileSync(dir + `index.${from}.md`, 'utf8') },
    ],
  }),
});
if (!res.ok) throw new Error(`LM Studio: ${res.status} ${await res.text()}`);
const text = (await res.json()).choices[0].message.content.replace(/^```\w*\n|\n```\s*$/g, '').trim();
writeFileSync(dir + `index.${to}.md`, text + '\n');
console.log(`${from}.md → ${to}.md`);
