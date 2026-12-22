import puppeteer from 'puppeteer-core';
const base = process.argv[2];
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await p.goto(`${base}#/mushaf/2`, { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise(r => setTimeout(r, 4000));
// play from the footer
await p.evaluate(() => document.querySelector('.q-foot-play')?.click());
await new Promise(r => setTimeout(r, 4000));
const mini = await p.evaluate(() => !!document.querySelector('.q-mini'));
// open listening sheet from the mini player
await p.evaluate(() => document.querySelector('.q-mini-info')?.click());
await new Promise(r => setTimeout(r, 1200));
const sheet = await p.evaluate(() => {
  const s = document.querySelector('.q-player-sheet');
  if (!s) return { open: false };
  const r = s.getBoundingClientRect();
  return {
    open: true,
    height: Math.round(r.height),
    viewport: window.innerHeight,
    avatar: s.querySelector('.q-player-avatar')?.innerText,
    name: s.querySelector('.q-player-name')?.innerText,
    range: s.querySelector('.q-player-range')?.innerText,
    ayah: (s.querySelector('.q-player-ayah-text')?.innerText || '').slice(0, 40),
    times: s.querySelector('.q-player-times')?.innerText.replace(/\n/g, ' | '),
    reciterBtn: s.querySelector('.q-player-reciter')?.innerText,
    controls: s.querySelectorAll('.q-player-controls button').length,
  };
});
await p.screenshot({ path: '/downloads/snapshots/qcf3/player-sheet.png' });
// reciter change from the sheet
await p.evaluate(() => document.querySelector('.q-player-reciter')?.click());
await new Promise(r => setTimeout(r, 900));
const picker = await p.evaluate(() => ({ chips: document.querySelectorAll('.q-sheet .quran-chip').length }));
await p.screenshot({ path: '/downloads/snapshots/qcf3/player-sheet-reciter.png' });
console.log(JSON.stringify({ mini, sheet, picker, errs }, null, 1));
await b.close();
