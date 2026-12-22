// يحوّل docs/guide.html إلى PDF (يحتاج Google Chrome مثبّتًا).
import puppeteer from 'puppeteer-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const p = await b.newPage();
await p.goto(`file://${root}/docs/guide.html`, { waitUntil: 'networkidle0', timeout: 60000 });
await p.pdf({ path: path.join(root, 'quran-app-guide.pdf'), format: 'A4', printBackground: true, margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' } });
await b.close();
console.log('wrote quran-app-guide.pdf');
