import React, { useEffect, useState } from 'react';
import { cleanLemma, loadWords, rootLetters, type WordInfo } from '../lib/words';

export function WordPanel({ surah, ayah }: { surah: number; ayah: number }) {
    const [words, setWords] = useState<WordInfo[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [active, setActive] = useState<number | null>(null);

    useEffect(() => {
        let alive = true;
        setWords(null);
        setError(null);
        setActive(null);
        loadWords(surah, ayah)
            .then((result) => {
                if (alive) setWords(result);
            })
            .catch(() => {
                if (alive) setError('تعذّر تحميل معاني الكلمات. يحتاج اتصالًا بالإنترنت.');
            });
        return () => {
            alive = false;
        };
    }, [surah, ayah]);

    const current = active !== null && words ? words[active] : null;

    return (
        <div>
            <div className="quran-label" style={{ marginBottom: 6 }}>
                الكلمة كلمة
            </div>

            {error ? <p className="quran-muted">{error}</p> : null}
            {!error && !words ? <p className="quran-muted">جارٍ التحميل…</p> : null}

            {words ? (
                <>
                    <div className="quran-words">
                        {words.map((word, index) => (
                            <button
                                key={index}
                                type="button"
                                className={`quran-word${active === index ? ' is-on' : ''}`}
                                onClick={() => setActive(active === index ? null : index)}
                            >
                                {word.text}
                            </button>
                        ))}
                    </div>
                    <div className="quran-word-detail">
                        {current ? (
                            <>
                                <div className="quran-word-row">
                                    <span className="quran-fact-label">النطق</span>
                                    <span className="quran-word-translit" dir="ltr">
                                        {current.translit || 'غير متاح'}
                                    </span>
                                </div>
                                <div className="quran-word-row">
                                    <span className="quran-fact-label">الجذر</span>
                                    <span className="quran-word-root">{current.root ? rootLetters(current.root) : 'لا يوجد جذر (كلمة أداة)'}</span>
                                </div>
                                <div className="quran-word-row">
                                    <span className="quran-fact-label">النوع</span>
                                    <span className="quran-word-root">{current.pos || 'غير متاح'}</span>
                                </div>
                                <div className="quran-word-row">
                                    <span className="quran-fact-label">الأصل</span>
                                    <span className="quran-word-root">{cleanLemma(current.lemma) || 'غير متاح'}</span>
                                </div>
                                {current.gloss ? (
                                    <div className="quran-word-gloss">
                                        <span className="quran-fact-label">المعنى</span>
                                        <span className="quran-word-gloss-text">{current.gloss}</span>
                                        {current.glossSource ? <span className="quran-word-gloss-src">{current.glossSource}</span> : null}
                                    </div>
                                ) : null}
                            </>
                        ) : (
                            <span className="quran-muted">اضغط أي كلمة لترى نطقها وجذرها.</span>
                        )}
                    </div>
                    <p className="quran-muted" style={{ fontSize: 12 }}>
النطق والجذر والنوع والأصل من مدونة القرآن العربي. والمعنى معنى الجذر من المعاجم: المفردات للراغب الأصفهاني، تاج العروس، الصحاح، القاموس المحيط.
                    </p>
                </>
            ) : null}
        </div>
    );
}
