import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ar, SURAHS, surahOf } from '../lib/quran';
import surahNames from '../data/suranames.json';
import { PAGES, parseKey, PAGE_COUNT } from '../lib/pages';
import { loadPage, loadPageFont, pageFontFamily, prefetchPage, prefetchPageFont, setCurrentPage, type QcfPage, type QcfWord } from '../lib/qcf';
import { AyahSheet } from './AyahSheet';
import { ReciterSheet } from './ReciterPicker';
import { reciterById } from '../lib/reciters';
import { useSettings } from '../lib/store';
import { getState as getPlayerState, playFrom, subscribe as subscribePlayer, toggle as togglePlayer } from '../lib/player';

type Row = { kind: 'band'; text: string } | { kind: 'basmala' } | { kind: 'line'; words: QcfWord[] };


function BandOrnament({ flip }: { flip?: boolean }) {
    return (
        <svg className={flip ? 'q-band-orn is-flip' : 'q-band-orn'} viewBox="0 0 86 42" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round">
                <path d="M84 21c-8 0-10-8-17-8-5 0-8 3.4-8 8s3 8 8 8c3.4 0 5.6-2 5.6-4.4 0-2-1.6-3.4-3.4-3.4" />
                <path d="M59 21c-9 0-11 9-19 9-6 0-9-4-14-4" />
                <path d="M59 21c-9 0-11-9-19-9-6 0-9 4-14 4" />
                <path d="M26 21H10" />
            </g>
            <g fill="currentColor">
                <ellipse cx="70" cy="8.5" rx="6" ry="2.6" transform="rotate(-28 70 8.5)" />
                <ellipse cx="70" cy="33.5" rx="6" ry="2.6" transform="rotate(28 70 33.5)" />
                <ellipse cx="48" cy="9" rx="5" ry="2.2" transform="rotate(30 48 9)" />
                <ellipse cx="48" cy="33" rx="5" ry="2.2" transform="rotate(-30 48 33)" />
                <ellipse cx="33" cy="13" rx="3.6" ry="1.6" transform="rotate(-40 33 13)" />
                <ellipse cx="33" cy="29" rx="3.6" ry="1.6" transform="rotate(40 33 29)" />
                <ellipse cx="60" cy="16" rx="3.2" ry="1.4" transform="rotate(20 60 16)" />
                <ellipse cx="60" cy="26" rx="3.2" ry="1.4" transform="rotate(-20 60 26)" />
                <circle cx="40" cy="21" r="2.1" />
                <circle cx="17" cy="21" r="1.7" />
            </g>
        </svg>
    );
}

function UthmaniFallback({
    start,
    end,
    onOpen,
}: {
    start: { s: number; a: number };
    end: { s: number; a: number };
    onOpen: (key: string, tab: 'actions' | 'words') => void;
}) {
    const blocks: React.ReactNode[] = [];
    for (let s = start.s; s <= end.s; s += 1) {
        const surah = surahOf(s);
        if (!surah) continue;
        const from = s === start.s ? start.a : 1;
        const to = s === end.s ? end.a : surah.count;
        if (s !== start.s || start.a === 1) {
            const named = (surahNames as Record<string, string>)[String(s)];
            blocks.push(
                <div className="q-line is-band-row" key={`ub${s}`}>
                    <span className="q-surah-band">
                        <BandOrnament />
                        <span className="q-band-name">{named || `سورة ${surah.name}`}</span>
                        <BandOrnament flip />
                    </span>
                </div>,
            );
            if (s !== 9 && s !== 1) {
                blocks.push(
                    <div className="q-line is-basmala-row" key={`um${s}`}>
                        <span className="q-basmala-line">{SURAHS[0].ayahs[0]}</span>
                    </div>,
                );
            }
        }
        for (let a = from; a <= to; a += 1) {
            const text = surah.ayahs[a - 1] || '';
            if (!text) continue;
            blocks.push(
                <p className="q-uthmani-ayah" key={`ua${s}:${a}`}>
                    <span>{text}</span>{' '}
                    <button type="button" className="q-uthmani-num" onClick={() => onOpen(`${s}:${a}`, 'actions')} aria-label={`الآية ${s}:${a}`}>
                        {ar(a)}
                    </button>
                </p>,
            );
        }
    }
    return <div className="q-lines is-uthmani">{blocks}</div>;
}

export function MushafView({ page, onPage }: { page: number; onPage: (page: number) => void }) {
    const [sheet, setSheet] = useState<{ s: number; a: number; tab: 'actions' | 'words' | 'tafsir' } | null>(null);
    const { fontStep, setFontStep, saveResume, reciterId } = useSettings();
    const player = useSyncExternalStore(subscribePlayer, getPlayerState, getPlayerState);
    const playingKey = player.surah && player.ayah ? `${player.surah}:${player.ayah}` : '';
    const data = PAGES[String(page)];
    const linesRef = useRef<HTMLDivElement>(null);
    const [ready, setReady] = useState(0);
    const [fontError, setFontError] = useState(false);
    const [retry, setRetry] = useState(0);
    const [loaded, setLoaded] = useState<{ page: number; data: QcfPage } | null>(null);
    const pageData = loaded && loaded.page === page ? loaded.data : null;
    const [reciterOpen, setReciterOpen] = useState(false);

    const rows = useMemo<Row[]>(() => {
        if (!pageData) return [];
        const out: Row[] = [];
        const banded = new Set<number>();
        Object.keys(pageData)
            .sort((a, b) => Number(a) - Number(b))
            .forEach((line) => {
                const words = pageData[line];
                const first = words[0];
                if (first && !first.e) {
                    const { s, a } = parseKey(first.k);
                    if (a === 1 && s !== 1 && !banded.has(s)) {
                        banded.add(s);
                        const named = (surahNames as Record<string, string>)[String(s)];
                        out.push({ kind: 'band', text: named || `سورة ${SURAHS[s - 1]?.name || ''}` });
                        if (s !== 9) out.push({ kind: 'basmala' });
                    }
                }
                out.push({ kind: 'line', words });
            });
        return out;
    }, [page, pageData]);

    useEffect(() => {
        if (!data) return;
        const first = parseKey(data.v);
        saveResume(first.s, first.a);
    }, [data, saveResume]);

    useEffect(() => {
        let cancelled = false;
        prefetchPage(page + 1);
        prefetchPage(page - 1);
        loadPage(page)
            .then((data) => {
                if (!cancelled) setLoaded({ page, data });
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [page]);

    useEffect(() => {
        let cancelled = false;
        setReady(0);
        setFontError(false);
        setCurrentPage(page);
        // محاولة تانية تلقائية قبل ما نعلن فشل الخط (شبكة متعثرة مش خطأ دائم).
        const attempt = (tries: number) =>
            loadPageFont(page).catch((error) => {
                if (tries > 0) return attempt(tries - 1);
                throw error;
            });
        // تحميل مسبق للصفحتين المجاورتين يبدأ فورًا (مش بعد ما خط الصفحة الحالية يخلص)،
        // عشان التقليب يكون جاهز قبل ما المستخدم يلمس الشاشة.
        prefetchPageFont(page + 1);
        prefetchPageFont(page - 1);
        attempt(1)
            .then(() => {
                if (cancelled) return;
                setReady((value) => value + 1);
            })
            .catch(() => {
                if (cancelled) return;
                setFontError(true);
                setReady((value) => value + 1);
            });
        return () => {
            cancelled = true;
        };
    }, [page, retry]);

    useLayoutEffect(() => {
        const el = linesRef.current;
        if (!el) return;
        let busy = false;
        let lastWidth = 0;
        let frame = 0;
        const clampStep = Math.max(0, Math.min(3, fontStep));

        // نفس معادلة الضبط الأصلية (مجربة بصريًا على كل الصفحات)، بس بقراءة واحدة
        // لكل السطور قبل أي كتابة، عشان المتصفح يعمل reflow واحد مش واحد لكل سطر.
        const fit = () => {
            if (busy) return;
            busy = true;
            try {
                const rows = Array.from(el.querySelectorAll<HTMLElement>('.q-line'));
                if (!rows.length) return;
                const available = el.clientWidth;
                if (!available) return;
                const availableHeight = el.clientHeight;
                lastWidth = available;

                el.style.setProperty('--qcf-size', '40px');
                el.style.justifyContent = 'flex-start';
                for (const row of rows) {
                    row.style.transform = 'none';
                    row.style.transformOrigin = 'right center';
                    // space-between بيوزّع الكلمات على عرض السطر كامل (زي صفحة المصحف)،
                    // بدل ما السطر يزحف ناحية اليمين ويسيب فراغ شمال.
                    row.style.justifyContent = 'space-between';
                    row.style.gap = '0px';
                }

                // كل القراءات مع بعض: عرض كل سطر الطبيعي على ٤٠px + عرض السطر المتاح
                const natural: number[] = [];
                const rowWidth: number[] = [];
                const isText: boolean[] = [];
                for (const row of rows) {
                    let sum = 0;
                    const children = row.children;
                    for (let i = 0; i < children.length; i += 1) sum += (children[i] as HTMLElement).getBoundingClientRect().width;
                    natural.push(sum);
                    rowWidth.push(row.clientWidth);
                    isText.push(Boolean(row.querySelector('.q-word')));
                }

                // المقاس بيتحدد من أوسع سطر كلمات؛ سطور بانر السورة والبسملة
                // مش كلام فمش بتحدد المقاس (كانت بتصغّر الخط على الصفحات القصيرة).
                const widest = natural.reduce((max, value, index) => (isText[index] && value > max ? value : max), 0);
                if (!widest) return;
                const zoom = [0.94, 1, 1.07, 1.14][clampStep];
                let size = 40 * (available / widest) * zoom;
                el.style.setProperty('--qcf-size', `${size.toFixed(2)}px`);

                if (availableHeight > 0) {
                    for (let pass = 0; pass < 3; pass += 1) {
                        const used = el.scrollHeight;
                        if (!used || used <= availableHeight - 6) break;
                        size = size * ((availableHeight - 6) / used) * 0.998;
                        el.style.setProperty('--qcf-size', `${size.toFixed(2)}px`);
                    }
                }

                // الكلمات بتتوزّع على عرض السطر (زي صفحة المصحف)، والسطر القصير
                // بيتوسّط بدل ما يتفرّق أو يفضل مزحوق ناحية اليمين بفراغ شمال.
                const factor = size / 40;
                for (let index = 0; index < rows.length; index += 1) {
                    const items = rows[index].children.length;
                    if (items < 2) continue;
                    const rowNatural = natural[index] * factor;
                    const width = rowWidth[index];
                    if (!rowNatural || !width) continue;

                    if (rowNatural > width * 1.005) {
                        // السطر أوسع من المتاح: ضغط بسيط بدل القص.
                        rows[index].style.gap = '0px';
                        rows[index].style.justifyContent = 'flex-start';
                        rows[index].style.transform = `scaleX(${(width / rowNatural).toFixed(4)})`;
                        continue;
                    }
                    rows[index].style.transform = 'none';
                    if (!isText[index]) {
                        rows[index].style.gap = '0px';
                        continue;
                    }
                    const gaps = items - 1;
                    const needed = (width - rowNatural) / gaps;
                    if (needed <= size * 0.55) {
                        rows[index].style.gap = `${needed.toFixed(2)}px`;
                        rows[index].style.justifyContent = 'flex-start';
                    } else {
                        // فرق كبير (آخر آية في السورة): تتوسّط كلمة بكلمة طبيعية.
                        rows[index].style.gap = `${(size * 0.08).toFixed(2)}px`;
                        rows[index].style.justifyContent = 'center';
                    }
                }

                // لو الأسطر أقل من ارتفاع الصفحة، تتوزّع على الطول بدل فراغ تحت.
                if (availableHeight > 0) {
                    const used = el.scrollHeight;
                    el.style.justifyContent = used < availableHeight - 8 ? 'space-between' : 'flex-start';
                }
            } finally {
                busy = false;
            }
        };

        fit();

        const observer = new ResizeObserver(() => {
            if (busy) return;
            const width = el.clientWidth;
            if (!width || width === lastWidth) return;
            if (frame) cancelAnimationFrame(frame);
            frame = requestAnimationFrame(fit);
        });
        observer.observe(el);
        return () => {
            if (frame) cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, [rows, fontStep, ready, page]);

    const start = data ? parseKey(data.v) : { s: 1, a: 1 };
    const end = data ? parseKey(data.e) : { s: 1, a: 1 };
    const startSurah = surahOf(start.s);
    const endSurah = surahOf(end.s);
    const title = start.s === end.s || !endSurah ? startSurah?.name || '' : `${startSurah?.name || ''} - ${endSurah.name}`;

    const turn = (delta: number) => {
        const next = Math.min(PAGE_COUNT, Math.max(1, page + delta));
        if (next !== page) onPage(next);
    };

    const open = (key: string, tab: 'actions' | 'words') => {
        const { s, a } = parseKey(key);
        setSheet({ s, a, tab });
    };

    const playPage = () => {
        const firstWord = rows.find((row) => row.kind === 'line');
        const parsed = firstWord && firstWord.kind === 'line' ? parseKey(firstWord.words.find((word) => !word.e)?.k || `${start.s}:${start.a}`) : start;
        if (player.surah === parsed.s && player.ayah === parsed.a) togglePlayer();
        else playFrom(parsed.s, parsed.a);
    };

    let touchX = 0;
    let touchY = 0;

    return (
        <div className="q-mushaf">
            <div className="q-mushaf-top">
                <span className="q-mushaf-juz">الجزء {ar(data?.j || 1)}</span>
                <span className="q-mushaf-surah">{startSurah?.name || ''}</span>
                <span className="q-mushaf-pageno">صفحة {ar(page)}</span>
            </div>
            <div
                className="q-mushaf-page-area"
                onTouchStart={(event) => {
                    touchX = event.touches[0].clientX;
                    touchY = event.touches[0].clientY;
                }}
                onTouchEnd={(event) => {
                    const dx = event.changedTouches[0].clientX - touchX;
                    const dy = event.changedTouches[0].clientY - touchY;
                    if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)) return;
                    turn(dx > 0 ? -1 : 1);
                }}
            >
                {fontError ? (
                    <UthmaniFallback start={start} end={end} onOpen={open} />
                ) : !pageData || !ready ? (
                        <div className="q-lines is-loading" aria-busy="true" aria-label="جارٍ تحضير الصفحة">
                        {Array.from({ length: 9 }).map((_, index) => (
                            <span key={index} className="q-skel-line" style={{ width: `${72 + ((index * 11) % 26)}%` }} />
                        ))}
                    </div>
                ) : (
                <div data-page={page} className="q-lines is-qcf" ref={linesRef} style={{ fontFamily: `'${pageFontFamily(page)}', 'QuranHafs', serif` }}>
                    {rows.map((row, rowIndex) => {
                        if (row.kind === 'band') {
                            return (
                                <div className="q-line is-band-row" key={`b${rowIndex}`}>
                                    <span className="q-surah-band">
                                        <BandOrnament />
                                        <span className="q-band-name">{row.text}</span>
                                        <BandOrnament flip />
                                    </span>
                                </div>
                            );
                        }
                        if (row.kind === 'basmala') {
                            return (
                                <div className="q-line is-basmala-row" key={`m${rowIndex}`}>
                                    <span className="q-basmala-line">{SURAHS[0].ayahs[0]}</span>
                                </div>
                            );
                        }
                        return (
                            <div className="q-line" key={`l${rowIndex}`}>
                                {row.words.map((word, wordIndex) =>
                                    word.e ? (
                                        <button
                                            key={`e${wordIndex}`}
                                            type="button"
                                            className="q-ayah-num"
                                            onClick={() => open(word.k, 'actions')}
                                            aria-label={`الآية ${word.k}`}
                                        >
                                            {word.t}
                                        </button>
                                    ) : (
                                        <button
                                            key={`w${wordIndex}`}
                                            type="button"
                                            className={`q-word${word.k === playingKey ? ' is-playing' : ''}`}
                                            data-ayah={word.k}
                                            onClick={() => open(word.k, 'words')}
                                        >
                                            {word.t}
                                        </button>
                                    ),
                                )}
                            </div>
                        );
                    })}
                </div>
                )}
            </div>

            {fontError ? (
                <div className="q-font-error">
                    <span>خط صفحة المصحف مش متحمّل، فبيتعرض النص العثماني بالخط البديل.</span>
                    <button type="button" className="q-font-retry" onClick={() => setRetry((value) => value + 1)}>
                        إعادة المحاولة
                    </button>
                </div>
            ) : null}

            <button type="button" className="q-reciter-bar" onClick={() => setReciterOpen(true)} aria-label="اختيار القارئ">
                <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" fill="none" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
                <span className="q-reciter-label">القارئ</span>
                <span className="q-reciter-name">{reciterById(reciterId).name}</span>
                <span className="q-reciter-chev" aria-hidden="true">‹</span>
            </button>

            <ReciterSheet open={reciterOpen} onClose={() => setReciterOpen(false)} />

            <div className="q-page-foot">
                <input
                    type="range"
                    className="q-scrub"
                    min={1}
                    max={PAGE_COUNT}
                    value={page}
                    onChange={(event) => onPage(Number(event.target.value))}
                    aria-label="الانتقال إلى صفحة"
                />
                <div className="q-foot-row">
                    <button
                        type="button"
                        className="q-foot-play"
                        onClick={playPage}
                        aria-label={player.status === 'playing' ? 'إيقاف مؤقت' : 'تشغيل الصفحة'}
                    >
                        {player.status === 'playing' ? (
                            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                                <rect x="7" y="5" width="3.4" height="14" rx="1.2" fill="currentColor" />
                                <rect x="13.6" y="5" width="3.4" height="14" rx="1.2" fill="currentColor" />
                            </svg>
                        ) : (
                            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M8 5.5v13l11-6.5-11-6.5z" fill="currentColor" />
                            </svg>
                        )}
                    </button>
                    <span className="q-font-btns">
                        <button type="button" className="q-font-btn" onClick={() => setFontStep(Math.max(0, fontStep - 1))} aria-label="تصغير الخط">
                            أ−
                        </button>
                        <button type="button" className="q-font-btn" onClick={() => setFontStep(Math.min(3, fontStep + 1))} aria-label="تكبير الخط">
                            أ+
                        </button>
                    </span>
                    <span className="q-foot-juz">الجزء {ar(data?.j || 1)}</span>
                    <span className="q-foot-page">صفحة {ar(page)}</span>
                    <span className="q-foot-surah">{title}</span>
                </div>
            </div>

            {sheet ? (
                <AyahSheet open onClose={() => setSheet(null)} surah={sheet.s} ayah={sheet.a} initial={sheet.tab} />
            ) : null}
        </div>
    );
}
