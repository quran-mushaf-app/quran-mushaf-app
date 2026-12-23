// يشيل من pages.json الحقول اللي مش مستخدمة (l = كلمات كل سطر، h = الحزب)
// ويسيب v/e/j بس. ٩٩٠ كيلو من ١٠٢٠ كانت في l وهي مش مقروءة في أي مكان.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'src/data/pages.json');
const raw = await readFile(file, 'utf8');
const before = Buffer.byteLength(raw);
const all = JSON.parse(raw);

const slim = {};
for (const [page, data] of Object.entries(all)) {
    slim[page] = { v: data.v, e: data.e, j: data.j };
}
const text = JSON.stringify(slim);
await writeFile(file, text);
console.log(`slim-pages: ${(before / 1024).toFixed(0)} KiB -> ${(Buffer.byteLength(text) / 1024).toFixed(0)} KiB`);
