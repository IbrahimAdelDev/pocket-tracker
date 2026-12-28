# Pocket Tracker

تطبيق مصروفات عربي بـ React Native (Expo SDK 58) لأندرويد وآيفون: حركات، ميزانية شهرية، تقارير، ديون وأقساط. كله أوفلاين ومن غير إعلانات ولا سيرفر.

## الرفع والبناء

1. اعمل repo فاضي باسم `pocket-tracker` من https://github.com/new (من غير README).
2. افتح Terminal جوه فولدر المشروع:

   ```bash
   git init -b main
   git add .
   git commit -m "Pocket Tracker (React Native)"
   git remote add origin https://github.com/IbrahimAdelDev/pocket-tracker.git
   git push -u origin main
   ```

3. من تبويب **Actions** استنى **Build Android and iPhone** يخلص. الملفين هيظهروا في **Releases**.

كل `git push` بيبني نسخة جديدة لوحده. مش محتاج Android Studio ولا Mac.

## التسطيب

- **أندرويد:** نزّل `PocketTracker-android.apk` على الموبايل وافتحه. الملف لأجهزة 64-bit (arm64)، والتحديث بيتسطب فوق القديم من غير ما البيانات تتمسح.
- **آيفون:** `PocketTracker-iphone-unsigned.ipa` من غير توقيع، ومش هيتسطب مباشرة. وقّعه وسطّبه ببرنامج زي Sideloadly أو AltStore بحساب Apple مجاني (بيتجدد كل 7 أيام)، أو بحساب مطور مدفوع للنشر على App Store أو TestFlight.

البناء للآيفون بيستهلك دقايق macOS. في الـ repo الـ Public مجاني، وفي الـ Private بيتحسب من رصيد الدقايق بمعدل أعلى.

## التطوير

```bash
npm install
npm run web     # معاينة سريعة في المتصفح
npm test        # اختبارات الحسابات
npm run check   # فحص الأنواع
```

| الملف | وظيفته |
|---|---|
| `src/logic.ts` | كل الحسابات (مستقلة عن الواجهة) |
| `src/store.ts` | الحالة والحفظ والتراجع |
| `src/screens.tsx` | الشاشات الأربعة |
| `src/sheets.tsx` | الإضافة والتعديل والإعدادات |
| `src/ui.tsx` | الزجاج والعناصر المشتركة |
| `src/device.ts` | التنبيهات والمشاركة والملفات |

فولدرات `android` و`ios` بتتولد وقت البناء من `app.config.js`، فمتعدلش فيها بإيدك.

## قبل جوجل بلاي

الـ APK موقّع بمفتاح التجربة المعروف بتاع القالب، ومناسب للتسطيب المباشر بس. للنشر لازم مفتاح خاص بيك وملف AAB.
