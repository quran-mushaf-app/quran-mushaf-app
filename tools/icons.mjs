import puppeteer from 'puppeteer-core';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'assets-public/icons');
await mkdir(outDir, { recursive: true });

const glyph = (scale) => `
    <g transform="translate(256 256) scale(${scale}) translate(-256 -256)" fill="none" stroke="#d7b866" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">
        <path d="M256 176c-32-24-76-32-116-27v186c40-5 84 3 116 27 32-24 76-32 116-27V149c-40-5-84 3-116 27z" />
        <path d="M256 176v186" />
    </g>
    <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
        <circle cx="256" cy="104" r="13" fill="#d7b866" />
        <circle cx="256" cy="408" r="13" fill="#d7b866" />
    </g>`;

const svg = ({ rounded, scale }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
    <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#111a2b" />
            <stop offset="1" stop-color="#0a0d13" />
        </linearGradient>
    </defs>
    <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="url(#bg)" />
    <rect x="${rounded ? 26 : 0}" y="${rounded ? 26 : 0}" width="${rounded ? 460 : 512}" height="${rounded ? 460 : 512}" rx="${rounded ? 92 : 0}" fill="none" stroke="#d7b866" stroke-width="${rounded ? 6 : 0}" opacity="0.5" />
    ${glyph(scale)}
</svg>`;

const jobs = [
    { file: 'icon-192.png', size: 192, rounded: true, scale: 1 },
    { file: 'icon-512.png', size: 512, rounded: true, scale: 1 },
    { file: 'icon-maskable-512.png', size: 512, rounded: false, scale: 0.74 },
    { file: 'apple-touch-icon-180.png', size: 180, rounded: false, scale: 0.86 },
    { file: 'favicon-64.png', size: 64, rounded: true, scale: 1 },
];

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
for (const job of jobs) {
    await page.setViewport({ width: job.size, height: job.size, deviceScaleFactor: 1 });
    const markup = svg(job);
    await page.setContent(`<html><body style="margin:0;background:transparent">${markup}</body></html>`, { waitUntil: 'load' });
    await page.screenshot({ path: path.join(outDir, job.file), omitBackground: false, clip: { x: 0, y: 0, width: job.size, height: job.size } });
    console.log('wrote', job.file);
}
await writeFile(path.join(outDir, 'icon.svg'), svg({ rounded: true, scale: 1 }));
await browser.close();
