export type QcfWord = { t: string; k: string; e: boolean };
export type QcfPage = Record<string, QcfWord[]>;

export const PAGE_COUNT = 604;

const env = (import.meta as { env?: Record<string, string> }).env ?? {};
const baseUrl = env.BASE_URL ?? '/';
const localFirst = env.VITE_LOCAL_FONTS === '1';

/* ------------------------------------------------------------------ *
 * بيانات الصفحة
 * كل صفحة في ملف صغير qcf/pN.json بدل ما الـ2.8 ميجا كلهم يتحللوا مع
 * تحميل التطبيق. كاش محدود (8 صفحات) فمفيش تراكم في الذاكرة.
 * ------------------------------------------------------------------ */

const PAGE_CACHE_MAX = 8;
const pageCache = new Map<number, Promise<QcfPage>>();

// احتياطي لبيئة ما بتقدّمش ملفات .json (زي استضافة الملفات): بنحمّل الحزمة
// الكاملة مرة واحدة ونستخدمها. على الويب والـAPK الملفات موجودة فالاحتياطي
// ده ما بيتحمّلش أصلًا.
let inlineAll: Promise<Record<string, QcfPage>> | null = null;

function loadInline(): Promise<Record<string, QcfPage>> {
    if (!inlineAll) {
        inlineAll = import('../data/qcf.json')
            .then((module) => module.default as Record<string, QcfPage>)
            .catch((error) => {
                inlineAll = null;
                throw error;
            });
    }
    return inlineAll;
}

function pageDataUrl(page: number) {
    return `${baseUrl}qcf/p${page}.json`;
}

export function loadPage(page: number): Promise<QcfPage> {
    if (page < 1 || page > PAGE_COUNT) return Promise.reject(new Error(`page ${page}`));
    const hit = pageCache.get(page);
    if (hit) {
        pageCache.delete(page);
        pageCache.set(page, hit);
        return hit;
    }
    const job = fetch(pageDataUrl(page), { cache: 'force-cache' })
        .then((res) => {
            if (!res.ok) throw new Error(String(res.status));
            return res.json() as Promise<QcfPage>;
        })
        .catch(() =>
            loadInline().then((all) => {
                const data = all[String(page)];
                if (!data) throw new Error(`page ${page}`);
                return data;
            }),
        )
        .catch((error) => {
            pageCache.delete(page);
            throw error;
        });
    pageCache.set(page, job);
    while (pageCache.size > PAGE_CACHE_MAX) {
        const oldest = pageCache.keys().next();
        if (oldest.done) break;
        pageCache.delete(oldest.value);
    }
    return job;
}

export function prefetchPage(page: number) {
    if (page < 1 || page > PAGE_COUNT) return;
    loadPage(page).catch(() => {});
}

/* ------------------------------------------------------------------ *
 * خطوط الصفحات
 * كاش محدود (6 خطوط). لما خط يخرج من الكاش بنشيل قاعدة @font-face
 * وبنحرّر الـblob، فالذاكرة ما بتكبرش مهما قلّب المستخدم.
 * ------------------------------------------------------------------ */

const FONT_CACHE_MAX = 6;
const FONT_REVOKE_DELAY = 2000; // الصفحات المحمية ±1 مش بتتشال، فالباقي مش معروض وممكن يتشال فورًا

type FontEntry = { job: Promise<string>; url: string | null; style: HTMLStyleElement | null };

const fonts = new Map<number, FontEntry>();
let currentPage = 1;

export function pageFontFamily(page: number): string {
    return `QCF${page}`;
}

export function setCurrentPage(page: number) {
    currentPage = page;
}

function trimFonts() {
    if (fonts.size <= FONT_CACHE_MAX) return;
    for (const [page, entry] of Array.from(fonts.entries())) {
        if (fonts.size <= FONT_CACHE_MAX) break;
        // الخطوط القريبة من الصفحة الحالية محمية: ممكن تكون ظاهرة على الشاشة.
        if (Math.abs(page - currentPage) <= 1) continue;
        fonts.delete(page);
        const { style, url } = entry;
        if (style) setTimeout(() => style.remove(), FONT_REVOKE_DELAY);
        if (url) setTimeout(() => URL.revokeObjectURL(url), FONT_REVOKE_DELAY);
    }
}

export function loadPageFont(page: number): Promise<string> {
    const existing = fonts.get(page);
    if (existing) {
        fonts.delete(page);
        fonts.set(page, existing);
        return existing.job;
    }
    const entry: FontEntry = { job: Promise.resolve(''), url: null, style: null };
    const family = pageFontFamily(page);
    entry.job = (async () => {
        const buffer = await fetchPageFont(page);
        // قاعدة @font-face من blob: هي الطريقة الموثوقة على iOS Safari
        // (FontFace + document.fonts.add() بيتجاهلها بعد أول رسم).
        const blob = new Blob([buffer], { type: 'font/woff2' });
        const url = URL.createObjectURL(blob);
        entry.url = url;
        const id = `qcf-face-${page}`;
        if (!document.getElementById(id)) {
            const style = document.createElement('style');
            style.id = id;
            style.textContent = `@font-face{font-family:'${family}';src:url('${url}') format('woff2');font-display:block;}`;
            document.head.appendChild(style);
            entry.style = style;
        }
        await document.fonts.load(`1em '${family}'`);
        if (!document.fonts.check(`1em '${family}'`)) throw new Error(`font not applied ${page}`);
        return family;
    })().catch((error) => {
        fonts.delete(page);
        if (entry.style) entry.style.remove();
        if (entry.url) URL.revokeObjectURL(entry.url);
        throw error;
    });
    fonts.set(page, entry);
    trimFonts();
    return entry.job;
}

function fontUrls(page: number): string[] {
    const cdn = `https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p${page}.woff2`;
    const local = `${baseUrl}fonts/qcf/p${page}.woff2`;
    return localFirst ? [local, cdn] : [cdn, local];
}

async function fetchPageFont(page: number): Promise<ArrayBuffer> {
    let lastError: unknown = null;
    for (const url of fontUrls(page)) {
        try {
            const res = await fetch(url, { mode: 'cors' });
            if (!res.ok) throw new Error(String(res.status));
            const buffer = await res.arrayBuffer();
            if (buffer.byteLength < 2000) throw new Error('font too small');
            return buffer;
        } catch (error) {
            lastError = error;
        }
    }
    throw lastError ?? new Error(`font ${page}`);
}

export function prefetchPageFont(page: number) {
    if (page < 1 || page > PAGE_COUNT) return;
    loadPageFont(page).catch(() => {});
}

export function fontCacheSize() {
    return fonts.size;
}

export function pageCacheSize() {
    return pageCache.size;
}
