import React, { useMemo, useState } from 'react';
import { Link } from '@instinct/files';
import { ar, norm, surahOf, SURAHS, toLatinDigits } from '../lib/quran';
import { PAGES, pageForVerse } from '../lib/pages';
import { useSettings } from '../lib/store';

type Surah = (typeof SURAHS)[number];

function SurahRow({ surah }: { surah: Surah }) {
    const page = pageForVerse(surah.n, 1);
    return (
        <Link to={`/mushaf/${page}`} className="quran-row">
            <span className="quran-row-body">
                <span className="quran-row-name">{surah.name}</span>
                <span className="quran-row-meta">
                    آياتها {ar(surah.count)} · {surah.place}
                </span>
            </span>
            <span className="quran-row-num">{ar(page)}</span>
        </Link>
    );
}

export function IndexPage() {
    const [query, setQuery] = useState('');
    const { resume } = useSettings();

    const filtered = useMemo(() => {
        const q = norm(toLatinDigits(query)).replace(/^سوره\s*/, '').trim();
        if (!q) return SURAHS;
        return SURAHS.filter((s) => norm(s.plain).includes(q) || String(s.n) === q);
    }, [query]);

    // the surahs of each juz, by the page each surah starts on
    const juzGroups = useMemo(() => {
        const groups: { juz: number; surahs: Surah[] }[] = [];
        SURAHS.forEach((surah) => {
            const page = pageForVerse(surah.n, 1);
            const juz = PAGES[String(page)]?.j || 1;
            const group = groups.find((item) => item.juz === juz);
            if (group) group.surahs.push(surah);
            else groups.push({ juz, surahs: [surah] });
        });
        return Array.from({ length: 30 }, (_, index) => {
            const juz = index + 1;
            return { juz, surahs: groups.find((group) => group.juz === juz)?.surahs || [] };
        });
    }, []);

    const resumeSurah = resume ? surahOf(resume.s) : undefined;
    const searching = filtered !== SURAHS;

    return (
        <>
            {resume && resumeSurah ? (
                <div className="quran-resume">
                    <div className="quran-resume-text">
                        <div className="quran-label">متابعة القراءة</div>
                        <div className="quran-card-title">
                            {resumeSurah.name} · الآية {ar(resume.a)}
                        </div>
                    </div>
                    <Link className="quran-btn is-primary" to={`/surah/${resume.s}/${resume.a}`}>
                        تابع
                    </Link>
                </div>
            ) : null}

            <div className="quran-section">
                <div className="quran-section-head">
                    <h2 className="quran-h2">الفهرس</h2>
                    <span className="quran-muted">{ar(filtered.length)} سورة</span>
                </div>
                <div className="quran-search-box">
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
                        <path d="m16 16 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="ابحث باسم السورة أو رقمها"
                        aria-label="ابحث باسم السورة أو رقمها"
                    />
                </div>
            </div>

            {filtered.length === 0 ? (
                <p className="quran-muted">لا توجد سورة بهذا الاسم. جرّب رقم السورة أو جزءًا من اسمها.</p>
            ) : searching ? (
                <div className="quran-list">
                    {filtered.map((surah) => (
                        <SurahRow key={surah.n} surah={surah} />
                    ))}
                </div>
            ) : (
                juzGroups.map((group) => (
                    <div className="quran-juz" key={group.juz}>
                        <div className="quran-juz-head">الجزء {ar(group.juz)}</div>
                        <div className="quran-list">
                            {group.surahs.map((surah) => (
                                <SurahRow key={surah.n} surah={surah} />
                            ))}
                        </div>
                    </div>
                ))
            )}
        </>
    );
}
