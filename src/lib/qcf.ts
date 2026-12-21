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
        const res = await fetch(`https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p${page}.woff2`);
        if (!res.ok) throw new Error(`font ${page}`);
        const buffer = await res.arrayBuffer();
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

export function prefetchPageFont(page: number) {
    if (page < 1 || page > 604) return;
    loadPageFont(page).catch(() => {});
}
