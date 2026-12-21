import quranRaw from '../data/quran.json';
import adhkarRaw from '../data/adhkar.json';
import { CANONICAL_COUNTS } from './counts';

export type Surah = {
    n: number;
    name: string;
    plain: string;
    place: string;
    count: number;
    basmala: boolean;
    ayahs: string[];
};

export type DhikrItem = { text: string; repeat: number };
export type AdhkarChapter = { title: string; items: DhikrItem[] };
export type AdhkarSection = { id: string; title: string; sub: string; chapters: number[] };
export type Adhkar = {
    source: string;
    chapters: AdhkarChapter[];
    sections: AdhkarSection[];
    other: number[];
    ruqyaVerses: { surah: number; from: number; to: number }[];
};

export const SURAHS: Surah[] = (quranRaw as { surahs: Surah[] }).surahs;
// Tafsir is not bundled: it is fetched from its published source when a surah is opened.
export const TAFSIR: string[][] = [];
const tafsirPending = new Map<number, Promise<void>>();

export function loadTafsir(surah: number): Promise<void> {
    if (surah < 1 || surah > 114) return Promise.resolve();
    if (TAFSIR[surah - 1]) return Promise.resolve();
    const pending = tafsirPending.get(surah);
    if (pending) return pending;
    const request = fetch(`https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/ar-tafsir-muyassar/${surah}.json`, { mode: 'cors' })
        .then((response) => {
            if (!response.ok) throw new Error(String(response.status));
            return response.json();
        })
        .then((data: { text?: string }[]) => {
            if (Array.isArray(data)) TAFSIR[surah - 1] = data.map((item) => item.text || '');
        })
        .catch(() => {
            /* offline or blocked: the sheet shows its own message */
        })
        .finally(() => {
            tafsirPending.delete(surah);
        });
    tafsirPending.set(surah, request);
    return request;
}
export const ADHKAR: Adhkar = adhkarRaw as Adhkar;

const DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function ar(value: number | string): string {
    return String(value).replace(/[0-9]/g, (digit) => DIGITS[Number(digit)]);
}

export function toLatinDigits(value: string): string {
    return value.replace(/[٠-٩]/g, (digit) => String(DIGITS.indexOf(digit)));
}

export function surahOf(n: number): Surah | undefined {
    return SURAHS.find((s) => s.n === n);
}

export function ayahText(surah: number, ayah: number): string {
    const s = surahOf(surah);
    return s ? s.ayahs[ayah - 1] || '' : '';
}

export function tafsirText(surah: number, ayah: number): string {
    return TAFSIR[surah - 1]?.[ayah - 1] || '';
}

export function verseKey(surah: number, ayah: number): string {
    return `${surah}:${ayah}`;
}

const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;

export function norm(value: string): string {
    return value
        .replace(MARKS, '')
        .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
        .replace(/\u0649/g, '\u064a')
        .replace(/\u0629/g, '\u0647')
        .replace(/\s+/g, ' ')
        .trim();
}

export type Integrity = {
    ok: boolean;
    issues: string[];
    surahs: number;
    ayahs: number;
    tafsir: number;
    basmala: number;
};

export function verifyData(): Integrity {
    const issues: string[] = [];
    if (SURAHS.length !== 114) issues.push(`عدد السور ${SURAHS.length}`);
    let ayahs = 0;
    let tafsir = 0;
    const seen = new Set<number>();
    for (let i = 0; i < SURAHS.length; i += 1) {
        const s = SURAHS[i];
        ayahs += s.count;
        if (seen.has(s.n)) issues.push(`سورة مكررة: ${s.n}`);
        seen.add(s.n);
        if (s.ayahs.length !== s.count) issues.push(`عدد آيات السورة ${s.n}`);
        if (s.count !== CANONICAL_COUNTS[i]) issues.push(`عدد آيات السورة ${s.n} لا يطابق المرجع`);
        if (s.ayahs.some((a) => !a.trim())) issues.push(`آية فارغة في السورة ${s.n}`);
        const t = TAFSIR[i];
        if (t) {
            tafsir += t.length;
            if (t.length !== s.count) issues.push(`تفسير ناقص في السورة ${s.n}`);
            if (t.some((x) => !x.trim())) issues.push(`تفسير فارغ في السورة ${s.n}`);
        }
    }
    if (ayahs !== 6236) issues.push(`مجموع الآيات ${ayahs}`);
    if (tafsir !== 0 && tafsir !== 6236) issues.push(`مجموع التفسير ${tafsir}`);
    const basmala = SURAHS.filter((s) => s.basmala).length;
    if (basmala !== 112) issues.push(`عدد السور بالبسملة ${basmala}`);
    if (SURAHS[0]?.name !== 'الفاتحة') issues.push('اسم السورة الأولى');
    if (SURAHS[113]?.name !== 'الناس') issues.push('اسم السورة الأخيرة');
    return { ok: issues.length === 0, issues, surahs: SURAHS.length, ayahs, tafsir, basmala };
}
