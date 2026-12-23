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

`npm run build` بيشغّل قبل Vite خطوة `npm run data`:
- `tools/slim-pages.mjs` — يسيب من `src/data/pages.json` الحقول `v/e/j` بس (الباقي غير مستخدم، وكان ١.٧ ميجا).
- `tools/split-qcf.mjs` — يقسّم `src/data/qcf.json` إلى `public/qcf/p1.json … p604.json` (٦٠٤ ملفات، ~٢.٦ ميجا). المجلد ده مولَّد ومش مرفوع على git؛ بيتولّد في كل بناء.

**تحذير:** `npm run sync` بينسخ `src/` و`public/` من `/downloads/quran` (نسخة أقدم) — متشغّلهوش على المصدر الحالي.

### قياس الأداء

```bash
OUT_DIR=/tmp/perfafter/assets/www BASE_PATH=/assets/www/ VITE_LOCAL_FONTS=1 npx vite build
cd /tmp/perfafter && python3 -m http.server 8112 &
node tools/measure-perf.mjs --url http://localhost:8112/assets/www/index.html --turns 20 --cpu 6 --settle 1500
```
`--cpu` نسبة إبطاء المعالج، و`--settle` وقت القراءة بين تقليبة وتقليبة. بيطبع زمن أول صفحة، وسيط/أسوأ التقليب، المهام الطويلة، الذاكرة، وعدد الخطوط المقيمة.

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
- Alias: `quran` · نوع المفتاح: RSA 2048 · صلاحية الشهادة: 21 ديسمبر 2026 → 8 مايو 2054 · التوقيع: SHA256withRSA.
- بصمة الشهادة (SHA-256): `D3:71:97:A5:AE:14:48:D2:10:34:88:73:18:7E:0E:9A:0E:33:D5:D8:89:47:59:A5:3F:D0:13:A6:F2:ED:3C:0B`
- بصمة SHA-1: `7D:6D:51:1D:28:E4:D0:C5:7E:46:39:90:B8:23:E0:7D:6A:6B:FF:20`

### نسخ احتياطية للمفتاح

1. نسخة على Google Drive الخاص بصاحب التطبيق (haabohany@gmail.com)، ملف غير مشارَك:
   `quran-release.jks` — معرّف الملف `1L4ZeAt5y-5GYwLN-GJ5mBwXX_s167pPp`.
2. كلمة السر محفوظة في الـvault باسم `Quran APK keystore (JKS)`.
3. عند الاسترجاع: نزّل `quran-release.jks`، ضعه بجانب `app/build.gradle`، وأنشئ `keystore.properties` بالكلمات:

```properties
storeFile=quran-release.jks
storePassword=<كلمة السر من الـvault>
keyAlias=quran
keyPassword=<نفس كلمة السر>
```

ثم `gradle assembleRelease`. تأكّد أن بصمة الشهادة الناتجة تطابق البصمة أعلاه قبل النشر.

## سجل الإصدارات

| الإصدار | الـcommit | التاريخ | ملاحظات |
| --- | --- | --- | --- |
| 1.0.0 | `ce9f7cf` | 2025-12-21 | أول نسخة: مصحف + تلاوات + تفسير + أذكار، خطوط الصفحات من الشبكة |
| 1.1.0 | `3a565c7` | 2025-12-21 | خطوط الصفحات الـ٦٠٤ داخل التطبيق، نص عثماني بديل، شاشة تحميل |
| 1.1.1 | `bbaa418` | 2025-12-21 | إصلاح تكرار بانر السورة على الصفحة |
| 1.2.0 | `48b13c0` | 2026-12-22 | شريط ظاهر لاختيار القارئ، تحميل خط الصفحة بـ@font-face (توافق آيفون) |
| 1.3.0 | `6d79df0` | 2026-12-22 | شاشة استماع كاملة، تحميل مسبق أعمق، skeleton بدل شاشة الانتظار |
| 1.4.0 | `1c1bebc` | 2026-12-22 | تحميل المصحف كامل مرة واحدة (٦٠٤ خط) مع شريط تقدم وحالة «محمّل بالكامل» |
| 1.4.1 | `15f1a01` | 2026-12-22 | تنسيق صف القارئ في «المزيد» |
| 1.5.0 | `bb3db53` | 2026-12-22 | تصحيح ترتيب الآيات في 24 صفحة: إعادة توليد qcf.json من Quran.com بالسور، وتحقق 6236 آية |
| 1.6.0 | `e2f7b61` | 2026-12-23 | أداء واستقرار: بيانات كل صفحة في ملف، كاش خطوط ٦ وكاش صوت ١٤، تخطيط بمرور واحد، معالجة أخطاء، إيقاف الصوت في الخلفية |

نسخة 1.1.0 بُنيت من `3a565c7`، و1.1.1 من `bbaa418`، وكل إصدارات 1.2.0 حتى 1.4.1 بُنيت من الـcommits المذكورة في الجدول.

## خطوط الصفحات

- ٦٠٤ ملف `p1.woff2` … `p604.woff2` تُنزَّل من
  `https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/`
- لا تُرفع إلى المستودع (حجمها ~٩٥ ميجا). تُوضع في `fonts-qcf/` محليًا قبل بناء نسخة الأندرويد، وفي نسخة الويب تُجلب من الشبكة وتُخزَّن في الكاش.
