import React from 'react';
import { Link } from '@instinct/files';
import { useParams } from 'react-router-dom';
import { ADHKAR, ar, ayahText, surahOf } from '../lib/quran';
import { useSettings } from '../lib/store';

function Chevron() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function DhikrCard({ text, repeat, counterKey }: { text: string; repeat: number; counterKey: string }) {
    const { adhkar, countDhikr } = useSettings();
    const done = Math.min(repeat, adhkar.counts[counterKey] || 0);
    const complete = done >= repeat;
    return (
        <div className={`quran-dhikr${complete ? ' is-done' : ''}`}>
            <p className="quran-dhikr-text">{text}</p>
            <div className="quran-dhikr-foot">
                <span className="quran-muted">{repeat > 1 ? `تُقال ${ar(repeat)} مرات` : 'مرة واحدة'}</span>
                <button
                    type="button"
                    className={`quran-count${complete ? ' is-done' : ''}`}
                    onClick={() => countDhikr(counterKey, repeat)}
                    aria-label={complete ? 'تمّ' : `بقى ${ar(repeat - done)}`}
                >
                    {complete ? '✓' : ar(repeat - done)}
                </button>
            </div>
        </div>
    );
}

function ChapterBlock({ index, prefix }: { index: number; prefix: string }) {
    const chapter = ADHKAR.chapters[index];
    if (!chapter) return null;
    return (
        <div className="quran-section">
            <h2 className="quran-h2">{chapter.title}</h2>
            {chapter.items.map((item, i) => (
                <DhikrCard key={i} text={item.text} repeat={item.repeat} counterKey={`${prefix}:${index}:${i}`} />
            ))}
        </div>
    );
}

export function AdhkarList() {
    return (
        <>
            <div className="quran-surah-head">
                <h1 className="quran-h1">الأذكار</h1>
                <p className="quran-sub">من كتاب حصن المسلم للقحطاني</p>
            </div>

            <div className="quran-cards">
                {ADHKAR.sections.map((section) => {
                    const items = section.chapters.reduce((sum, index) => sum + (ADHKAR.chapters[index]?.items.length || 0), 0);
                    return (
                        <Link key={section.id} to={`/adhkar/${section.id}`} className="quran-card">
                            <span className="quran-row-body">
                                <span className="quran-card-title" style={{ display: 'block' }}>
                                    {section.title}
                                </span>
                                <span className="quran-card-sub">
                                    {section.sub} · {ar(items)} ذكر
                                </span>
                            </span>
                            <span className="quran-row-go">
                                <Chevron />
                            </span>
                        </Link>
                    );
                })}
            </div>

            <div className="quran-section">
                <div className="quran-section-head">
                    <h2 className="quran-h2">أذكار أخرى</h2>
                    <span className="quran-muted">{ar(ADHKAR.other.length)} بابًا</span>
                </div>
                <div className="quran-list">
                    {ADHKAR.other.map((index) => (
                        <Link key={index} to={`/adhkar/c/${index}`} className="quran-row">
                            <span className="quran-row-body">
                                <span className="quran-row-name" style={{ fontSize: 18 }}>
                                    {ADHKAR.chapters[index]?.title}
                                </span>
                                <span className="quran-row-meta">{ar(ADHKAR.chapters[index]?.items.length || 0)} ذكر</span>
                            </span>
                            <span className="quran-row-go">
                                <Chevron />
                            </span>
                        </Link>
                    ))}
                </div>
            </div>
        </>
    );
}

export function AdhkarSectionPage() {
    const { id } = useParams();
    const section = ADHKAR.sections.find((item) => item.id === id);
    const { resetAdhkar } = useSettings();

    if (!section) {
        return (
            <>
                <h1 className="quran-h1">القسم غير موجود</h1>
                <Link className="quran-btn" to="/adhkar">
                    رجوع إلى الأذكار
                </Link>
            </>
        );
    }

    return (
        <>
            <div className="quran-crumbs">
                <Link to="/adhkar">الأذكار</Link>
                <span>·</span>
                <span>{section.title}</span>
            </div>

            <div className="quran-surah-head">
                <h1 className="quran-h1">{section.title}</h1>
                <p className="quran-sub">{section.sub}</p>
            </div>

            <div className="quran-panel-actions">
                <button type="button" className="quran-btn is-quiet" onClick={() => resetAdhkar(section.id)}>
                    إعادة العدّ
                </button>
            </div>

            {section.id === 'ruqya' ? (
                <div className="quran-section">
                    <h2 className="quran-h2">القرآن</h2>
                    {ADHKAR.ruqyaVerses.map((range) => {
                        const s = surahOf(range.surah);
                        if (!s) return null;
                        const verses: number[] = [];
                        for (let a = range.from; a <= range.to; a += 1) verses.push(a);
                        return (
                            <div key={`${range.surah}-${range.from}`} className="quran-dhikr">
                                <div className="quran-verse-head">
                                    {s.name}
                                    {range.from === range.to ? ` · الآية ${ar(range.from)}` : ` · ${ar(range.from)}–${ar(range.to)}`}
                                </div>
                                {verses.map((a) => (
                                    <p key={a} className="quran-verse">
                                        {ayahText(range.surah, a)} <span className="quran-ayah-num">{ar(a)}</span>
                                    </p>
                                ))}
                            </div>
                        );
                    })}
                </div>
            ) : null}

            {section.chapters.map((index) => (
                <ChapterBlock key={index} index={index} prefix={section.id} />
            ))}
        </>
    );
}

export function AdhkarChapterPage() {
    const { i } = useParams();
    const index = Number(i);
    const chapter = ADHKAR.chapters[index];
    const { resetAdhkar } = useSettings();

    if (!chapter) {
        return (
            <>
                <h1 className="quran-h1">الباب غير موجود</h1>
                <Link className="quran-btn" to="/adhkar">
                    رجوع إلى الأذكار
                </Link>
            </>
        );
    }

    return (
        <>
            <div className="quran-crumbs">
                <Link to="/adhkar">الأذكار</Link>
                <span>·</span>
                <span>{chapter.title}</span>
            </div>

            <div className="quran-surah-head">
                <h1 className="quran-h1">{chapter.title}</h1>
            </div>

            <div className="quran-panel-actions">
                <button type="button" className="quran-btn is-quiet" onClick={() => resetAdhkar(`c${index}`)}>
                    إعادة العدّ
                </button>
            </div>

            <div className="quran-section">
                {chapter.items.map((item, i2) => (
                    <DhikrCard key={i2} text={item.text} repeat={item.repeat} counterKey={`c${index}:${index}:${i2}`} />
                ))}
            </div>
        </>
    );
}
