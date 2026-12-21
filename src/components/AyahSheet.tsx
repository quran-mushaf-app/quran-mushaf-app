import React, { useEffect, useState } from 'react';
import { ar, ayahText, loadTafsir, surahOf, tafsirText, verseKey } from '../lib/quran';
import { playFrom, playSingle } from '../lib/player';
import { useSettings } from '../lib/store';
import { Sheet } from './Sheet';
import { WordPanel } from './WordPanel';
import { loadIrab } from '../lib/irab';
import { loadWajiz } from '../lib/wajiz';

type Tab = 'actions' | 'tafsir' | 'wajiz' | 'english' | 'words' | 'irab';

const TABS: { id: Tab; label: string }[] = [
    { id: 'actions', label: 'خيارات' },
    { id: 'tafsir', label: 'الميسر' },
    { id: 'wajiz', label: 'الوجيز' },
    { id: 'english', label: 'English' },
    { id: 'words', label: 'الكلمات' },
    { id: 'irab', label: 'الإعراب' },
];

const translations = new Map<string, string>();

function useEnglish(surah: number, ayah: number) {
    const key = `${surah}:${ayah}`;
    const [text, setText] = useState<string | null>(translations.get(key) ?? null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (translations.has(key)) {
            setText(translations.get(key) as string);
            return;
        }
        let alive = true;
        setText(null);
        setFailed(false);
        fetch(`https://api.quran.com/api/v4/verses/by_key/${key}?translations=20`, { mode: 'cors' })
            .then((response) => response.json())
            .then((data) => {
                const value = data?.verse?.translations?.[0]?.text || '';
                translations.set(key, value);
                if (alive) setText(value);
            })
            .catch(() => {
                if (alive) setFailed(true);
            });
        return () => {
            alive = false;
        };
    }, [key]);

    return { text, failed };
}

function useIrab(surah: number, ayah: number) {
    const [text, setText] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let alive = true;
        setText(null);
        setFailed(false);
        loadIrab(surah, ayah)
            .then((value) => {
                if (alive) setText(value);
            })
            .catch(() => {
                if (alive) setFailed(true);
            });
        return () => {
            alive = false;
        };
    }, [surah, ayah]);
    return { text, failed };
}

function useWajiz(surah: number, ayah: number) {
    const [text, setText] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let alive = true;
        setText(null);
        setFailed(false);
        loadWajiz(surah, ayah)
            .then((value) => {
                if (alive) setText(value);
            })
            .catch(() => {
                if (alive) setFailed(true);
            });
        return () => {
            alive = false;
        };
    }, [surah, ayah]);
    return { text, failed };
}

function Icon({ name }: { name: string }) {
    const paths: Record<string, React.ReactNode> = {
        play: <path d="M8 5.5v13l11-6.5-11-6.5z" fill="currentColor" />,
        queue: (
            <>
                <path d="M8 5.5v13l11-6.5-11-6.5z" fill="currentColor" />
                <rect x="4" y="5" width="2" height="14" rx="1" fill="currentColor" />
            </>
        ),
        copy: (
            <>
                <rect x="8" y="8" width="11" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M16 5H7a2 2 0 0 0-2 2v9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </>
        ),
        share: (
            <>
                <path d="M12 16V4m0 0L8 8m4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M5 14v5h14v-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </>
        ),
        bookmark: <path d="M7 4h10v17l-5-4-5 4V4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />,
        select: (
            <>
                <path d="M5 8V5h3M16 5h3v3M19 16v3h-3M8 19H5v-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M12 8v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </>
        ),
    };
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="q-action-icon">
            {paths[name]}
        </svg>
    );
}

export function AyahSheet({
    open,
    onClose,
    surah,
    ayah,
    initial = 'actions',
}: {
    open: boolean;
    onClose: () => void;
    surah: number;
    ayah: number;
    initial?: Tab;
}) {
    const [tab, setTab] = useState<Tab>(initial);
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
    const { isBookmarked, toggleBookmark, saveResume } = useSettings();
    const english = useEnglish(surah, ayah);
    const irab = useIrab(surah, ayah);
    const wajiz = useWajiz(surah, ayah);
    const s = surahOf(surah);

    useEffect(() => {
        if (open) setTab(initial);
    }, [open, initial, surah, ayah]);

    if (!s) return null;
    const key = verseKey(surah, ayah);
    const marked = isBookmarked(key);
    const plain = `${ayahText(surah, ayah)} (${s.name}: ${ar(ayah)})`;

    const copy = () => {
        try {
            void navigator.clipboard?.writeText(plain);
        } catch {
            /* المتصفح قد يمنع النسخ داخل الإطار */
        }
    };

    const share = () => {
        const nav = navigator as Navigator & { share?: (data: { text: string }) => Promise<void> };
        if (nav.share) {
            void nav.share({ text: plain }).catch(() => copy());
            return;
        }
        copy();
    };

    const select = () => {
        const node = document.querySelector(`[data-ayah="${key}"]`);
        if (!node) return;
        const range = document.createRange();
        range.selectNodeContents(node);
        const selection = window.getSelection();
        if (!selection) return;
        selection.removeAllRanges();
        selection.addRange(range);
        onClose();
    };

    return (
        <Sheet open={open} onClose={onClose} title={`${s.name} · الآية ${ar(ayah)}`}>
            <div className="q-tabs" role="tablist">
                {TABS.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={tab === item.id}
                        className={`q-tab${tab === item.id ? ' is-on' : ''}`}
                        onClick={() => setTab(item.id)}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {tab === 'actions' ? (
                <div className="q-actions">
                    <button
                        type="button"
                        className="q-action"
                        onClick={() => {
                            playSingle(surah, ayah);
                            saveResume(surah, ayah);
                            onClose();
                        }}
                    >
                        <Icon name="play" />
                        <span>استماع لهذه الآية فقط</span>
                    </button>
                    <button
                        type="button"
                        className="q-action"
                        onClick={() => {
                            playFrom(surah, ayah);
                            saveResume(surah, ayah);
                            onClose();
                        }}
                    >
                        <Icon name="queue" />
                        <span>بدء الاستماع من هذه الآية</span>
                    </button>
                    <button type="button" className="q-action" onClick={copy}>
                        <Icon name="copy" />
                        <span>نسخ</span>
                    </button>
                    <button type="button" className="q-action" onClick={share}>
                        <Icon name="share" />
                        <span>مشاركة</span>
                    </button>
                    <button type="button" className="q-action" onClick={() => toggleBookmark(key)}>
                        <Icon name="bookmark" />
                        <span>{marked ? 'إزالة الإشارة' : 'إشارة'}</span>
                    </button>
                    <button type="button" className="q-action" onClick={select}>
                        <Icon name="select" />
                        <span>تحديد</span>
                    </button>
                </div>
            ) : null}

            {tab === 'tafsir' ? (
                <div>
                    <p className="q-sheet-source">تفسير الميسر من مجمع الملك فهد لطباعة المصحف الشريف</p>
                    <p className="q-sheet-text">{tafsirText(surah, ayah) || 'جارٍ تحميل التفسير…'}</p>
                </div>
            ) : null}

            {tab === 'wajiz' ? (
                <div>
                    <p className="q-sheet-source">الوجيز في تفسير الكتاب العزيز للواحدي عبر tafsir_api</p>
                    {wajiz.failed ? (
                        <p className="q-sheet-text">تعذّر تحميل التفسير. يحتاج اتصالًا بالإنترنت.</p>
                    ) : wajiz.text ? (
                        <p className="q-sheet-text">{wajiz.text}</p>
                    ) : (
                        <p className="q-sheet-text">جارٍ التحميل…</p>
                    )}
                </div>
            ) : null}

            {tab === 'english' ? (
                <div dir="ltr" style={{ textAlign: 'left' }}>
                    <p className="q-sheet-source">Saheeh International من Quran.com</p>
                    {english.failed ? (
                        <p className="q-sheet-text">Could not load the translation. Check the connection.</p>
                    ) : english.text ? (
                        <p className="q-sheet-text">{english.text}</p>
                    ) : (
                        <p className="q-sheet-text">Loading…</p>
                    )}
                </div>
            ) : null}

            {tab === 'words' ? <WordPanel surah={surah} ayah={ayah} /> : null}

            {tab === 'irab' ? (
                <div>
                    <p className="q-sheet-source">إعراب القرآن الميسر عبر tafsir_api (spa5k)</p>
                    {irab.failed ? (
                        <p className="q-sheet-text">تعذّر تحميل الإعراب. يحتاج اتصالًا بالإنترنت.</p>
                    ) : irab.text ? (
                        <p className="q-sheet-text">{irab.text}</p>
                    ) : (
                        <p className="q-sheet-text">جارٍ التحميل…</p>
                    )}
                </div>
            ) : null}
        </Sheet>
    );
}
