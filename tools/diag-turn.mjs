import puppeteer from 'puppeteer-core';
const url = process.argv[2];
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'] });
const p = await b.newPage();
await p.setViewport({ width: 360, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.setCacheEnabled(false);
const cdp = await p.target().createCDPSession();
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForSelector('.q-lines.is-qcf');
await p.evaluate(() => document.fonts.ready);
const rows = [];
for (let i = 0; i < 8; i++) {
  const before = await p.evaluate(() => location.pathname);
  const box = await p.$eval('.q-mushaf-page-area', el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width/2, y: r.y + r.height/2 }; });
  const t0 = Date.now();
  await cdp.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{x:box.x+90,y:box.y}] });
  await cdp.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[{x:box.x,y:box.y}] });
  await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
  // route change
  let tRoute = -1, tData = -1, tFont = -1;
  const expected = Number((await p.evaluate(() => document.querySelector('.q-lines.is-qcf')?.getAttribute('data-page'))) || 0) + 1;
  while (Date.now() - t0 < 15000) {
    const s = await p.evaluate((n) => {
      const el = document.querySelector(`.q-lines.is-qcf[data-page="${n}"]`);
      return { path: location.pathname, data: !!el, font: document.fonts.check(`1em 'QCF${n}'`) };
    }, expected);
    if (tRoute < 0 && s.path !== before) tRoute = Date.now() - t0;
    if (tData < 0 && s.data) tData = Date.now() - t0;
    if (s.font && tData >= 0) { tFont = Date.now() - t0; break; }
    await new Promise(r => setTimeout(r, 5));
  }
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const tPaint = Date.now() - t0;
  rows.push({ page: expected, route: tRoute, data: tData, font: tFont, paint: tPaint });
  await new Promise(r => setTimeout(r, 100));
}
console.log(JSON.stringify(rows));
await b.close();
