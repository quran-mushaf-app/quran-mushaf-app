import { readFile } from 'node:fs/promises';
const file = process.argv[2];
const qcf = JSON.parse(await readFile(file, 'utf8'));
const pages = JSON.parse(await readFile('/downloads/quran-pwa/src/data/pages.json', 'utf8'));
const counts = JSON.parse(await readFile('/downloads/quran-pwa/src/data/counts.json', 'utf8').catch(() => 'null'));

const key = (k) => { const [s, a] = k.split(':').map(Number); return s * 1000 + a; };

const bad = [];
const seen = [];
let words = 0;
for (let p = 1; p <= 604; p += 1) {
  const lines = qcf[String(p)] ?? {};
  const order = [];
  for (const line of Object.keys(lines).sort((a, b) => Number(a) - Number(b))) {
    for (const w of lines[line]) {
      if (!w.e) words += 1;
      if (order[order.length - 1] !== w.k) order.push(w.k);
    }
  }
  const seq = order.filter((k) => k);
  for (let i = 1; i < seq.length; i += 1) {
    if (key(seq[i]) < key(seq[i - 1])) { bad.push({ page: p, at: i, prev: seq[i - 1], cur: seq[i] }); break; }
  }
  const page = pages[String(p)];
  if (page && seq.length) {
    const first = key(page.v), last = key(page.e);
    if (key(seq[0]) !== first || key(seq[seq.length - 1]) !== last) {
      bad.push({ page: p, range: [seq[0], seq[seq.length - 1]], expected: [page.v, page.e] });
    }
  }
  seen.push(...seq);
}
// global sequence
const global = [];
for (const k of seen) if (global[global.length - 1] !== k) global.push(k);
const expected = [];
for (let s = 1; s <= 114; s += 1) {
  const n = counts ? counts[s - 1] : null;
  const max = n ?? (JSON.parse(await readFile('/downloads/quran-pwa/src/data/quran.json', 'utf8')).surahs[s - 1].count);
  for (let a = 1; a <= max; a += 1) expected.push(`${s}:${a}`);
}
const missing = expected.filter((k) => !global.includes(k));
const extra = global.filter((k) => !expected.includes(k));
const orderOk = global.length === expected.length && global.every((k, i) => k === expected[i]);
console.log(JSON.stringify({ file, badPages: bad.length, sample: bad.slice(0, 6), verses: global.length, expected: expected.length, orderOk, missing: missing.slice(0, 5), extra: extra.slice(0, 5), words }, null, 1));
