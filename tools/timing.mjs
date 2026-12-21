import puppeteer from 'puppeteer-core';
const target = process.argv[2];
const throttle = process.argv[3] === 'slow';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 375, height: 812 });
if (throttle) {
  const cdp = await p.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200 * 1024, uploadThroughput: 100 * 1024 });
}
const t0 = Date.now();
await p.goto(target, { waitUntil: 'domcontentloaded', timeout: 90000 });
const wordsAt = await p.waitForFunction(() => document.querySelectorAll('.q-line .q-word').length > 20, { timeout: 60000 }).then(() => Date.now() - t0).catch(() => -1);
const fontAt = await p.evaluate(() => performance.getEntriesByType('resource').filter(r => r.name.includes('.woff2')).map(r => Math.round(r.responseEnd)));
console.log(JSON.stringify({ target, slow: throttle, wordsVisibleMs: wordsAt, fontRequests: fontAt }));
await b.close();
