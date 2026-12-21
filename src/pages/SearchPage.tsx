import React, { useMemo, useState } from 'react';
import { Link } from '@instinct/files';
import { ar, norm, surahOf, SURAHS, toLatinDigits } from '../lib/quran';

type Entry = { s: number; a: number; text: string; plain: string };

let INDEX: Entry[] | null = null;

function getIndex(): Entry[] {
    if (!INDEX) {
        const entries: Entry[] = [];
        SURAHS.forEach((surah) => {
            surah.ayahs.forEach((text, i) => {
                entries.push({ s: surah.n, a: i + 1, text, plain: norm(text) });
            });
        });
        INDEX = entries;
    }
    return INDEX;
}

function Highlight({ text, query }: { text: string; query: string }) {
    if (!query) return <>{text}</>;
    const words = text.split(' ');
    return (
        <>
            {words.map((word, i) => {
                const hit = norm(word).includes(query);
                return (
                    <React.Fragment key={i}>
                        {hit ? <mark>{word}</mark> : word}
                        {i < words.length - 1 ? ' ' : ''}
                    </React.Fragment>
                );
            })}
        </>
    );
}

export function SearchPage() {
    const [query, setQuery] = useState('');
    const clean = norm(toLatinDigits(query));

    const results = useMemo(() => {
        if (clean.length < 2) return [];
        const found: Entry[] = [];
        for (const entry of getIndex()) {
            if (entry.plain.includes(clean)) {
                found.push(entry);
                if (found.length >= 80) break;
            }
        }
        return found;
    }, [clean]);

    return (
        <>
            <div className="quran-surah-head">
                <h1 className="quran-h1">البحث في القرآن</h1>
                <p className="quran-sub">اكتب كلمة أو جزءًا من آية. لا يلزم التشكيل.</p>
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
                    placeholder="مثال: الرحمن، الصبر، يسألونك"
                    aria-label="كلمة البحث"
                />
            </div>

            {clean.length < 2 ? (
                <p className="quran-muted">اكتب حرفين على الأقل.</p>
            ) : results.length === 0 ? (
                <p className="quran-muted">لا توجد آية تحتوي على «{query}».</p>
            ) : (
                <div className="quran-results">
                    {results.map((entry) => {
                        const surah = surahOf(entry.s);
                        return (
                            <Link key={`${entry.s}:${entry.a}`} to={`/surah/${entry.s}/${entry.a}`} className="quran-result">
                                <div className="quran-result-meta">
                                    {surah?.name} · الآية {ar(entry.a)}
                                </div>
                                <div className="quran-result-text">
                                    <Highlight text={entry.text} query={clean} />
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </>
    );
}
