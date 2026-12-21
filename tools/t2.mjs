import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 375, height: 812 });
const fails = [];
p.on('requestfailed', r => fails.push(r.url().slice(0,80)));
await p.goto('http://localhost:8098/quran-mushaf-app/#/surah/1/1', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise(r => setTimeout(r, 5000));
const out = await p.evaluate(() => ({
  tafsir: (document.querySelector('.quran-tafsir')?.innerText || '').slice(0, 80),
  title: document.title,
}));
out.fails = fails.slice(0,4);
console.log(JSON.stringify(out, null, 1));
await b.close();
