// قياس أداء التطبيق على جهاز ضعيف (محاكاة): زمن أول صفحة، زمن تقليب الصفحات، الذاكرة، المهام الطويلة.
// الاستخدام: node tools/measure-perf.mjs --url http://localhost:8111/assets/www/index.html --label before [--turns 15] [--cpu 6]
import puppeteer from 'puppeteer-core';

const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > -1 ? process.argv[i + 1] : fallback;
};

const url = arg('url', 'http://localhost:8111/assets/www/index.html');
const label = arg('label', 'run');
const turns = Number(arg('turns', '15'));
const settle = Number(arg('settle', '100')); // وقت القراءة بين تقليبة وتقليبة (مللي)
const cpu = Number(arg('cpu', '6')); // 6x slower = هاتف متوسط/ضعيف
const chrome = process.env.CHROME ?? '/usr/bin/google-chrome';

const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--force-device-scale-factor=1'],
});

const page = await browser.newPage();
await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.setCacheEnabled(false);

await page.evaluateOnNewDocument(() => {
    window.__lt = [];
    try {
        new PerformanceObserver((list) => {
            for (const e of list.getEntries()) window.__lt.push({ s: Math.round(e.startTime), d: Math.round(e.duration) });
        }).observe({ type: 'longtask', buffered: true });
    } catch {}
    window.__gaps = [];
    let last = performance.now();
    const loop = (t) => {
        window.__gaps.push(Math.round(t - last));
        last = t;
        requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
});

const cdp = await page.target().createCDPSession();
await cdp.send('Performance.enable');
await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });

const t0 = Date.now();
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForSelector('.q-lines.is-qcf', { timeout: 120000 });
await page.evaluate(() => document.fonts.ready);
const firstReadyMs = Date.now() - t0;
const inPageFirst = await page.evaluate(() => Math.round(performance.now()));

const metricsBefore = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));

const turnTimes = [];
const seen = [];
let expected = 1; // التطبيق بيفتح على صفحة ١ في ملف تعريف جديد

for (let i = 0; i < turns; i += 1) {
    const start = Date.now();
    const box = await page.$eval('.q-mushaf-page-area', (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    // دايمًا نفس الاتجاه: الصفحة ١ → ٢ → ٣ … عشان نقيس تقليب حقيقي مش تنقّل بين صفحتين.
    const from = box.x + 90;
    const to = box.x - 90;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from, y: box.y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: (from + to) / 2, y: box.y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    expected += 1;
    try {
        await page.waitForFunction(
            (n) => {
                if (!document.querySelector('.q-lines.is-qcf')) return false;
                return document.fonts.check(`1em 'QCF${n}'`);
            },
            { timeout: 20000, polling: 'raf' },
            expected,
        );
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        turnTimes.push(Date.now() - start);
        seen.push(expected);
    } catch {
        turnTimes.push(-1);
        seen.push(-expected);
        // لو التقليب اتأخر جدًا بنكمّل من الصفحة الحالية
        const current = await page.evaluate(() => document.querySelector('.q-lines.is-qcf')?.getAttribute('data-page'));
        expected = current ? Number(current) : expected;
    }
    await new Promise((r) => setTimeout(r, settle));
}

const metricsAfter = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
const lt = await page.evaluate(() => window.__lt);
const gaps = await page.evaluate(() => window.__gaps);
const fontInfo = await page.evaluate(() => ({
    styleSheets: document.styleSheets.length,
    fontFaces: document.fonts ? document.fonts.size : -1,
    qcfStyleTags: document.querySelectorAll('style[id^="qcf-face-"]').length,
    nodes: document.getElementsByTagName('*').length,
}));

const sorted = [...turnTimes].filter((t) => t >= 0).sort((a, b) => a - b);
const pct = (p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : -1);
const longTasks = lt.filter((e) => e.s > 0);
const turnLong = longTasks.filter((e) => e.d > 50);

const out = {
    label,
    cpuThrottle: cpu,
    turns,
    settleMs: settle,
    pagesVisited: seen,
    firstPageReadyMs: firstReadyMs,
    firstPageInPageMs: inPageFirst,
    turnMs: {
        min: sorted[0] ?? -1,
        median: pct(0.5),
        p90: pct(0.9),
        max: sorted[sorted.length - 1] ?? -1,
        all: turnTimes,
    },
    longTasks: { count: longTasks.length, totalMs: longTasks.reduce((s, e) => s + e.d, 0), worstMs: Math.max(0, ...longTasks.map((e) => e.d)) },
    longTasksOver50: turnLong.length,
    worstFrameGapMs: Math.max(0, ...gaps),
    heapMB: {
        before: +(metricsBefore.JSHeapUsedSize / 1048576).toFixed(1),
        after: +(metricsAfter.JSHeapUsedSize / 1048576).toFixed(1),
        totalAfter: +(metricsAfter.JSHeapTotalSize / 1048576).toFixed(1),
    },
    domNodes: fontInfo.nodes,
    styleSheets: fontInfo.styleSheets,
    fontFaces: fontInfo.fontFaces,
    qcfStyleTags: fontInfo.qcfStyleTags,
    layoutCount: metricsAfter.LayoutCount,
    recalcStyleCount: metricsAfter.RecalcStyleCount,
};

console.log(JSON.stringify(out, null, 2));
await browser.close();
