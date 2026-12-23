import rootGlossRaw from '../data/rootgloss.json';

export type WordInfo = {
    text: string;
    translit: string;
    root: string | null;
    pos: string | null;
    lemma: string | null;
    gloss: string | null;
    glossSource: string | null;
};

const ROOT_GLOSS = rootGlossRaw as Record<string, { g: string; s: string }>;

// morph.json (١.٥ ميجا) بيتحمّل عند أول فتح لمعاني الكلمات، مش مع فتح التطبيق.
let MORPH: string[][] | null = null;
let morphJob: Promise<string[][] | null> | null = null;

function ensureMorph(): Promise<string[][] | null> {
    if (MORPH) return Promise.resolve(MORPH);
    if (!morphJob) {
        morphJob = import('../data/morph.json')
            .then((module) => {
                MORPH = (module.default as { surahs: string[][] }).surahs;
                return MORPH;
            })
            .catch(() => {
                morphJob = null;
                return null;
            });
    }
    return morphJob;
}
const cache = new Map<string, WordInfo[]>();

const POS: Record<string, string> = {
    N: 'اسم',
    PN: 'علم',
    ADJ: 'صفة',
    V: 'فعل',
    P: 'حرف جر',
    PRON: 'ضمير',
    PRO: 'ضمير',
    DET: 'أداة تعريف',
    CONJ: 'حرف عطف',
    SUB: 'حرف مصدري',
    NEG: 'أداة نفي',
    INTG: 'أداة استفهام',
    COND: 'أداة شرط',
    VOC: 'نداء',
    T: 'ظرف زمان',
    LOC: 'ظرف مكان',
    IMPV: 'فعل أمر',
    REL: 'اسم موصول',
    DEM: 'اسم إشارة',
    ACC: 'أداة نصب',
    JUS: 'أداة جزم',
    EMPH: 'توكيد',
    REM: 'ضمير',
    INL: 'حرف',
    CERT: 'حرف تحقيق',
    FUT: 'حرف استقبال',
    ANS: 'حرف جواب',
    EQ: 'حرف تسوية',
    EXH: 'حرف تحضيض',
    EXP: 'حرف استئناف',
    INT: 'حرف نداء',
    SUR: 'حرف استفهام',
    AMD: 'حرف استدراك',
    AVR: 'حرف إضراب',
    CIRC: 'ظرف',
    RES: 'حرف استدراك',
    RSLT: 'حرف',
    RET: 'حرف',
    SUP: 'حرف زائد',
    AVL: 'حرف',
    COM: 'حرف',
    INC: 'حرف',
};

export function morphFor(surah: number, ayah: number): { root: string; pos: string; lemma: string }[] {
    const row = MORPH?.[surah - 1]?.[ayah - 1];
    if (!row) return [];
    return row.split('|').map((chunk) => {
        const [root = '', pos = '', lemma = ''] = chunk.split(';');
        return { root, pos, lemma };
    });
}

export async function loadWords(surah: number, ayah: number): Promise<WordInfo[]> {
    const key = `${surah}:${ayah}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const response = await fetch(
        `https://api.quran.com/api/v4/verses/by_key/${surah}:${ayah}?words=true&word_fields=text_uthmani,transliteration`,
        { mode: 'cors' },
    );
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json();
    await ensureMorph();
    const list = (data?.verse?.words || []).filter((word: { char_type_name?: string }) => word.char_type_name === 'word');
    const morph = morphFor(surah, ayah);
    const words: WordInfo[] = list.map((word: { text_uthmani?: string; text?: string; transliteration?: { text?: string } }, index: number) => ({
        text: word.text_uthmani || word.text || '',
        translit: word.transliteration?.text || '',
        root: morph[index]?.root || null,
        pos: morph[index]?.pos ? POS[morph[index].pos] || morph[index].pos : null,
        lemma: morph[index]?.lemma || null,
        gloss: morph[index]?.root ? ROOT_GLOSS[morph[index].root]?.g || null : null,
        glossSource: morph[index]?.root ? ROOT_GLOSS[morph[index].root]?.s || null : null,
    }));
    cache.set(key, words);
    return words;
}

export function cleanLemma(lemma: string | null): string | null {
    if (!lemma) return null;
    const cleaned = lemma
        .replace(/ا\^/g, '\u0622')
        .replace(/\{/g, '\u0671')
        .replace(/[\^#@\[\]\.\d]/g, '')
        .replace(/[^\u0621-\u06FF\s]/g, '')
        .trim();
    return cleaned || null;
}

export function rootLetters(root: string): string {
    return root.split('').join(' ');
}
