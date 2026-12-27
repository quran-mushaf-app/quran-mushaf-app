import { surahOf } from './quran';
import { reciterById } from './reciters';

export type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export type PlayerState = {
    surah: number | null;
    ayah: number | null;
    status: Status;
    reciterId: string;
    repeat: boolean;
    rate: number;
    message: string | null;
};

let state: PlayerState = {
    surah: null,
    ayah: null,
    status: 'idle',
    reciterId: 'alafasy',
    repeat: false,
    rate: 1,
    message: null,
};

const listeners = new Set<() => void>();

function emit(next: Partial<PlayerState>) {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getState() {
    return state;
}

type Progress = { position: number; duration: number };
let progress: Progress = { position: 0, duration: 0 };
const progressListeners = new Set<() => void>();

export function subscribeProgress(listener: () => void) {
    progressListeners.add(listener);
    return () => {
        progressListeners.delete(listener);
    };
}

export function getProgress() {
    return progress;
}

let audio: HTMLAudioElement | null = null;
let token = 0;
let unlocked = false;
const cache = new Map<string, string>();
const MAX_CACHE = 14; // ١٤ آية كفاية للتشغيل المتصل؛ ٤٠ كانت بتاكل ذاكرة على الأجهزة الضعيفة

function pad3(n: number) {
    return String(n).padStart(3, '0');
}

/* ---------------- دورة حياة الصوت ---------------- */

if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') pauseForBackground();
    });
    window.addEventListener('pagehide', () => pauseForBackground());
    window.addEventListener('freeze', () => pauseForBackground());
}

function setMediaSession(surah: number, ayah: number) {
    const media = (navigator as { mediaSession?: MediaSession }).mediaSession;
    if (!media) return;
    try {
        const s = surahOf(surah);
        media.metadata = new MediaMetadata({
            title: `سورة ${s?.name ?? ''} - الآية ${ayah}`,
            artist: reciterById(state.reciterId).name,
            album: 'المصحف',
        });
        media.setActionHandler('play', () => void resume());
        media.setActionHandler('pause', () => pause());
        media.setActionHandler('stop', () => stop());
        media.setActionHandler('nexttrack', () => step(1));
        media.setActionHandler('previoustrack', () => step(-1));
    } catch {
        /* بعض WebViews مش بتدعم MediaSession */
    }
}

export function urlFor(reciterId: string, surah: number, ayah: number) {
    const reciter = reciterById(reciterId);
    return `https://everyayah.com/data/${reciter.folder}/${pad3(surah)}${pad3(ayah)}.mp3`;
}

function silentClip(): Blob {
    const samples = 400;
    const buffer = new ArrayBuffer(44 + samples);
    const view = new DataView(buffer);
    const write = (offset: number, text: string) => {
        for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
    };
    write(0, 'RIFF');
    view.setUint32(4, 36 + samples, true);
    write(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 8000, true);
    view.setUint32(28, 8000, true);
    view.setUint16(32, 1, true);
    view.setUint16(34, 8, true);
    write(36, 'data');
    view.setUint32(40, samples, true);
    for (let i = 0; i < samples; i += 1) view.setUint8(44 + i, 128);
    return new Blob([buffer], { type: 'audio/wav' });
}

function element(): HTMLAudioElement {
    if (!audio) {
        audio = new Audio();
        audio.preload = 'auto';
        audio.addEventListener('ended', () => {
            void onEnded();
        });
        audio.addEventListener('timeupdate', () => {
            if (!audio) return;
            progress = { position: audio.currentTime, duration: audio.duration || 0 };
            progressListeners.forEach((listener) => listener());
        });
        audio.addEventListener('error', () => {
            if (state.status === 'idle') return;
            emit({ status: 'error', message: 'تعذّر تشغيل الصوت. تحقّق من اتصال الإنترنت.' });
        });
        // أي عطل في الصوت مينفعش يقفل التطبيق: بنعلن الخطأ وبنسيب باقي التطبيق شغال.
        audio.addEventListener('stalled', () => {
            if (state.status === 'playing') emit({ message: 'الشبكة بطيئة في تحميل التلاوة…' });
        });
    }
    return audio;
}

// iOS لا يسمح بالتشغيل بعد انتظار الشبكة إلا بعد تشغيل سابق من لمسة المستخدم.
export function unlock() {
    if (unlocked) return;
    unlocked = true;
    const el = element();
    el.src = URL.createObjectURL(silentClip());
    const played = el.play();
    if (played && typeof played.catch === 'function') played.catch(() => {});
}

async function blobUrl(url: string): Promise<string> {
    const hit = cache.get(url);
    if (hit) return hit;
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) throw new Error(String(response.status));
    const blob = await response.blob();
    const local = URL.createObjectURL(blob);
    cache.set(url, local);
    while (cache.size > MAX_CACHE) {
        const oldest = cache.keys().next();
        if (oldest.done) break;
        const old = cache.get(oldest.value);
        cache.delete(oldest.value);
        if (old && old !== audio?.src) URL.revokeObjectURL(old);
    }
    return local;
}

export function isCached(surah: number, ayah: number) {
    return cache.has(urlFor(state.reciterId, surah, ayah));
}

export async function play(surah: number, ayah: number) {
    const el = element();
    const mine = token + 1;
    token = mine;
    emit({ surah, ayah, status: 'loading', message: null });
    const url = urlFor(state.reciterId, surah, ayah);
    try {
        const local = await blobUrl(url);
        if (mine !== token) return;
        el.src = local;
        el.playbackRate = state.rate;
        await el.play();
        if (mine !== token) return;
        emit({ status: 'playing' });
        setMediaSession(surah, ayah);
        void prefetch(surah, ayah + 1);
        void prefetch(surah, ayah + 2);
        void prefetch(surah, ayah + 3);
    } catch {
        if (mine !== token) return;
        emit({ status: 'error', message: 'تعذّر تحميل الصوت. تحقّق من اتصال الإنترنت.' });
    }
}

async function prefetch(surah: number, ayah: number) {
    const s = surahOf(surah);
    if (!s || ayah < 1 || ayah > s.count) return;
    try {
        await blobUrl(urlFor(state.reciterId, surah, ayah));
    } catch {
        /* التحميل المسبق محاولة فقط */
    }
}

let single = false;
// انتظار ١.٥ ثانية بعد أول آية بس في كل جلسة تشغيل، وبعدها الآيات ورا بعضها.
let firstAyahPause = true;

export function playSingle(surah: number, ayah: number) {
    single = true;
    void play(surah, ayah);
}

export function playFrom(surah: number, ayah: number) {
    single = false;
    firstAyahPause = true;
    void play(surah, ayah);
}

async function onEnded() {
    const { surah, ayah, repeat } = state;
    if (surah === null || ayah === null) return;
    if (single) {
        single = false;
        progress = { position: 0, duration: 0 };
        progressListeners.forEach((listener) => listener());
        emit({ status: 'idle' });
        return;
    }
    if (repeat) {
        await play(surah, ayah);
        return;
    }
    const s = surahOf(surah);
    if (s && ayah < s.count) {
        if (firstAyahPause) {
            firstAyahPause = false;
            await new Promise((resolve) => setTimeout(resolve, 1500));
        }
        await play(surah, ayah + 1);
        return;
    }
    progress = { position: 0, duration: 0 };
    progressListeners.forEach((listener) => listener());
    emit({ status: 'idle' });
}

export function seek(seconds: number) {
    const el = element();
    if (!Number.isFinite(seconds)) return;
    const max = el.duration || seconds;
    el.currentTime = Math.max(0, Math.min(seconds, max));
    progress = { position: el.currentTime, duration: el.duration || 0 };
    progressListeners.forEach((listener) => listener());
}

export function pause() {
    if (audio) audio.pause();
    if (state.status === 'playing' || state.status === 'loading') emit({ status: 'paused' });
}

// لما الشاشة تقفل أو التطبيق يروح للخلفية: نوقف الصوت ونحرّر الـblobs.
// من غير كده WebView بيكمّل تشغيل في الخلفية ويسيب ذاكرة ماسكة.
export function pauseForBackground() {
    if (!audio) return;
    try {
        audio.pause();
    } catch {
        /* المتصفح ممكن يرفض لو العنصر اتشال */
    }
    if (state.status === 'playing' || state.status === 'loading') emit({ status: 'paused' });
}

export function stop() {
    pauseForBackground();
    if (audio) {
        try {
            audio.removeAttribute('src');
            audio.load();
        } catch {
            /* تجاهل */
        }
    }
    for (const url of cache.values()) URL.revokeObjectURL(url);
    cache.clear();
    progress = { position: 0, duration: 0 };
    progressListeners.forEach((listener) => listener());
    emit({ surah: null, ayah: null, status: 'idle', message: null });
}

export async function resume() {
    const el = element();
    if (!el.src) return;
    try {
        await el.play();
        emit({ status: 'playing', message: null });
    } catch {
        emit({ status: 'error', message: 'تعذّر تشغيل الصوت.' });
    }
}

export function toggle() {
    unlock();
    if (state.status === 'playing') {
        pause();
        return;
    }
    if (state.status === 'paused') {
        void resume();
        return;
    }
    if (state.surah !== null && state.ayah !== null) void play(state.surah, state.ayah);
}

export function step(delta: number) {
    const { surah, ayah } = state;
    if (surah === null || ayah === null) return;
    const s = surahOf(surah);
    if (!s) return;
    const next = Math.min(s.count, Math.max(1, ayah + delta));
    unlock();
    void play(surah, next);
}

export function setReciter(id: string) {
    if (id === state.reciterId) return;
    const wasPlaying = state.status === 'playing' || state.status === 'loading';
    emit({ reciterId: id });
    if (wasPlaying && state.surah !== null && state.ayah !== null) {
        void play(state.surah, state.ayah);
    }
}

export function setRate(rate: number) {
    emit({ rate });
    if (audio) audio.playbackRate = rate;
}

export function toggleRepeat() {
    emit({ repeat: !state.repeat });
}

export async function downloadSurah(surah: number, onProgress: (done: number, total: number) => void) {
    const s = surahOf(surah);
    if (!s) return;
    let done = 0;
    for (let ayah = 1; ayah <= s.count; ayah += 1) {
        try {
            await blobUrl(urlFor(state.reciterId, surah, ayah));
        } catch {
            /* نتخطى الآية التي تعذّر تحميلها */
        }
        done += 1;
        onProgress(done, s.count);
    }
}
