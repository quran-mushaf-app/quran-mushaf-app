import { writeFile } from 'node:fs/promises';

const API = 'https://api.quran.com/api/v4/verses/by_chapter';
const OUT = process.env.OUT ?? '/downloads/quran-pwa/src/data/qcf.json';

async function fetchSurah(surah) {
    const verses = [];
    let next = 1;
    let guard = 0;
    while (next && guard < 12) {
        guard += 1;
        const url = `${API}/${surah}?words=true&word_fields=code_v2,line_number,page_number&per_page=50&page=${next}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${surah}: ${res.status}`);
        const data = await res.json();
        verses.push(...(data.verses ?? []));
        next = data.pagination?.next_page ?? null;
    }
    return verses;
}

const all = [];
const queue = [];
for (let s = 1; s <= 114; s += 1) queue.push(s);
let done = 0;

async function worker() {
    while (queue.length) {
        const surah = queue.shift();
        for (let attempt = 0; attempt < 3; attempt += 1) {
            try {
                all.push(...(await fetchSurah(surah)));
                break;
            } catch (error) {
                if (attempt === 2) throw error;
            }
        }
        done += 1;
        if (done % 30 === 0) console.log('surahs', done);
    }
}

await Promise.all(Array.from({ length: 6 }, worker));

const key = (v) => {
    const [s, a] = v.verse_key.split(':').map(Number);
    return s * 1000 + a;
};
all.sort((x, y) => key(x) - key(y));

const pages = {};
for (const verse of all) {
    for (const word of verse.words ?? []) {
        const page = Number(word.page_number ?? 1);
        const line = String(word.line_number ?? 1);
        const bucket = (pages[page] ??= {});
        (bucket[line] ??= []).push({
            t: word.code_v2 ?? word.text ?? '',
            k: verse.verse_key,
            e: word.char_type_name === 'end',
        });
    }
}

const ordered = {};
for (let p = 1; p <= 604; p += 1) {
    const lines = pages[p] ?? {};
    const sorted = {};
    for (const line of Object.keys(lines).sort((a, b) => Number(a) - Number(b))) sorted[line] = lines[line];
    ordered[String(p)] = sorted;
}

await writeFile(OUT, JSON.stringify(ordered));
console.log('wrote', OUT, 'verses', all.length, 'pages', Object.keys(ordered).length);
