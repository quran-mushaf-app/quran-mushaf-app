import React from 'react';
import { HashRouter, Link as RouterLink, Route, Routes } from 'react-router-dom';

export { Route, Routes };

/** Web stand-in for the hosted-File router: hash routing keeps deep links working on static hosting. */
export function FileRouter({ children }: { children: React.ReactNode }) {
    return <HashRouter>{children}</HashRouter>;
}

export function FileCard({ lang, dir, children }: { lang?: string; dir?: string; children: React.ReactNode }) {
    return (
        <div lang={lang} dir={dir}>
            {children}
        </div>
    );
}

export function Link({ to, children, className, ...rest }: { to: string; children: React.ReactNode; className?: string; [key: string]: unknown }) {
    return (
        <RouterLink to={to} className={className} {...rest}>
            {children}
        </RouterLink>
    );
}

export function TextLink({ href, children, ...rest }: { href: string; children: React.ReactNode; [key: string]: unknown }) {
    return (
        <a href={href} target="_blank" rel="noreferrer noopener" {...rest}>
            {children}
        </a>
    );
}

export function CopyButton({ text, label }: { text: string; label?: string }) {
    const [done, setDone] = React.useState(false);
    return (
        <button
            type="button"
            className="quran-btn"
            onClick={async () => {
                try {
                    await navigator.clipboard.writeText(text);
                    setDone(true);
                    window.setTimeout(() => setDone(false), 1600);
                } catch {
                    /* clipboard blocked: leave the label as is */
                }
            }}
        >
            {done ? 'تم النسخ' : label ?? 'نسخ'}
        </button>
    );
}

type Saved = { ready: boolean; message: string | null };

export function useLocalState<T>(key: string, initial: T): [T | null, (next: T) => void, Saved] {
    const [stored, setStored] = React.useState<T | null>(null);
    const [ready, setReady] = React.useState(false);

    React.useEffect(() => {
        try {
            const raw = window.localStorage.getItem(key);
            if (raw !== null) setStored(JSON.parse(raw) as T);
        } catch {
            /* storage unavailable: stay on the initial value */
        }
        setReady(true);
    }, [key]);

    const write = React.useCallback(
        (next: T) => {
            setStored(next);
            try {
                window.localStorage.setItem(key, JSON.stringify(next));
            } catch {
                /* quota or private mode: keep the in-memory value */
            }
        },
        [key],
    );

    return [stored ?? initial, write, { ready, message: null }];
}
