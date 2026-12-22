import React, { useMemo } from 'react';
import { Link, TextLink } from '@instinct/files';
import { ar, ayahText, surahOf, verifyData } from '../lib/quran';
import { useSettings } from '../lib/store';
import { ReciterSheet } from '../components/ReciterPicker';
import { reciterById } from '../lib/reciters';
import { countPreloaded, fontsBundled, preloadAll, PAGE_COUNT, type PreloadProgress } from '../lib/preload';
import { FontSizeControl } from '../components/FontSizeControl';

const SKIN_OPTIONS: { id: 'ios' | 'classic' | 'paper'; label: string; hint: string }[] = [
    { id: 'ios', label: 'iOS شفاف', hint: 'ضبابية وخلفية شبه شفافة' },
    { id: 'classic', label: 'مصحف كلاسيك', hint: 'ذهبي على أسود' },
    { id: 'paper', label: 'فاتح ورقي', hint: 'عاجي ونص أسود' },
];

export function MorePage() {
    const { bookmarks, storageNote, storageReady, skin, setSkin, reciterId } = useSettings();
    const [reciterOpen, setReciterOpen] = React.useState(false);
    const [preload, setPreload] = React.useState<PreloadProgress | null>(null);
    const [cachedPages, setCachedPages] = React.useState<number | null>(null);
    const stopRef = React.useRef(false);

    React.useEffect(() => {
        let live = true;
        countPreloaded().then((count) => {
            if (live) setCachedPages(count);
        });
        return () => {
            live = false;
        };
    }, [preload]);

    const startPreload = () => {
        stopRef.current = false;
        setPreload({ done: 0, total: PAGE_COUNT, running: true, bytes: 0 });
        void preloadAll((progress) => setPreload(progress), () => stopRef.current);
    };
    const integrity = useMemo(() => verifyData(), []);

    return (
        <>
            <div className="quran-surah-head">
                <h1 className="quran-h1">المزيد</h1>
                <p className="quran-sub">الإشارات، والمصادر، وحالة النص</p>
            </div>

            <div className="quran-section">
                <h2 className="quran-h2">شكل التطبيق</h2>
                <div className="quran-chips">
                    {SKIN_OPTIONS.map((option) => (
                        <button
                            key={option.id}
                            type="button"
                            className={`quran-chip${skin === option.id ? ' is-on' : ''}`}
                            aria-pressed={skin === option.id}
                            onClick={() => setSkin(option.id)}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
                <p className="quran-muted">
                    {SKIN_OPTIONS.find((option) => option.id === skin)?.hint}، ويُحفظ على هذا الجهاز.
                </p>
            </div>

            <div className="quran-section">
                <h2 className="quran-h2">تحميل المصحف كامل</h2>
                {fontsBundled ? (
                    <p className="quran-muted">كل الصفحات وخطوطها محمّلة جوه التطبيق، والتنقل بين أي صفحتين فوري من غير إنترنت.</p>
                ) : cachedPages !== null && cachedPages >= PAGE_COUNT ? (
                    <p className="quran-muted">محمّل بالكامل ✓ — ٦٠٤ صفحة وخطوطها محفوظة على هذا الجهاز، والتنقل فوري من غير إنترنت.</p>
                ) : (
                    <>
                        <p className="quran-muted">
                            ينزّل خطوط الصفحات الـ٦٠٤ مرة واحدة (حوالي ٩٥ ميجا) ويخزّنها على الجهاز، وبعدها التنقل بين أي صفحتين فوري من غير إنترنت.
                            {cachedPages ? ` المحفوظ حاليًا: ${ar(cachedPages)} صفحة.` : ''}
                        </p>
                        <div className="q-progress">
                            <div className="q-progress-fill" style={{ width: `${preload ? Math.round((preload.done / preload.total) * 100) : 0}%` }} />
                        </div>
                        <div className="q-progress-row">
                            <button type="button" className="quran-btn is-primary" onClick={startPreload} disabled={preload?.running}>
                                {preload?.running ? 'جارٍ التحميل…' : 'تحميل الكل'}
                            </button>
                            <span className="quran-muted">
                                {preload ? `${ar(preload.done)} / ${ar(preload.total)} · ${ar(Math.round(preload.bytes / 1048576))} ميجا` : 'لم يبدأ بعد'}
                            </span>
                        </div>
                    </>
                )}
            </div>

            <div className="quran-section">
                <h2 className="quran-h2">القارئ</h2>
                <button type="button" className="q-reciter-bar" onClick={() => setReciterOpen(true)}>
                    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" fill="none" stroke="currentColor" strokeWidth="1.7" />
                        <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                    <span className="q-reciter-label">الشيخ</span>
                    <span className="q-reciter-name">{reciterById(reciterId).name}</span>
                    <span className="q-reciter-chev" aria-hidden="true">‹</span>
                </button>
                <p className="quran-muted">يُحفظ على هذا الجهاز، ويُستخدم في التلاوة.</p>
                <ReciterSheet open={reciterOpen} onClose={() => setReciterOpen(false)} />
            </div>

            <div className="quran-section">
                <h2 className="quran-h2">حجم الخط</h2>
                <FontSizeControl />
                <p className="quran-muted">يُحفظ على هذا الجهاز. التفسير والأذكار يبقيان درجة أصغر من نص المصحف.</p>
            </div>

            <div className="quran-section">
                <div className="quran-section-head">
                    <h2 className="quran-h2">الإشارات</h2>
                    <span className="quran-muted">{ar(bookmarks.length)}</span>
                </div>
                {bookmarks.length === 0 ? (
                    <p className="quran-muted">لم تُشِر إلى آية بعد. افتح أي آية ثم اضغط «إشارة».</p>
                ) : (
                    <div className="quran-list">
                        {bookmarks.map((key) => {
                            const [s, a] = key.split(':').map(Number);
                            const surah = surahOf(s);
                            if (!surah) return null;
                            return (
                                <Link key={key} to={`/surah/${s}/${a}`} className="quran-row">
                                    <span className="quran-row-body">
                                        <span className="quran-row-name" style={{ fontSize: 18 }}>
                                            {surah.name} · {ar(a)}
                                        </span>
                                        <span className="quran-row-meta">{ayahText(s, a).slice(0, 60)}…</span>
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                )}
                {!storageReady && storageNote ? <div className="quran-note">{storageNote}</div> : null}
                {!storageReady && !storageNote ? (
                    <div className="quran-note">الحفظ على هذا الجهاز غير متاح الآن؛ الإشارات تبقى حتى إغلاق الصفحة.</div>
                ) : null}
            </div>

            <div className="quran-section">
                <h2 className="quran-h2">حالة النص</h2>
                <div className="quran-facts">
                    <div className="quran-fact">
                        <span className="quran-fact-label">عدد السور</span>
                        <span className="quran-fact-value">{ar(integrity.surahs)}</span>
                    </div>
                    <div className="quran-fact">
                        <span className="quran-fact-label">عدد الآيات</span>
                        <span className="quran-fact-value">{ar(integrity.ayahs)}</span>
                    </div>
                    <div className="quran-fact">
                        <span className="quran-fact-label">آيات لها تفسير</span>
                        <span className="quran-fact-value">{integrity.tafsir ? ar(integrity.tafsir) : 'عند الطلب'}</span>
                    </div>
                    <div className="quran-fact">
                        <span className="quran-fact-label">مطابقة عدد آيات كل سورة بمرجع مستقل</span>
                        <span className="quran-fact-value">{integrity.ok ? 'سليمة' : 'تحتاج مراجعة'}</span>
                    </div>
                </div>
                {integrity.ok ? (
                    <p className="quran-muted">
                        مرّ الفحص الآلي عند فتح الصفحة: ١١٤ سورة، و٦٢٣٦ آية، ولا آية فارغة أو مكررة، وعدد آيات كل سورة يطابق
                        مرجعًا مستقلًا، ولكل آية تفسير. وقُورن النص كاملًا بملف مشروع تنزيل قبل النشر.
                    </p>
                ) : (
                    <div className="quran-note">ملاحظات الفحص: {integrity.issues.join(' · ')}</div>
                )}
            </div>

            <div className="quran-section">
                <h2 className="quran-h2">الصوت</h2>
                <p className="quran-muted">
                    التلاوات تُجلب من everyayah.com عند التشغيل، ثم تبقى في ذاكرة الصفحة. أول تشغيل لأي آية يحتاج اتصالًا
                    بالإنترنت، وما حمّلته يعمل بعدها دون إعادة تحميل حتى تُغلق الصفحة.
                </p>
            </div>

            <div className="quran-section">
                <h2 className="quran-h2">المصادر</h2>
                <div className="quran-links">
                    <div className="quran-link-row">
                        <span className="quran-source-title">نصّ القرآن العثماني</span>
                        <span className="quran-source-detail">
                            Tanzil Quran Text (Uthmani, Version 1.1) من مشروع تنزيل{' '}
                            <TextLink href="https://tanzil.net/">tanzil.net</TextLink>، من ملف XML المنشور على الموقع. الرخصة:
                            المشاع الإبداعي، النسبة ٣٫٠. النص منقول حرفيًا دون تعديل، وقُورنت الآيات الستة آلاف ومئتان وستة
                            وثلاثون آية بملف المصدر آية بآية.
                        </span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">البسملة</span>
                        <span className="quran-source-detail">
                            تُعرض البسملة قبل كل سورة من نص الآية ١:١ نفسه، ولا تُعرض قبل التوبة. وهي ليست آية مستقلة في أوائل
                            السور، ولا تُحسب في عدد آياتها.
                        </span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">أسماء السور وعدد الآيات وموضع النزول</span>
                        <span className="quran-source-detail">
                            <TextLink href="https://quran.com/">Quran.com</TextLink>. تُستخدم أيضًا للتحقق من عدد آيات كل سورة
                            بمصدر مستقل عن نصّنا.
                        </span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">التفسير</span>
                        <span className="quran-source-detail">
                            تفسير الميسر، إصدار مجمع الملك فهد لطباعة المصحف الشريف، عبر{' '}
                            <TextLink href="https://alquran.cloud/">alquran.cloud</TextLink>. يغطي الآيات الستة آلاف ومئتين
                            وستة وثلاثين جميعًا.
                        </span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">التلاوات</span>
                        <span className="quran-source-detail">
                            ملف صوتي لكل آية من <TextLink href="https://everyayah.com/">everyayah.com</TextLink>، لثمانية قراء:
                            العفاسي، وعبد الباسط، والحصري، والمنشاوي، والسديس، والمعيقلي، والحذيفي، والحصري المعلِّم.
                        </span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">الأذكار</span>
                        <span className="quran-source-detail">
                            حصن المسلم، سعيد بن علي بن وهف القحطاني: ١٣٣ بابًا. أربعة أقسام مختارة (الصباح والمساء، النوم، بعد
                            الصلاة، الرقية)، وباقي الأبواب في «أذكار أخرى». نصوص الأذكار كما وردت في الكتاب.
                        </span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">الكلمة كلمة</span>
                        <span className="quran-source-detail">
                            الكلمة ونطقها من <TextLink href="https://quran.com/">Quran.com</TextLink> (كلمة بكلمة، تُجلب عند الضغط على الآية)، والجذر العربي من{' '}
                            <TextLink href="https://corpus.quran.com/">Quranic Arabic Corpus</TextLink> لكايس دوكس، مستخدم كما هو مع ذكر المصدر والرابط. ومعنى الكلمة هو معنى جذرها من المعاجم (انظر «معاني الجذور» أدناه).</span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">تفسير الوجيز</span>
                        <span className="quran-source-detail">
                            الوجيز في تفسير الكتاب العزيز لأبي الحسن الواحدي، عبر tafsir_api (spa5k)، نص منشور كما هو ومنسوب للواحدي. تغطيته:
                            تفسير كامل لكل سورة. وليس مجموعة مستقلة لأسباب النزول، وإن ذكر بعض الآيات سببها داخل التفسير.
                        </span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">الإعراب</span>
                        <span className="quran-source-detail">إعراب القرآن الميسر، عبر tafsir_api (spa5k)، لكل آية.</span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">الصرف</span>
                        <span className="quran-source-detail">
                            الجذر والنوع والأصل لكل كلمة من{' '}
                            <TextLink href="https://corpus.quran.com/">Quranic Arabic Corpus</TextLink> (الإصدار 0.4). التغطية: ٧٧٣٨٣ كلمة،
                            ولها جذر في ٤٩٩٦٧ كلمة؛ حروف المعاني والضمائر بلا جذر.
                        </span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">معاني الجذور</span>
                        <span className="quran-source-detail">
                            معاني الجذور العربية من المعاجم الكلاسيكية: المفردات في غريب القرآن للراغب الأصفهاني، تاج العروس للزبيدي،
                            الصحاح للجوهري، المحكم لابن سيده، عبر قاعدة بيانات{' '}
                            <TextLink href="https://github.com/AhmedSaadi0/quran-words">Quran Words</TextLink> (رخصة MIT للكود، ونصوص
                            المعاجم منقولة كما هي). التغطية: ١٦١٥ جذرًا من ١٦٤٢ (٨٥٪ من جذور القرآن)، والباقي يظهر «لا يوجد معنى جذري».
                        </span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">خط المصحف</span>
                        <span className="quran-source-detail">
                            KFGQPC HAFS Uthmanic Script (الإصدار 0.18) لمجمع الملك فهد لطباعة المصحف الشريف،{' '}
                            <TextLink href="https://fonts.qurancomplex.gov.sa/">fonts.qurancomplex.gov.sa</TextLink>. الترخيص المرفق بالخط
                            يسمح بالاستخدام والنسخ والتوزيع مجانًا، ويمنع البيع أو التعديل أو إعادة التوزيع بصيغة معدّلة؛ الملف المستخدم
                            منسوخ كما هو بلا أي تعديل أو تجزيء.
                        </span>
                    </div>
                    <div className="quran-link-row">
                        <span className="quran-source-title">خطوط الواجهة</span>
                        <span className="quran-source-detail">
                            Amiri Quran (احتياطي لنص المصحف)، وNoto Naskh Arabic، وIBM Plex Sans Arabic، برخصة الخطوط المفتوحة SIL OFL.
                        </span>
                    </div>
                </div>
            </div>
        </>
    );
}
