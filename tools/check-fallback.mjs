import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p2 = await b.newPage();
await p2.setViewport({ width: 375, height: 812, deviceScaleFactor: 2 });
await p2.setRequestInterception(true);
p2.on('request', r => (/qurancdn|\.woff2/.test(r.url()) ? r.abort() : r.continue()));
await p2.goto('http://localhost:8096/quran-mushaf-app/#/mushaf/102', { waitUntil: 'domcontentloaded', timeout: 60000 });
await new Promise(r => setTimeout(r, 7000));
const out = await p2.evaluate(() => ({
  uthmani: !!document.querySelector('.q-lines.is-uthmani'),
  ayahs: document.querySelectorAll('.q-uthmani-ayah').length,
  note: document.querySelector('.q-font-error')?.innerText.replace(/\n/g,' '),
  text: (document.querySelector('.q-uthmani-ayah')?.innerText || '').slice(0, 60),
}));
console.log(JSON.stringify(out, null, 1));
await p2.screenshot({ path: '/downloads/snapshots/qcf3/fix-p102-fallback.png' });
await b.close();
