// ينزّل خطوط صفحات المصحف الـ٦٠٤ إلى fonts-qcf/ (تُستخدم لبناء نسخة الأندرويد فقط، ولا تُرفع للمستودع).
import { mkdir, writeFile, stat } from 'node:fs/promises';
const dir = new URL('../fonts-qcf/', import.meta.url);
await mkdir(dir, { recursive: true });
const base = 'https://static.qurancdn.com/fonts/quran/hafs/v2/woff2';
let done = 0, failed = [];
const queue = Array.from({ length: 604 }, (_, i) => i + 1);
async function one(page) {
    const file = new URL(`p${page}.woff2`, dir);
    try { await stat(file); done += 1; return; } catch {}
    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            const res = await fetch(`${base}/p${page}.woff2`);
            if (!res.ok) throw new Error(String(res.status));
            const buf = Buffer.from(await res.arrayBuffer());
            if (buf.length < 2000) throw new Error('too small');
            await writeFile(file, buf);
            done += 1;
            return;
        } catch { if (attempt === 2) failed.push(page); }
    }
}
await Promise.all(Array.from({ length: 12 }, async () => { while (queue.length) await one(queue.shift()); }));
console.log('downloaded', done, 'failed', failed.length, failed.slice(0, 10));
