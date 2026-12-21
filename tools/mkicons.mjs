import puppeteer from 'puppeteer-core';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const svg = await readFile('/downloads/quran-pwa/assets-public/icons/icon.svg', 'utf8');
const sizes = [ ['mipmap-mdpi',48], ['mipmap-hdpi',72], ['mipmap-xhdpi',96], ['mipmap-xxhdpi',144], ['mipmap-xxxhdpi',192] ];
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
for (const [dir, size] of sizes) {
  const out = `/downloads/android/quranapp/app/src/main/res/${dir}`;
  await mkdir(out, { recursive: true });
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0">${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body></html>`, { waitUntil: 'load' });
  await page.screenshot({ path: `${out}/ic_launcher.png`, clip: { x: 0, y: 0, width: size, height: size } });
}
await browser.close();
console.log('icons ok');
