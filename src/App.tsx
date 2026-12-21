import React, { useEffect } from 'react';
import { FileCard, Route, Routes } from '@instinct/files';
import { useNavigate, useParams } from 'react-router-dom';
import { SettingsProvider, useSettings } from './lib/store';
import { AppShell } from './components/AppShell';
import { MushafView } from './components/MushafView';
import { IndexPage } from './pages/IndexPage';
import { SurahPage } from './pages/SurahPage';
import { AdhkarChapterPage, AdhkarList, AdhkarSectionPage } from './pages/AdhkarPages';
import { SearchPage } from './pages/SearchPage';
import { MorePage } from './pages/MorePage';

function MushafRoute() {
    const params = useParams();
    const navigate = useNavigate();
    const { mushafPage, setMushafPage } = useSettings();
    const page = params.p ? Number(params.p) : mushafPage;
    const safe = page >= 1 && page <= 604 ? page : 1;

    useEffect(() => {
        if (safe !== mushafPage) setMushafPage(safe);
    }, [safe]);

    return <MushafView page={safe} onPage={(next) => navigate(`/mushaf/${next}`)} />;
}

function Body() {
    return (
        <Routes>
            <Route path="/" element={<MushafRoute />} />
            <Route path="/mushaf/:p" element={<MushafRoute />} />
            <Route path="/surahs" element={<IndexPage />} />
            <Route path="/surah/:n" element={<SurahPage />} />
            <Route path="/surah/:n/:a" element={<SurahPage />} />
            <Route path="/adhkar" element={<AdhkarList />} />
            <Route path="/adhkar/c/:i" element={<AdhkarChapterPage />} />
            <Route path="/adhkar/:id" element={<AdhkarSectionPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/more" element={<MorePage />} />
            <Route path="*" element={<IndexPage />} />
        </Routes>
    );
}

function Shell() {
    const { fontStep } = useSettings();
    const step = Math.max(0, Math.min(3, fontStep));
    const scale = [0.88, 1, 1.14, 1.28][step];
    const soft = [0.88, 1, 1.14, 1.28][Math.max(0, step - 1)];
    const pageFont = [15.5, 18, 20, 22][step];
    const style = {
        '--quran-scale': String(scale),
        '--quran-scale-soft': String(soft),
        '--q-page-font': `${pageFont}px`,
    } as React.CSSProperties;

    return (
        <div style={style} className="q-scale">
            <AppShell>
                <Body />
            </AppShell>
        </div>
    );
}

export function App() {
    return (
        <FileCard lang="ar" dir="rtl">
            <SettingsProvider>
                <Shell />
            </SettingsProvider>
        </FileCard>
    );
}
