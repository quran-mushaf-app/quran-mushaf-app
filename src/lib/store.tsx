import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocalState } from '@instinct/files';

export type ResumePoint = { s: number; a: number } | null;
export type AdhkarState = { date: string; counts: Record<string, number> };

export type SettingsValue = {
    bookmarks: string[];
    toggleBookmark: (key: string) => void;
    isBookmarked: (key: string) => boolean;
    resume: ResumePoint;
    saveResume: (surah: number, ayah: number) => void;
    reciterId: string;
    setReciterId: (id: string) => void;
    fontStep: number;
    setFontStep: (step: number) => void;
    skin: 'ios' | 'classic' | 'paper';
    setSkin: (skin: 'ios' | 'classic' | 'paper') => void;
    mushafPage: number;
    setMushafPage: (page: number) => void;
    adhkar: AdhkarState;
    countDhikr: (key: string, total: number) => void;
    resetAdhkar: (prefix: string) => void;
    storageNote: string | null;
    storageReady: boolean;
};

const Ctx = createContext<SettingsValue | null>(null);

function today() {
    return new Date().toLocaleDateString('en-CA');
}

function usePersistent<T>(key: string, initial: T) {
    const [stored, write, saved] = useLocalState<T>(key, initial);
    const [value, setValue] = useState<T>(initial);
    const ref = useRef<T>(initial);
    const hydrated = useRef(false);
    const ready = Boolean(saved && (saved as { ready?: boolean }).ready);

    useEffect(() => {
        if (!ready || hydrated.current) return;
        hydrated.current = true;
        if (stored !== null && stored !== undefined) {
            ref.current = stored as T;
            setValue(stored as T);
        }
    }, [ready, stored]);

    const update = useCallback(
        (next: T | ((prev: T) => T)) => {
            const resolved = typeof next === 'function' ? (next as (prev: T) => T)(ref.current) : next;
            ref.current = resolved;
            setValue(resolved);
            if (ready) write(resolved);
        },
        [ready, write],
    );

    const note = (saved as { message?: string } | undefined)?.message ?? null;
    return [value, update, ready, note] as const;
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const [bookmarks, setBookmarks, bookmarksReady, bookmarksNote] = usePersistent<string[]>('quran.bookmarks.v2', []);
    const [resume, setResume, resumeReady, resumeNote] = usePersistent<ResumePoint>('quran.resume.v2', null);
    const [reciterId, setReciter, reciterReady, reciterNote] = usePersistent<string>('quran.reciter.v2', 'alafasy');
    const [adhkar, setAdhkar, adhkarReady, adhkarNote] = usePersistent<AdhkarState>('quran.adhkar.v2', { date: today(), counts: {} });
    const [fontStep, setFontStepValue, fontReady, fontNote] = usePersistent<number>('quran.font.v3', 1);
    const [skin, setSkinValue, themeReady, themeNote] = usePersistent<'ios' | 'classic' | 'paper'>('quran.skin.v1', 'ios');
    const [mushafPage, setMushafPageValue, pageReady, pageNote] = usePersistent<number>('quran.page.v1', 1);

    const toggleBookmark = useCallback(
        (key: string) => {
            setBookmarks((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
        },
        [setBookmarks],
    );

    const isBookmarked = useCallback((key: string) => bookmarks.includes(key), [bookmarks]);

    const saveResume = useCallback(
        (surah: number, ayah: number) => {
            setResume((current) => (current && current.s === surah && current.a === ayah ? current : { s: surah, a: ayah }));
        },
        [setResume],
    );

    const countDhikr = useCallback(
        (key: string, total: number) => {
            setAdhkar((current) => {
                const base = current.date === today() ? current.counts : {};
                const done = Math.min(total, (base[key] || 0) + 1);
                return { date: today(), counts: { ...base, [key]: done } };
            });
        },
        [setAdhkar],
    );

    const resetAdhkar = useCallback(
        (prefix: string) => {
            setAdhkar((current) => {
                const counts: Record<string, number> = {};
                Object.entries(current.counts).forEach(([key, value]) => {
                    if (!key.startsWith(`${prefix}:`)) counts[key] = value;
                });
                return { date: today(), counts };
            });
        },
        [setAdhkar],
    );

    const value = useMemo<SettingsValue>(
        () => ({
            bookmarks,
            toggleBookmark,
            isBookmarked,
            resume,
            saveResume,
            reciterId,
            setReciterId: setReciter,
            fontStep,
            setFontStep: (step: number) => setFontStepValue(Math.max(0, Math.min(3, Math.round(step)))),
            skin,
            setSkin: setSkinValue,
            mushafPage,
            setMushafPage: (page: number) => setMushafPageValue(Math.max(1, Math.min(604, Math.round(page)))),
            adhkar: adhkar.date === today() ? adhkar : { date: today(), counts: {} },
            countDhikr,
            resetAdhkar,
            storageReady: bookmarksReady && resumeReady && reciterReady && adhkarReady && fontReady && themeReady && pageReady,
            storageNote: bookmarksNote || resumeNote || reciterNote || adhkarNote || fontNote || themeNote || pageNote,
        }),
        [bookmarks, toggleBookmark, isBookmarked, resume, saveResume, reciterId, setReciter, fontStep, setFontStepValue, skin, setSkinValue, mushafPage, setMushafPageValue, adhkar, countDhikr, resetAdhkar, bookmarksReady, resumeReady, reciterReady, adhkarReady, fontReady, themeReady, pageReady, bookmarksNote, resumeNote, reciterNote, adhkarNote, fontNote, themeNote, pageNote],
    );

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): SettingsValue {
    const value = useContext(Ctx);
    if (!value) throw new Error('settings provider missing');
    return value;
}
