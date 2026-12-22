import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await p.goto('http://localhost:8096/quran-mushaf-app/#/more', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise(r => setTimeout(r, 2000));
// seed the font cache with 604 placeholder entries to exercise the "fully loaded" state
await p.evaluate(async () => {
  const c = await caches.open('quran-fonts-v1');
  for (let i = 1; i <= 604; i += 1) {
    await c.put(`https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p${i}.woff2`, new Response('x', { status: 200 }));
  }
});
await p.reload({ waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 2500));
const state = await p.evaluate(() => document.querySelector('.quran-section')?.innerText.slice(0, 200).replace(/\n/g, ' | '));
const full = await p.evaluate(() => document.body.innerText.includes('محمّل بالكامل'));
await p.screenshot({ path: '/downloads/snapshots/qcf3/preload-done.png' });
console.log(JSON.stringify({ full, state }));
await b.close();
