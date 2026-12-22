import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await p.goto('http://localhost:8096/quran-mushaf-app/#/more', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise(r => setTimeout(r, 2500));
await p.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find(x => x.innerText.includes('تحميل الكل')); b.click(); });
let state = null;
for (let i = 0; i < 60; i += 1) {
  await new Promise(r => setTimeout(r, 2000));
  state = await p.evaluate(() => ({ row: document.querySelector('.q-progress-row')?.innerText.replace(/\n/g, ' | '), done: document.querySelector('.quran-muted')?.innerText.includes('محمّل بالكامل') }));
  if (state.row && state.row.includes('٦٠٤ / ٦٠٤')) break;
}
await new Promise(r => setTimeout(r, 1500));
const full = await p.evaluate(async () => {
  const c = await caches.open('quran-fonts-v1');
  return { cached: (await c.keys()).length, text: document.body.innerText.includes('محمّل بالكامل') };
});
await p.screenshot({ path: '/downloads/snapshots/qcf3/preload-done.png' });
// offline navigation to a random page
await p.setOfflineMode(true);
const t0 = Date.now();
await p.goto('http://localhost:8096/quran-mushaf-app/#/mushaf/412', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
const ms = await p.waitForFunction(() => { const el = document.querySelector('.q-lines.is-qcf'); return el && el.querySelectorAll('.q-word').length > 20; }, { timeout: 30000 }).then(() => Date.now() - t0).catch(() => -1);
const offline = await p.evaluate(() => {
  const el = document.querySelector('.q-lines.is-qcf');
  const fam = el ? getComputedStyle(el).fontFamily : '';
  const m = fam.match(/QCF\d+/);
  return { font: m ? m[0] : null, applied: m ? document.fonts.check(`16px ${m[0]}`) : null, words: document.querySelectorAll('.q-word').length };
});
await p.screenshot({ path: '/downloads/snapshots/qcf3/preload-offline.png' });
console.log(JSON.stringify({ state, full, offlineMs: ms, offline }, null, 1));
await b.close();
