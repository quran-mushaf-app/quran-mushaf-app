import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.resolve(process.env.OUT_DIR ?? path.join(root, 'dist'));
const base = process.env.BASE_PATH ?? '/quran/';
const baseWithSlash = base.endsWith('/') ? base : `${base}/`;

const skip = new Set(['sw.js']);
const skipExt = new Set(['.map']);

async function walk(dir, prefix = '') {
    const entries = await readdir(dir, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
            if (entry.name === '.git' || entry.name === 'node_modules') continue;
            files.push(...(await walk(path.join(dir, entry.name), rel)));
        } else if (
            !skip.has(rel) &&
            !skipExt.has(path.extname(entry.name)) &&
            !rel.startsWith('fonts/qcf/') &&
            // بيانات الصفحات بتتحفظ عند أول فتح لكل صفحة، مش كلها وقت التثبيت.
            !rel.startsWith('qcf/') &&
            // حزمة الاحتياطي (بيانات الصفحات كاملة) بتتحمّل بس لو الملفات مش متاحة.
            !/assets\/qcf-[^/]*\.js$/.test(rel)
        ) {
            files.push(rel);
        }
    }
    return files;
}

const files = (await walk(dist)).sort();
const hash = createHash('sha1');
let bytes = 0;
for (const rel of files) {
    const info = await stat(path.join(dist, rel));
    bytes += info.size;
    hash.update(`${rel}:${info.size}`);
}
const version = hash.digest('hex').slice(0, 12);

const template = await readFile(path.join(root, 'tools/sw-template.js'), 'utf8');
const precache = files.map((rel) => `${baseWithSlash}${rel}`);
const sw = template
    .replace("'__VERSION__'", JSON.stringify(version))
    .replace("'__BASE__'", JSON.stringify(baseWithSlash))
    .replace('__PRECACHE__', JSON.stringify(precache, null, 4));

await writeFile(path.join(dist, 'sw.js'), sw);
console.log(`sw.js written: version ${version}, ${files.length} files precached, ${(bytes / 1048576).toFixed(1)} MiB`);
