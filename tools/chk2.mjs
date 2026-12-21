import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844 });
await p.goto('http://localhost:8096/quran-mushaf-app/#/mushaf/129', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise(r => setTimeout(r, 4000));
await p.evaluate(() => document.querySelector('.q-reciter-bar').click());
await new Promise(r => setTimeout(r, 800));
const clicked = await p.evaluate(() => {
  const chips = Array.from(document.querySelectorAll('.q-sheet .quran-chip'));
  const target = chips.find(c => c.innerText.includes('الحصري') && !c.innerText.includes('المعل'));
  if (target) { target.click(); return target.innerText; }
  return 'none';
});
await new Promise(r => setTimeout(r, 1200));
const after = await p.evaluate(() => document.querySelector('.q-reciter-name')?.innerText);
await p.reload({ waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 4000));
const persisted = await p.evaluate(() => document.querySelector('.q-reciter-name')?.innerText);
console.log(JSON.stringify({ clicked, after, persisted }));
await b.close();
