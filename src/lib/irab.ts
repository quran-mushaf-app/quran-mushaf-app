const cache = new Map<number, Promise<string[]>>();

async function loadSurah(surah: number): Promise<string[]> {
    const hit = cache.get(surah);
    if (hit) return hit;
    const request = fetch(
        `https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/al-i-rab-al-muyassar/${surah}.json`,
        { mode: 'cors' },
    )
        .then((response) => {
            if (!response.ok) throw new Error(String(response.status));
            return response.json();
        })
        .then((data: { text?: string }[]) => (Array.isArray(data) ? data.map((item) => item.text || '') : []));
    cache.set(surah, request);
    return request;
}

export async function loadIrab(surah: number, ayah: number): Promise<string> {
    const list = await loadSurah(surah);
    return list[ayah - 1] || '';
}
