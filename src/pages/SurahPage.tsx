import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { CopyButton, Link } from '@instinct/files';
import { useParams } from 'react-router-dom';
import { ar, ayahText, loadTafsir, surahOf, tafsirText, verseKey, SURAHS } from '../lib/quran';
import { getState, play, subscribe, unlock } from '../lib/player';
import { useSettings } from '../lib/store';
import { PlayerBar } from '../components/PlayerBar';
import { FontSizeControl } from '../components/FontSizeControl';
import { WordPanel } from '../components/WordPanel';

function AyahDetails({ surah, ayah }: { surah: number; ayah: number }) {
    const { isBookmarked, toggleBookmark } = useSettings();
    const key = verseKey(surah, ayah);
    const marked = isBookmarked(key);
    const s = surahOf(surah);
    const [, bumpTafsir] = useState(0);
    useEffect(() => {
        let live = true;
        loadTafsir(surah).then(() => {
            if (live) bumpTafsir((n) => n + 1);
        });
        return () => {
            live = false;
        };
    }, [surah]);
    const copy = `${ayahText(surah, ayah)} (${s ? s.name : ''}: ${ar(ayah)})`;

    return (
        <>
            <div>
                <div className="quran-label" style={{ marginBottom: 6 }}>
                    تفسير الميسر
                </div>
                <p className="quran-tafsir">{tafsirText(surah, ayah) || 'جارٍ تحميل التفسير…'}</p>
            </div>
            <WordPanel surah={surah} ayah={ayah} />
            <div className="quran-panel-actions">
                <button
                    type="button"
                    className="quran-btn is-primary"
                    onClick={() => {
                        unlock();
                        void play(surah, ayah);
                    }}
                >
                    استماع
                </button>
                <button type="button" className={`quran-btn${marked ? ' is-on' : ''}`} onClick={() => toggleBookmark(key)}>
                    {marked ? 'إزالة الإشارة' : 'إشارة'}
                </button>
                <CopyButton text={copy} label="نسخ الآية" />
            </div>
        </>
    );
}

const AyahList = React.memo(function AyahList({
    surah,
    open,
    playing,
    onToggle,
}: {
    surah: number;
    open: number | null;
    playing: number | null;
    onToggle: (ayah: number) => void;
}) {
    const s = surahOf(surah);
    if (!s) return null;
    return (
        <div className="quran-ayahs">
            {s.ayahs.map((text, index) => {
                const num = index + 1;
                const isOpen = open === num;
                const isPlaying = playing === num;
                return (
                    <div key={num}>
                        <button
                            type="button"
                            className={`quran-ayah${isOpen ? ' is-open' : ''}${isPlaying ? ' is-playing' : ''}`}
                            aria-expanded={isOpen}
                            onClick={() => onToggle(num)}
                        >
                            <span className="quran-ayah-text">{text}</span>
                            <span className="quran-ayah-num">{ar(num)}</span>
                        </button>
                        {isOpen ? (
                            <div className="quran-panel">
                                <AyahDetails surah={surah} ayah={num} />
                            </div>
                        ) : null}
                    </div>
                );
            })}
        </div>
    );
});

export function SurahPage() {
    const params = useParams();
    const surahNo = Number(params.n);
    const focus = params.a ? Number(params.a) : null;
    const s = surahOf(surahNo);
    const [open, setOpen] = useState<number | null>(focus);
    const player = useSyncExternalStore(subscribe, getState, getState);
    const { saveResume } = useSettings();

    useEffect(() => {
        if (focus) setOpen(focus);
    }, [focus, surahNo]);

    useEffect(() => {
        if (!s) return;
        saveResume(s.n, focus && focus >= 1 && focus <= s.count ? focus : 1);
    }, [s, focus, saveResume]);

    useEffect(() => {
        if (!s || player.surah !== s.n || !player.ayah) return;
        saveResume(s.n, player.ayah);
    }, [player.surah, player.ayah, s, saveResume]);

    const toggle = useCallback((ayah: number) => {
        setOpen((current) => (current === ayah ? null : ayah));
    }, []);

    const basmala = useMemo(() => (s && s.basmala ? SURAHS[0].ayahs[0] : null), [s]);

    if (!s) {
        return (
            <>
                <h1 className="quran-h1">السورة غير موجودة</h1>
                <Link className="quran-btn" to="/">
                    رجوع إلى الفهرس
                </Link>
            </>
        );
    }

    const playing = player.surah === s.n && player.ayah ? player.ayah : null;
    const focusAyah = focus && focus >= 1 && focus <= s.count ? focus : null;

    return (
        <>
            <div className="quran-crumbs">
                <Link to="/">الفهرس</Link>
                <span>·</span>
                <span>سورة {s.name}</span>
            </div>

            <div className="quran-surah-head">
                <h1 className="quran-surah-name">سورة {s.name}</h1>
                <p className="quran-sub">
                    {s.place} · {ar(s.count)} آية
                </p>
            </div>

            {basmala ? <p className="quran-basmala">{basmala}</p> : null}

            <PlayerBar surah={s.n} />

            <FontSizeControl />

            {focusAyah ? (
                <div className="quran-focus">
                    <div className="quran-label">
                        سورة {s.name} · الآية {ar(focusAyah)}
                    </div>
                    <p className="quran-ayah-text" style={{ margin: 0 }}>
                        {s.ayahs[focusAyah - 1]}
                    </p>
                    <AyahDetails surah={s.n} ayah={focusAyah} />
                </div>
            ) : null}

            <AyahList surah={s.n} open={open} playing={playing} onToggle={toggle} />
        </>
    );
}
