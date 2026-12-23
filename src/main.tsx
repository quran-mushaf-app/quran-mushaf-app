import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from '@instinct/files';
import { App } from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { pauseForBackground } from './lib/player';
import './style.css';

// جسر بسيط: تطبيق أندرويد بينده عليه لما الشاشة تقفل أو التطبيق يروح للخلفية.
(window as unknown as { __quranPause?: () => void }).__quranPause = () => pauseForBackground();

// أخطاء غير متوقعة مينفعش توقف التطبيق: بنسجّلها وبنكمّل.
let softShown = false;
function softError() {
    if (softShown) return;
    softShown = true;
    try {
        const bar = document.createElement('div');
        bar.className = 'q-soft-error';
        bar.dir = 'rtl';
        bar.textContent = 'حصلت مشكلة بسيطة، التطبيق شغال. لو حاجة مش ظاهرة جرّب تعيد تحميل الصفحة.';
        document.body.appendChild(bar);
        setTimeout(() => bar.remove(), 8000);
    } catch {
        /* تجاهل */
    }
}

window.addEventListener('unhandledrejection', (event) => {
    console.warn('quran: unhandled rejection', event.reason);
    softError();
});
window.addEventListener('error', (event) => {
    console.warn('quran: error', event.message);
    softError();
});

createRoot(document.getElementById('root')!).render(
    <ErrorBoundary>
        <FileRouter>
            <App />
        </FileRouter>
    </ErrorBoundary>,
);
