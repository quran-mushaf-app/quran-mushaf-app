import React from 'react';
import { ar, ayahText, surahOf } from '../lib/quran';
import { getProgress, getState, seek, step, subscribe, subscribeProgress, toggle } from '../lib/player';
import { reciterById } from '../lib/reciters';
import { pageForVerse } from '../lib/pages';
import { ReciterSheet } from './ReciterPicker';

function two(value: number) {
    return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

function clock(seconds: number) {
    if (!Number.isFinite(seconds) || seconds <= 0) return '٠:٠٠';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return ar(`${m}:${two(s)}`);
}

function initials(name: string) {
    const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
    return parts
        .slice(0, 2)
        .map((p) => p.replace(/^ال/, '')[0] || p[0])
        .join('');
}

export function PlayerSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
    const state = React.useSyncExternalStore(subscribe, getState, getState);
    const progress = React.useSyncExternalStore(subscribeProgress, getProgress, getProgress);
    const [reciterOpen, setReciterOpen] = React.useState(false);

    if (!open || !state.surah || !state.ayah) return null;

    const surah = surahOf(state.surah);
    const reciter = reciterById(state.reciterId);
    const text = ayahText(state.surah, state.ayah);
    const page = pageForVerse(state.surah, state.ayah);
    const duration = progress.duration || 0;
    const remaining = duration ? duration - progress.position : 0;
    const percent = duration ? Math.min(100, (progress.position / duration) * 100) : 0;

    return (
        <>
            <div className="q-player-backdrop" onClick={onClose} role="presentation" />
            <div className="q-player-sheet" role="dialog" aria-modal="true" aria-label="شاشة الاستماع">
                <button type="button" className="q-player-collapse" onClick={onClose} aria-label="تصغير شاشة الاستماع">
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>

                <div className="q-player-head">
                    <div className="q-player-avatar" aria-hidden="true">
                        <span>{initials(reciter.name)}</span>
                    </div>
                    <div className="q-player-meta">
                        <div className="q-player-range">
                            سورة {surah ? surah.name : ''} · الآية {ar(state.ayah)}
                            {page ? ` · صفحة ${ar(page)}` : ''}
                        </div>
                        <div className="q-player-name">{reciter.name}</div>
                    </div>
                </div>

                <div className="q-player-ayah">
                    <span className="q-player-ayah-text">{text}</span>
                </div>

                <div className="q-player-progress">
                    <input
                        type="range"
                        className="q-player-range-input"
                        min={0}
                        max={duration || 1}
                        step={0.5}
                        value={Math.min(progress.position, duration || 1)}
                        onChange={(event) => seek(Number(event.target.value))}
                        aria-label="موضع التلاوة"
                        style={{ ['--q-fill' as string]: `${percent}%` }}
                    />
                    <div className="q-player-times">
                        <span>{clock(progress.position)}</span>
                        <span>{duration ? `-${clock(remaining)}` : '—'}</span>
                    </div>
                </div>

                <div className="q-player-controls">
                    <button type="button" className="q-player-side" onClick={() => step(1)} aria-label="الآية التالية">
                        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 5.5v13l9-6.5-9-6.5z" fill="currentColor" />
                            <rect x="17" y="5.5" width="2.2" height="13" rx="1" fill="currentColor" />
                        </svg>
                    </button>
                    <button type="button" className="q-player-play" onClick={toggle} aria-label={state.status === 'playing' ? 'إيقاف مؤقت' : 'تشغيل'}>
                        {state.status === 'playing' ? (
                            <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
                                <rect x="6.5" y="4.5" width="4" height="15" rx="1.4" fill="currentColor" />
                                <rect x="13.5" y="4.5" width="4" height="15" rx="1.4" fill="currentColor" />
                            </svg>
                        ) : (
                            <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M7 4.5v15l13-7.5L7 4.5z" fill="currentColor" />
                            </svg>
                        )}
                    </button>
                    <button type="button" className="q-player-side" onClick={() => step(-1)} aria-label="الآية السابقة">
                        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M18 5.5v13l-9-6.5 9-6.5z" fill="currentColor" />
                            <rect x="4.8" y="5.5" width="2.2" height="13" rx="1" fill="currentColor" />
                        </svg>
                    </button>
                </div>

                <button type="button" className="q-player-reciter" onClick={() => setReciterOpen(true)}>
                    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" fill="none" stroke="currentColor" strokeWidth="1.7" />
                        <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                    تغيير الشيخ
                </button>

                {state.message ? <div className="q-player-note">{state.message}</div> : null}
            </div>

            <ReciterSheet open={reciterOpen} onClose={() => setReciterOpen(false)} />
        </>
    );
}
