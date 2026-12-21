export type QcfWord = { t: string; k: string; e: boolean };
export type QcfPage = Record<string, QcfWord[]>;

import pages from '../data/qcf.json';

const ALL = pages as Record<string, QcfPage>;

export function loadPage(page: number): Promise<QcfPage> {
    const data = ALL[String(page)];
    if (!data) return Promise.reject(new Error(`page ${page}`));
    return Promise.resolve(data);
}

export function prefetchPage(page: number) {
    if (page < 1 || page > 604) return;
    loadPage(page).catch(() => {});
}

const fontCache = new Map<number, Promise<string>>();

export function pageFontFamily(page: number): string {
    return `QCF${page}`;
}

export function loadPageFont(page: number): Promise<string> {
    const family = pageFontFamily(page);
    const existing = fontCache.get(page);
    if (existing) return existing;
    const job = (async () => {
        const buffer = await fetchPageFont(page);
        const face = new FontFace(family, buffer);
        await face.load();
        document.fonts.add(face);
        return family;
    })().catch((error) => {
        fontCache.delete(page);
        throw error;
    });
    fontCache.set(page, job);
    return job;
}

const baseUrl = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';

const env = (import.meta as { env?: Record<string, string> }).env ?? {};
const localFirst = env.VITE_LOCAL_FONTS === '1';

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
    if (page < 1 || page > 604) return;
    loadPageFont(page).catch(() => {});
}
