import React, { useCallback, useState, useSyncExternalStore } from 'react';
import { ar, ayahText, surahOf } from '../lib/quran';
import { RECITERS, reciterById } from '../lib/reciters';
import {
    downloadSurah,
    getProgress,
    getState,
    play,
    setRate,
    setReciter,
    step,
    subscribe,
    subscribeProgress,
    toggle,
    toggleRepeat,
} from '../lib/player';
import { useSettings } from '../lib/store';

function PlayIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5.5v13l11-6.5-11-6.5z" fill="currentColor" />
        </svg>
    );
}

function PauseIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="7" y="5" width="3.4" height="14" rx="1.2" fill="currentColor" />
            <rect x="13.6" y="5" width="3.4" height="14" rx="1.2" fill="currentColor" />
        </svg>
    );
}

function StepIcon({ forward }: { forward: boolean }) {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d={forward ? 'M6 5.5v13l9-6.5-9-6.5z' : 'M18 5.5v13l-9-6.5 9-6.5z'} fill="currentColor" />
            <rect x={forward ? 17 : 4.5} y="5.5" width="2.2" height="13" rx="1" fill="currentColor" />
        </svg>
    );
}

function Spinner() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className="quran-spin">
            <circle cx="12" cy="12" r="8" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2.4" fill="none" />
            <path d="M12 4a8 8 0 0 1 8 8" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </svg>
    );
}

export function PlayerBar({ surah }: { surah: number }) {
    const s = surahOf(surah);
    const state = useSyncExternalStore(subscribe, getState, getState);
    const progress = useSyncExternalStore(subscribeProgress, getProgress, getProgress);
    const { reciterId, setReciterId, resume } = useSettings();
    const [download, setDownload] = useState<{ done: number; total: number } | null>(null);

    const current = state.surah === surah && state.ayah ? state.ayah : null;
    const reciter = reciterById(state.reciterId);
    const playing = state.status === 'playing' && state.surah === surah;

    const start = useCallback(() => {
        if (current) {
            toggle();
            return;
        }
        const from = resume && resume.s === surah ? resume.a : 1;
        void play(surah, from);
    }, [current, resume, surah]);

    const beginDownload = useCallback(async () => {
        setDownload({ done: 0, total: s?.count || 0 });
        await downloadSurah(surah, (done, total) => setDownload({ done, total }));
    }, [s, surah]);

    if (!s) return null;

    const percent = progress.duration ? Math.min(100, (progress.position / progress.duration) * 100) : 0;

    return (
        <div className="quran-player">
            <div className="quran-player-controls">
                <button type="button" className="quran-btn-icon" onClick={() => step(-1)} aria-label="الآية السابقة">
                    <StepIcon forward={false} />
                </button>
                <button type="button" className="quran-play" onClick={start} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}>
                    {state.status === 'loading' && state.surah === surah ? <Spinner /> : playing ? <PauseIcon /> : <PlayIcon />}
                </button>
                <button type="button" className="quran-btn-icon" onClick={() => step(1)} aria-label="الآية التالية">
                    <StepIcon forward />
                </button>
            </div>

            <div className="quran-player-info">
                <div className="quran-player-line">{reciter.name}</div>
                <div className="quran-player-sub">
                    {current ? `الآية ${ar(current)} من ${ar(s.count)}` : `${s.name} · ${ar(s.count)} آية`}
                </div>
            </div>

            <div className="quran-progress" aria-hidden="true">
                <div className="quran-progress-fill" style={{ width: `${percent}%` }} />
            </div>

            {current ? (
                <p className="quran-muted" style={{ fontFamily: "'Quran', serif", fontSize: 'calc(19px * var(--quran-scale, 1))', lineHeight: 1.9 }}>
                    {ayahText(surah, current)}
                </p>
            ) : null}

            {state.message ? <div className="quran-note">{state.message}</div> : null}

            <div className="quran-chips" role="group" aria-label="اختيار القارئ">
                {RECITERS.map((r) => (
                    <button
                        key={r.id}
                        type="button"
                        className={`quran-chip${r.id === reciterId ? ' is-on' : ''}`}
                        onClick={() => {
                            setReciterId(r.id);
                            setReciter(r.id);
                        }}
                    >
                        {r.name}
                    </button>
                ))}
            </div>

            <div className="quran-chips" role="group" aria-label="خيارات التشغيل">
                <button type="button" className={`quran-chip${state.repeat ? ' is-on' : ''}`} onClick={toggleRepeat}>
                    تكرار الآية
                </button>
                {[
                    { rate: 0.75, label: 'أبطأ' },
                    { rate: 1, label: 'عادي' },
                    { rate: 1.25, label: 'أسرع' },
                ].map((option) => (
                    <button
                        key={option.rate}
                        type="button"
                        className={`quran-chip${state.rate === option.rate ? ' is-on' : ''}`}
                        onClick={() => setRate(option.rate)}
                    >
                        {option.label}
                    </button>
                ))}
                <button type="button" className="quran-chip" onClick={beginDownload} disabled={download !== null && download.done < download.total}>
                    {download === null
                        ? 'تحميل صوت السورة'
                        : download.done < download.total
                          ? `جارٍ التحميل ${ar(download.done)}/${ar(download.total)}`
                          : 'تم التحميل لهذه الجلسة'}
                </button>
            </div>
        </div>
    );
}
