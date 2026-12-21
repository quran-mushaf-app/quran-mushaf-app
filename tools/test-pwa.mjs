import puppeteer from 'puppeteer-core';

const url = process.env.URL ?? 'http://localhost:8099/quran/';
const out = {};

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setViewport({ width: 375, height: 812, deviceScaleFactor: 2 });
const failures = [];
page.on('requestfailed', (req) => failures.push(`${req.url().slice(0, 90)} :: ${req.failure()?.errorText}`));
await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 4000));

out.title = await page.title();
out.lang = await page.evaluate(() => document.documentElement.lang + '/' + document.documentElement.dir);
out.appText = await page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 120));
out.manifest = await page.evaluate(async () => {
    const res = await fetch('./manifest.webmanifest');
    const json = await res.json();
    return { status: res.status, name: json.name, display: json.display, icons: json.icons.length, start_url: json.start_url, scope: json.scope };
});
out.icons = await page.evaluate(async () => {
    const list = ['./icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon-180.png'];
    const results = {};
    for (const href of list) {
        const res = await fetch(href);
        results[href] = res.status;
    }
    return results;
});
out.meta = await page.evaluate(() => ({
    themeColor: document.querySelector('meta[name="theme-color"]')?.content,
    appleCapable: document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.content,
    statusBar: document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.content,
    appleIcon: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href'),
    viewport: document.querySelector('meta[name="viewport"]')?.content,
}));

out.sw = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { supported: false };
    const reg = await navigator.serviceWorker.ready.catch(() => null);
    return {
        supported: true,
        scope: reg?.scope ?? null,
        active: reg?.active?.state ?? null,
        script: reg?.active?.scriptURL ?? null,
    };
});
out.cacheNames = await page.evaluate(async () => await caches.keys());
out.cachedCount = await page.evaluate(async () => {
    const names = await caches.keys();
    const counts = {};
    for (const name of names) {
        const cache = await caches.open(name);
        counts[name] = (await cache.keys()).length;
    }
    return counts;
});
await page.screenshot({ path: '/downloads/quran-pwa/test-online.png' });

// offline reload: the app shell must still open from the service worker cache
await page.setOfflineMode(true);
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch((e) => (out.offlineReloadError = String(e).slice(0, 80)));
await new Promise((r) => setTimeout(r, 4000));
out.offlineText = await page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 160));
out.offlineHash = await page.evaluate(() => location.hash);
await page.screenshot({ path: '/downloads/quran-pwa/test-offline.png' });
await page.setOfflineMode(false);

out.failures = failures.slice(0, 6);
console.log(JSON.stringify(out, null, 1));
await browser.close();
