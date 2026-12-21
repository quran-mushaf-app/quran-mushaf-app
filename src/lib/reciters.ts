export type Reciter = { id: string; name: string; folder: string; note?: string };

// أسماء مجلدات التلاوات على everyayah.com، كما هي في قائمة الموقع.
export const RECITERS: Reciter[] = [
    { id: 'alafasy', name: 'مشاري العفاسي', folder: 'Alafasy_128kbps' },
    { id: 'basit', name: 'عبد الباسط عبد الصمد', folder: 'Abdul_Basit_Murattal_192kbps', note: 'مرتّل' },
    { id: 'husary', name: 'محمود خليل الحصري', folder: 'Husary_128kbps' },
    { id: 'minshawi', name: 'محمد صديق المنشاوي', folder: 'Minshawy_Murattal_128kbps', note: 'مرتّل' },
    { id: 'sudais', name: 'عبد الرحمن السديس', folder: 'Abdurrahmaan_As-Sudais_192kbps' },
    { id: 'maher', name: 'ماهر المعيقلي', folder: 'MaherAlMuaiqly128kbps' },
    { id: 'hudhaify', name: 'علي الحذيفي', folder: 'Hudhaify_128kbps' },
    { id: 'muallim', name: 'الحصري (المعلِّم)', folder: 'Husary_Muallim_128kbps', note: 'تعليم' },
];

export function reciterById(id: string): Reciter {
    return RECITERS.find((r) => r.id === id) || RECITERS[0];
}
