import pagesRaw from '../data/pages.json';

export type PageData = { v: string; e: string; j: number };

export const PAGES: Record<string, PageData> = pagesRaw as Record<string, PageData>;
export const PAGE_COUNT = 604;

export function parseKey(key: string): { s: number; a: number } {
    const [s, a] = key.split(':').map(Number);
    return { s, a };
}

export function pageForVerse(surah: number, ayah: number): number {
    for (let p = 1; p <= PAGE_COUNT; p += 1) {
        const data = PAGES[String(p)];
        if (!data) continue;
        const start = parseKey(data.v);
        const end = parseKey(data.e);
        if (
            (surah > start.s || (surah === start.s && ayah >= start.a)) &&
            (surah < end.s || (surah === end.s && ayah <= end.a))
        ) {
            return p;
        }
    }
    return 1;
}

export function pageStart(page: number): { s: number; a: number } {
    const data = PAGES[String(page)];
    return data ? parseKey(data.v) : { s: 1, a: 1 };
}
