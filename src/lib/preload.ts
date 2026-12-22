export const PAGE_COUNT = 604;
export const CACHE_NAME = 'quran-fonts-v1';

const env = (import.meta as { env?: Record<string, string> }).env ?? {};
export const fontsBundled = env.VITE_LOCAL_FONTS === '1';

export function fontUrl(page: number) {
    return `https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p${page}.woff2`;
}

export type PreloadProgress = { done: number; total: number; running: boolean; bytes: number };

export async function countPreloaded(): Promise<number> {
    if (fontsBundled) return PAGE_COUNT;
    if (typeof caches === 'undefined') return 0;
    try {
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();
        return keys.length;
    } catch {
        return 0;
    }
}

export async function preloadAll(onProgress: (progress: PreloadProgress) => void, shouldStop: () => boolean): Promise<void> {
    const total = PAGE_COUNT;
    let done = 0;
    let bytes = 0;
    const cache = await caches.open(CACHE_NAME);
    const queue: number[] = [];
    for (let page = 1; page <= total; page += 1) queue.push(page);

    const worker = async () => {
        while (queue.length && !shouldStop()) {
            const page = queue.shift();
            if (!page) break;
            const url = fontUrl(page);
            try {
                const hit = await cache.match(url);
                if (hit) {
                    done += 1;
                    onProgress({ done, total, running: true, bytes });
                    continue;
                }
                const response = await fetch(url, { mode: 'cors' });
                if (response.ok) {
                    const blob = await response.clone().blob();
                    bytes += blob.size;
                    await cache.put(url, response);
                }
            } catch {
                /* a single page can fail; it is retried on next open */
            }
            done += 1;
            onProgress({ done, total, running: true, bytes });
        }
    };

    await Promise.all(Array.from({ length: 6 }, worker));
    onProgress({ done, total, running: false, bytes });
}
