// يقسّم src/data/qcf.json إلى ملف صفحة لكل صفحة في public/qcf/pN.json
// السبب: تحليل ٢.٨ ميجا JSON عند فتح التطبيق كان بيأخّر أول صفحة على الأجهزة الضعيفة.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src/data/qcf.json');
const out = path.join(root, 'public/qcf');

const all = JSON.parse(await readFile(src, 'utf8'));
const pages = Object.keys(all).map(Number).sort((a, b) => a - b);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

let bytes = 0;
for (const page of pages) {
    const text = JSON.stringify(all[String(page)]);
    bytes += text.length;
    await writeFile(path.join(out, `p${page}.json`), text);
}
console.log(`split-qcf: ${pages.length} page files, ${(bytes / 1048576).toFixed(2)} MiB total`);
