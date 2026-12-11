// Scores how well the reel reader (lib/extract.js) reads the stand-in reels in eval/cases.js.
// Run: node --env-file=.env eval/run.js [model ...]   (default: the model extract.js uses)
// It calls Gemini once per case and model, so it spends free-tier quota. Screens are rendered once with Chrome.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CASES } from './cases.js';
import { extract } from '../lib/extract.js';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const SHOTS = join(HERE, 'shots');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

function render(c) {
  const file = join(SHOTS, `${c.id}.png`);
  if (existsSync(file)) return file;
  mkdirSync(SHOTS, { recursive: true });
  const url = `${pathToFileURL(join(HERE, 'reel.html')).href}?${new URLSearchParams(c.screen)}`;
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=412,915', '--virtual-time-budget=8000',
    `--user-data-dir=${join(tmpdir(), 'sts-eval-chrome')}`, `--screenshot=${file}`, url], { stdio: 'ignore' });
  return file;
}

const SAME = { biriyani: 'biryani', briyani: 'biryani', biriani: 'biryani', kabab: 'kebab', kabob: 'kebab', momos: 'momo', rolls: 'roll',
  bengaluru: 'bangalore', calcutta: 'kolkata', bombay: 'mumbai', puchka: 'phuchka', lays: 'lay', coke: 'cola' };
// One form per word: spelling variants and plurals ("eggs", "momos") count as the same word.
const one = (w) => SAME[w] ?? (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const words = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '')
  .split(/[^a-z0-9]+/).filter(Boolean).map(one);
const hasAll = (have, need) => need.every((w) => have.includes(one(w)));
const FILLER = new Set(['the', 'restaurant', 'hotel', 'cafe', 'and', 'since']);
const sameName = (a, b) => {
  const [x, y] = [words(a).filter((w) => !FILLER.has(w)), words(b).filter((w) => !FILLER.has(w))];
  return x.length > 0 && y.length > 0 && (x.every((w) => y.includes(w)) || y.every((w) => x.includes(w)));
};

// Points for one reading against what the case wants; extra foods or products the screen doesn't show cost a point each.
function score(got, want) {
  let pts = 0, max = 0;
  const notes = [];
  const foods = [...(got.foods ?? [])];
  for (const w of want.foods ?? []) {
    max += 2 + (w.city ? 1 : 0);
    const i = foods.findIndex((f) => w.dish.some((alt) => hasAll(words(`${f.dish} ${f.dish_search}`), alt)));
    if (i < 0) { notes.push(`missed ${w.dish[0].join(' ')}`); continue; }
    const f = foods.splice(i, 1)[0];
    pts += 1;
    const restOk = w.restaurant === null ? !f.restaurant : sameName(f.restaurant, w.restaurant);
    if (restOk) pts += 1; else notes.push(`restaurant "${f.restaurant}" (want ${w.restaurant})`);
    if (w.city) { if (words(f.city).join(' ').includes(words(w.city).join(' '))) pts += 1; else notes.push(`city "${f.city}" (want ${w.city})`); }
  }
  const products = [...(got.products ?? [])];
  for (const alts of want.products ?? []) {
    max += 1;
    const i = products.findIndex((p) => alts.some((alt) => hasAll(words(`${p.name} ${p.search}`), alt)));
    if (i < 0) { notes.push(`missed product ${alts[0].join(' ')}`); continue; }
    products.splice(i, 1);
    pts += 1;
  }
  if (!(want.foods?.length) && !(want.products?.length)) max += 1, pts += foods.length + products.length === 0 ? 1 : 0;
  for (const f of foods) { pts -= 1; notes.push(`extra dish "${f.dish}"`); }
  for (const p of products) { pts -= 1; notes.push(`extra product "${p.name}"`); }
  return { pts: Math.max(pts, 0), max, notes };
}

const models = process.argv.slice(2);
for (const model of models.length ? models : [undefined]) {
  if (model) process.env.GEMINI_MODEL = model;
  let pts = 0, max = 0;
  const times = [];
  console.log(`\n== ${model ?? 'default model'} ==`);
  for (const c of CASES) {
    const image = { media_type: 'image/png', data: readFileSync(render(c)).toString('base64') };
    const link = `https://www.instagram.com/reel/EVAL${c.id}/`;
    const t = Date.now();
    let got;
    try {
      got = await extract({ texts: [`Text that came with the share:\n${link}`, `Shared link: ${link}`], images: [image] });
    } catch (e) {
      got = { foods: [], products: [], error: e.message };
    }
    times.push(Date.now() - t);
    const s = score(got, c.want);
    pts += s.pts;
    max += s.max;
    console.log(`${c.id.padEnd(15)} ${String(s.pts).padStart(2)}/${s.max}  ${String(times.at(-1)).padStart(5)} ms  ${got.error ?? s.notes.join('; ')}`);
  }
  times.sort((a, b) => a - b);
  console.log(`score ${pts}/${max} = ${Math.round((100 * pts) / max)}%   median ${times[times.length >> 1]} ms, slowest ${times.at(-1)} ms`);
}
