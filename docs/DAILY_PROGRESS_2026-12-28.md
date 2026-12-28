# ANRSH DIGITAL — تقرير التقدم 2026-12-28

المستودع: `irched66/ANRSH`
فرع التطوير: `security-phase-1` فقط

## التقدم الملموس
- أُدرج `tests/auth-contract-tests.mjs` ضمن المشغّل الموحد `tests/run-static-contracts.mjs`، حتى تُفحص ثوابت حسابي المكتب الوطني وPBKDF2 وOTP والجلسات والأدوار ضمن CI.
- كشف تشغيل المجموعة الموحدة عيباً في الاختبار القديم نفسه: كان يحاول تمرير Worker ES module إلى `new Function()` رغم وجود `export default` في نهاية الملف. فشل الاختبار لا يدل على فشل المصادقة في Worker؛ بل على طريقة تقييم غير متوافقة مع صيغة الوحدة.
- أُصلح الاختبار ليقتصر على ثوابت المصادقة، مع إبقاء فحص صياغة Worker في `tests/check-javascript.mjs`، وهو الفحص المخصص لذلك بالفعل.

## Commits
- [إدراج اختبار المصادقة الوطنية في المجموعة الموحدة](https://github.com/irched66/ANRSH/commit/217928fbcd9c1691cb6610fbc511e3467a1f5d93)
- [إصلاح اختبار عقد المصادقة ليتوافق مع ES module](https://github.com/irched66/ANRSH/commit/c380c8161418421cc7749dd11a65125c267f0352)

## الاختبارات
على commit الإدراج الأول:
- PASS — Worker/inline JavaScript syntax: ضمن [فحص الأمان الكامل](https://github.com/irched66/ANRSH/actions/runs/52270567974).
- PASS — `security-phase-1-contract`: [run 52270567964](https://github.com/irched66/ANRSH/actions/runs/52270567964).
- PASS — boundary checks: [run 52270567957](https://github.com/irched66/ANRSH/actions/runs/52270567957).
- PASS — static checks: [run 52270567879](https://github.com/irched66/ANRSH/actions/runs/52270567879).
- FAIL — المجموعة الموحدة توقفت عند `tests/auth-contract-tests.mjs` بسبب `Unexpected token 'export'` في wrapper الاختبار القديم؛ تم إصلاح سبب الفشل في commit الثاني أعلاه.
- UNVERIFIED — نتيجة إعادة CI بعد الإصلاح؛ التشغيل الجديد جارٍ/بانتظار الاكتمال ولا أسجل PASS قبل ظهور النتيجة النهائية.

## غير متحقق / العوائق
- UNVERIFIED — تشغيل المصادقة وOTP والجلسات فعلياً على Worker وD1 اختبار معزولين.
- UNVERIFIED — إعداد أسرار Cloudflare ومزود البريد وإرسال OTP في بيئة اختبار. لا تُشارك قيم الأسرار في الدردشة.
- UNVERIFIED — تشفير الوثائق القديمة بصيغة Base64؛ الوثائق الجديدة المشفرة لا تجعل السجلات القديمة مشفرة تلقائياً.
- UNVERIFIED — اعتماد وتشغيل مقترحات D1 على قاعدة اختبار معزولة فقط، والتحقق التشغيلي من 69 ولاية و11 مكتباً.
- UNVERIFIED — الدفع وإثباته، توزيع 20%/80%، البطاقات وQR والإبطال، التقارير الفصلية والإشعارات وCron.

## حدود السلامة
لم يتغير `main`، ولم يحدث merge أو deploy، ولم تُنفذ أي migration على D1 الحية، ولم تُحذف بيانات أو تُرسل رسائل فعلية، ولم تُكشف أسرار.

## الخطوة التالية
التحقق من تشغيل CI بعد إصلاح الاختبار، ثم معالجة تغطية عزل المكتب وصلاحيات كل API على مستوى المسارات الفعلية. تبقى اختبارات Worker/D1 المعزولة ومراجعة ترحيل الوثائق القديمة مطلوبة قبل الاعتماد.
