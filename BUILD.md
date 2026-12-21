# بناء التطبيق (BUILD.md)

## إصدارات الأدوات

| الأداة | الإصدار |
| --- | --- |
| Node.js | 22.24.0 |
| npm | 10.9.9 |
| Vite | 5.4.21 |
| React | 18.3.x |
| JDK | Temurin 17.0.21.1+2 |
| Gradle | 8.7 |
| Android Gradle Plugin | 8.5.2 |
| Android SDK Platform | 34 |
| Android Build-Tools | 34.0.0 |
| minSdk / targetSdk | 26 (أندرويد ٨) / 34 |

## نسخة الويب (PWA)

```bash
npm install
BASE_PATH=/quran-mushaf-app/ npm run build   # ينتج dist/ ويولّد sw.js
npm run serve                                # http://localhost:8099/quran/
```

النشر على GitHub Pages: ارفع `dist/` على فرع `gh-pages` (المصدر: الفرع `gh-pages` والمجلد `/`).

## نسخة الأندرويد (APK)

1. ابنِ نسخة الويب بمسار الأصول ومصدر خطوط محلي:

```bash
OUT_DIR=/tmp/apk-dist BASE_PATH=/assets/www/ VITE_LOCAL_FONTS=1 npx vite build
cp -r fonts-qcf /tmp/apk-dist/fonts/qcf          # خطوط الصفحات الـ٦٠٤ (خارج المستودع)
OUT_DIR=/tmp/apk-dist BASE_PATH=/assets/www/ node tools/make-sw.mjs
rm -rf android/quranapp/app/src/main/assets/www
cp -r /tmp/apk-dist android/quranapp/app/src/main/assets/www
```

2. ابْنِ ووقّع:

```bash
cd android/quranapp
JAVA_HOME=<jdk17> ANDROID_HOME=<sdk> gradle assembleRelease
```

المخرَج: `app/build/outputs/apk/release/app-release.apk`.

## التوقيع

- المفتاح `quran-release.jks` (alias: `quran`) **ليس في المستودع**.
- يُحفظ في مخزن دائم خارج المستودع، وكلمة سره محفوظة في الـvault باسم `Quran APK keystore (JKS)`.
- ملف `keystore.properties` (كلمة السر) لا يُرفع ولا يُشارك.
- أي تحديث مستقبلي لازم يُوقّع بنفس المفتاح وإلا لن يُثبَّت فوق النسخة الحالية.
- بصمة الشهادة (SHA-256): `d37197a5ae1448d210348873187e0e9a0e33d5d8894759a53fd013a6f2ed3c0b`

## سجل الإصدارات

| الإصدار | الـcommit | التاريخ | ملاحظات |
| --- | --- | --- | --- |
| 1.0.0 | `ce9f7cf` | 2025-12-21 | أول نسخة: مصحف + تلاوات + تفسير + أذكار، خطوط الصفحات من الشبكة |
| 1.1.0 | `bbaa418` | 2025-12-21 | خطوط الصفحات الـ٦٠٤ داخل التطبيق، نص عثماني بديل، شاشة تحميل |
| 1.1.1 | `bbaa418` | 2025-12-21 | إصلاح تكرار بانر السورة على الصفحة |

الـcommit `bbaa418` هو المصدر الذي بُنيت منه نسختا 1.1.0 و1.1.1.

## خطوط الصفحات

- ٦٠٤ ملف `p1.woff2` … `p604.woff2` تُنزَّل من
  `https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/`
- لا تُرفع إلى المستودع (حجمها ~٩٥ ميجا). تُوضع في `fonts-qcf/` محليًا قبل بناء نسخة الأندرويد، وفي نسخة الويب تُجلب من الشبكة وتُخزَّن في الكاش.
