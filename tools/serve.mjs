import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.env.DIST ?? '/downloads/quran-pwa/dist');
const base = (process.env.BASE_PATH ?? '/quran/').replace(/\/$/, '');
const port = Number(process.env.PORT ?? 8099);

const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.ico': 'image/x-icon',
    '.map': 'application/json',
};

http.createServer(async (req, res) => {
    let url = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (!url.startsWith(`${base}/`) && url !== base) {
        res.writeHead(404);
        res.end('not found');
        return;
    }
    url = url.slice(base.length) || '/';
    if (url === '/' || url.endsWith('/')) url += 'index.html';
    const file = path.join(root, url);
    try {
        const info = await stat(file);
        if (!info.isFile()) throw new Error('not a file');
        const body = await readFile(file);
        res.writeHead(200, {
            'content-type': types[path.extname(file)] ?? 'application/octet-stream',
            'cache-control': 'no-cache',
        });
        res.end(body);
    } catch {
        res.writeHead(404);
        res.end('not found');
    }
}).listen(port, () => console.log(`serving ${root} at http://localhost:${port}${base}/`));
