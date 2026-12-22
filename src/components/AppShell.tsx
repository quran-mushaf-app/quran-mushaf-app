import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ar, surahOf } from '../lib/quran';
import { getState, getProgress, step, subscribe, subscribeProgress, toggle } from '../lib/player';
import { useSettings } from '../lib/store';
import { useSyncExternalStore } from 'react';
import { RECITERS, reciterById } from '../lib/reciters';
import { setReciter } from '../lib/player';
import { Sheet } from './Sheet';
import { PlayerSheet } from './PlayerSheet';
import { pageForVerse } from '../lib/pages';

function PlayIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5.5v13l11-6.5-11-6.5z" fill="currentColor" />
        </svg>
    );
}

function PauseIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="7" y="5" width="3.4" height="14" rx="1.2" fill="currentColor" />
            <rect x="13.6" y="5" width="3.4" height="14" rx="1.2" fill="currentColor" />
        </svg>
    );
}

function MiniPlayer() {
    const { reciterId, setReciterId } = useSettings();
    const [picker, setPicker] = React.useState(false);
    const [playerOpen, setPlayerOpen] = React.useState(false);
    const state = useSyncExternalStore(subscribe, getState, getState);
    const progress = useSyncExternalStore(subscribeProgress, getProgress, getProgress);
    const navigate = useNavigate();
    const surah = state.surah ? surahOf(state.surah) : null;
    const reciter = reciterById(state.reciterId);
    const percent = progress.duration ? Math.min(100, (progress.position / progress.duration) * 100) : 0;

    if (!state.surah) return null;

    return (
        <>
            <div className="q-mini">
            {state.message ? (
                <div className="q-mini-note" role="status">
                    {state.message}
                </div>
            ) : null}
            <button
                type="button"
                className="q-mini-play"
                onClick={toggle}
                aria-label={state.status === 'playing' ? 'إيقاف مؤقت' : 'تشغيل'}
            >
                {state.status === 'playing' ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button
                type="button"
                className="q-mini-info"
                onClick={() => setPlayerOpen(true)}
            >
                <span className="q-mini-title">{surah ? `سورة ${surah.name}` : 'اختر سورة للاستماع'}</span>
                <span className="q-mini-sub">
                    {reciter.name}
                    {state.ayah ? ` · الآية ${ar(state.ayah)}` : ''}
                </span>
            </button>
            <button type="button" className="q-mini-reciter" onClick={() => setPicker(true)} aria-label="اختيار القارئ">
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" fill="none" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
            </button>
            <button type="button" className="q-mini-next" onClick={() => step(1)} aria-label="الآية التالية">
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 5.5v13l9-6.5-9-6.5z" fill="currentColor" />
                    <rect x="17" y="5.5" width="2.2" height="13" rx="1" fill="currentColor" />
                </svg>
            </button>
            <div className="q-mini-progress" aria-hidden="true">
                <div className="q-mini-fill" style={{ width: `${percent}%` }} />
            </div>
        </div>
        {picker ? (
                <Sheet open onClose={() => setPicker(false)} title="اختيار القارئ">
                    <div className="quran-chips q-reciter-chips" role="group" aria-label="اختيار القارئ">
                        {RECITERS.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                className={`quran-chip${item.id === reciterId ? ' is-on' : ''}`}
                                onClick={() => {
                                    setReciterId(item.id);
                                    setReciter(item.id);
                                    setPicker(false);
                                }}
                            >
                                {item.name}
                            </button>
                        ))}
                    </div>
                </Sheet>
            ) : null}
            <PlayerSheet open={playerOpen} onClose={() => setPlayerOpen(false)} />
        </>
    );
}

const TABS = [
    { to: '/', label: 'المصحف', icon: 'book' },
    { to: '/surahs', label: 'السور', icon: 'list' },
    { to: '/adhkar', label: 'الأذكار', icon: 'beads' },
    { to: '/more', label: 'المزيد', icon: 'more' },
];

function TabIcon({ name }: { name: string }) {
    const shapes: Record<string, React.ReactNode> = {
        book: <path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4zm12 3h2v16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />,
        list: (
            <>
                <path d="M5 7h14M5 12h14M5 17h9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </>
        ),
        beads: (
            <>
                <circle cx="12" cy="6" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <circle cx="7" cy="12" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <circle cx="17" cy="12" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <circle cx="12" cy="18" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </>
        ),
        more: (
            <>
                <circle cx="6" cy="12" r="1.6" fill="currentColor" />
                <circle cx="12" cy="12" r="1.6" fill="currentColor" />
                <circle cx="18" cy="12" r="1.6" fill="currentColor" />
            </>
        ),
    };
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            {shapes[name]}
        </svg>
    );
}

const SKINS: { id: 'ios' | 'classic' | 'paper'; label: string }[] = [
    { id: 'ios', label: 'iOS شفاف' },
    { id: 'classic', label: 'مصحف كلاسيك' },
    { id: 'paper', label: 'فاتح ورقي' },
];

function TopBar() {
    const { skin, setSkin } = useSettings();
    const current = SKINS.find((item) => item.id === skin) || SKINS[0];
    const location = useLocation();
    const titles: Record<string, string> = {
        '/': 'المصحف',
        '/surahs': 'السور',
        '/adhkar': 'الأذكار',
        '/more': 'المزيد',
        '/search': 'بحث',
    };
    const title = location.pathname.startsWith('/mushaf')
        ? 'المصحف'
        : titles[location.pathname] || (location.pathname.startsWith('/surah') ? 'قراءة' : 'القرآن الكريم');

    return (
        <div className="q-top">
            <button
                type="button"
                className="q-top-btn"
                onClick={() => {
                    const index = SKINS.findIndex((item) => item.id === current.id);
                    setSkin(SKINS[(index + 1) % SKINS.length].id);
                }}
                aria-label={`الشكل: ${current.label}. اضغط للتغيير`}
            >
                ◐
            </button>
            <span className="q-top-title">{title}</span>
            <NavLink className="q-top-btn" to="/search" aria-label="بحث">
                ⌕
            </NavLink>
        </div>
    );
}

function BottomNav() {
    return (
        <nav className="q-bottom" aria-label="أقسام التطبيق">
            {TABS.map((tab) => (
                <NavLink key={tab.to} to={tab.to} end={tab.to === '/'} className="q-bottom-item">
                    <TabIcon name={tab.icon} />
                    <span>{tab.label}</span>
                </NavLink>
            ))}
        </nav>
    );
}

export function AppShell({ children }: { children: React.ReactNode }) {
    const { skin } = useSettings();
    const [height] = React.useState(() => Math.max(480, Math.min(window.innerHeight - 56, 900)));
    return (
        <div className="q-app" data-skin={skin} style={{ height }}>
            <TopBar />
            <main className="q-main">{children}</main>
            <MiniPlayer />
            <BottomNav />
        </div>
    );
}
