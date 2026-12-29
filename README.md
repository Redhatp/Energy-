# Energy GYM — نظام إدارة سلسلة صالات رياضية (PWA يعمل دون إنترنت)

**Offline-first gym-chain management PWA — Arabic RTL, modular architecture, no build step.**

---

## 1. نظرة عامة | Overview

تطبيق ويب تثبيتي (PWA) لإدارة سلسلة صالات رياضية: فروع، أنظمة تدريب، أنواع اشتراك، لاعبون وجلسات،
مخزون ومنتجات، مصروفات، تقارير، مستخدمون وصلاحيات، وسجل تغييرات كامل.
كل البيانات محلية على الجهاز (IndexedDB)، والتطبيق يعمل بالكامل دون إنترنت بعد أول تحميل.

An installable, offline-first PWA for managing a gym chain. Vanilla JavaScript ES modules, **no build step**,
every path is relative (`./`) so the folder can be dropped onto GitHub Pages or any static host as-is.

| | |
|---|---|
| اللغة والاتجاه | العربية — RTL |
| الخطوط | خطوط عربية محلية (Cairo / Tajawal / Noto Kufi / Segoe UI) — بدون أي طلب شبكة |
| البناء | لا يوجد build — ES modules مباشرة |
| التخزين | IndexedDB خلف `StorageAdapter` |
| المخطط | مُصدَّر برقم إصدار + هجرات صريحة (`SCHEMA_VERSION = 3`) |
| المزامنة | `SyncEngine` + `CloudSyncProvider` + `DriveSyncAdapter` (خامل) + تصدير/استيراد JSON |
| الاختبارات | `node tests/selftest.mjs` — 16 اختبارًا، و`node tests/ui-smoke.mjs` — 25 شاشة/تفاعل |

---

## 2. التشغيل السريع | Quick start

```bash
# 1) شغّل أي خادم ملفات ساكن (عامل الخدمة يعمل على http/https فقط، لا على file://)
cd energy-gym
python3 -m http.server 8080
# ثم افتح: http://localhost:8080/
```

بدائل: `npx serve .` أو `php -S localhost:8080` أو رفعه على أي استضافة ساكنة.

> ملاحظة: فتح `index.html` مباشرة بـ `file://` يعمل جزئيًا (الوحدات ES تُحمَّل) لكن **عامل الخدمة والتثبيت
> على الشاشة الرئيسية يحتاجان http/https**. استخدم خادمًا محليًا أو GitHub Pages.

### الحساب الافتراضي | Default Super Admin

| اسم المستخدم | كلمة المرور |
|---|---|
| `admin` | `EnergyGym@2026` |

- يُنشأ تلقائيًا عند أول تشغيل، مع دور «سوبر أدمن» وصلاحيات كاملة.
- **غيّر كلمة المرور فورًا**: الإعدادات ← حسابي ← تحديث بيانات الدخول (يسمح بتغيير اسم المستخدم وكلمة المرور
  بعد إدخال كلمة المرور الحالية، ويُطبَّق فورًا).
- كلمات المرور تُخزَّن مجزّأة بـ **PBKDF2-HMAC-SHA256** مع **ملح عشوائي 16 بايت لكل مستخدم** و**210,000 تكرار**.
  لا تُخزَّن أي كلمة مرور نصًّا، ولا تُصدَّر الحقول `hash`/`salt` إلى الواجهة.

---

## 3. النشر على GitHub Pages | Deploy to GitHub Pages

1. أنشئ مستودعًا جديدًا وارفع محتويات مجلد المشروع في الجذر (بحيث يكون `index.html` في الجذر).
2. من المستودع: **Settings → Pages → Build and deployment → Source: Deploy from a branch**
   ثم اختر الفرع `main` والمجلد `/ (root)` واحفظ.
3. انتظر دقيقة، وسيظهر الرابط بالشكل `https://<user>.github.io/<repo>/`.
4. افتح الرابط مرة واحدة وأنت متصل — سيخزّن عامل الخدمة كل الملفات (69 ملفًا) ليصبح التطبيق كاملًا دون إنترنت.
5. لتثبيته: Chrome/Edge → أيقونة التثبيت في شريط العنوان. iOS Safari → مشاركة → «إضافة إلى الشاشة الرئيسية».
   Android Chrome → «تثبيت التطبيق». سطح المكتب → أيقونة التثبيت أو قائمة المتصفح.

كل المسارات نسبية (`./`)، و`start_url` و`scope` نسبيان، لذلك يعمل من مجلد فرعي دون أي تعديل.
ملف `.nojekyll` موجود حتى لا يعالج GitHub Pages الملفات بمرشّح Jekyll.

**تحديث نسخة:** عدّل الملفات ثم غيّر `CACHE_VERSION` في `sw.js` (مثال: `energy-gym-v1.0.0-4`).
عندها يحذف عامل الخدمة الكاش القديم تلقائيًا (انظر قسم «تنظيف الكاش») ويعرض للمستخدم تنبيه تحديث.

---

## 4. البنية المعيارية | Architecture (this is the deliverable)

الفكرة الأساسية: **إضافة ميزة = إضافة وحدة أو هجرة، لا تعديل ملفات قائمة.**

```
js/
  app.js                     نقطة الدخول: تهيئة النواة + تسجيل الوحدات + الدخول/الهيكل
  core/                      نواة عامة تمامًا — لا تعرف أي كيان أو شاشة بعينها
    util.js                  أدوات (تواريخ، أرقام، معرّفات، تنسيق عربي)
    crypto.js                PBKDF2 + ملح عشوائي
    storage.js               StorageAdapter (واجهة) + IndexedDbStorageAdapter + MemoryStorageAdapter
    migrations.js            SCHEMA_VERSION + قائمة الهجرات المرقمة + مشغّل الهجرات
    entities.js              سجل الكيانات: defineEntity({type, permissions, validate, scope})
    repository.js            BaseRepository (CRUD + صلاحيات + تحقق + سجل + أحداث) + RepositoryRegistry
    permissions.js           كتالوج الصلاحيات + الأدوار الافتراضية + can/requirePermission
    auth.js                  الدخول، الجلسة، تغيير بيانات الدخول، إنشاء الحساب الافتراضي
    audit.js                 سجل التغييرات
    events.js                ناقل أحداث واحد (on/once/off/emit + بدل "player.*")
    sync.js                  SyncEngine + CloudSyncProvider + DriveSyncAdapter (خامل)
    backup.js                تصدير/استيراد JSON + وضعا الاستبدال والدمج + سجل التعارضات
    exporters.js             أدوات CSV (UTF-8 + BOM)
    registry.js              سجل الوحدات (ModuleRegistry) — تسجيل وحدة بسطر واحد
    context.js               تركيب السياق: تخزين + هجرات + مصادقة + مزامنة + أحداث + مستودعات + خدمات
  ui/
    components.js            عناصر الواجهة المشتركة (page, card, table, form, field, modal, toast…)
    shell.js                 الهيكل، التنقل، التوجيه بالهاش، شاشة الدخول
  modules/                   وحدة لكل مجال — كل وحدة تملك مساراتها وشاشاتها ومستودعها وتحققها
    dashboard/   module.js
    branches/    module.js  repository.js  views.js  domain.js  seed.js
    subscriptions/ module.js repository.js views.js domain.js seed.js   (الأنظمة + أنواع الاشتراك)
    players/     module.js  repository.js  views.js  domain.js  export.js
    inventory/   module.js  repository.js  views.js  domain.js
    expenses/    module.js  repository.js  views.js  seed.js
    reports/     module.js  reporting.js   views.js  export.js
    staff/       module.js  repository.js  views.js                        (مستخدمون + أدوار + سجل)
    settings/    module.js  views.js
  css/styles.css
  icons/  (icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon-180.png)
  data/   (customer-field-mapping.json, customer-example.csv, customer-example.json)
  tests/  (selftest.mjs, ui-smoke.mjs, dom-shim.mjs, check-syntax.mjs, generate-templates.mjs)
  index.html  manifest.webmanifest  sw.js  package.json  .nojekyll
```

### 4.1 سجل الوحدات (Module registry)

كل وحدة تُصدّر كائنًا افتراضيًا:

```js
export default {
  id: "players",
  title: "اللاعبون",
  icon: "🏋️",
  order: 40,
  nav:    [{ path: "players", label: "اللاعبون", icon: "🏋️", permission: "player.view" }],
  routes: [{ path: "players", title: "اللاعبون", render: renderPlayers },
           { path: "player",  title: "ملف اللاعب", render: renderPlayerProfile }],
  register(ctx) { /* يسجّل مستودعاته ويضيف خدماته إلى ctx.services */ },
  async seed(ctx) { /* بيانات ابتدائية اختيارية */ }
};
```

وإضافتها للتطبيق = سطر واحد في `js/app.js`:

```js
import myModule from "./modules/my-module/module.js";
const MODULES = [dashboard, branches, subscriptions, players, inventory, expenses, reports, staff, settings, myModule];
```

لا يُعدَّل أي ملف آخر: التنقل، التوجيه، الصلاحيات، التصدير والاستيراد، والكاش كلها تعمل تلقائيًا.
(اختبار `9` في الاختبار الذاتي يسجّل وحدة تجريبية ويتحقق من ظهورها في التنقل والتوجيه دون أي تعديل.)

### 4.2 سجل الكيانات والمستودعات (Entity registry + Repository)

الوحدة تُعرّف كياناتها (نوع السجل + صلاحياته + دالة التحقق) قبل إنشاء المستودع:

```js
export const playerEntity = defineEntity({
  type: "player",
  label: "لاعب",
  module: "players",
  scope: "branch",                                  // تصفية تلقائية حسب فروع المستخدم
  permissions: { read: "player.view", create: "player.create", update: "player.edit", delete: "player.delete" },
  validate(input) { /* يعيد السجل منظّفًا أو يرمي ValidationError */ }
});

export class PlayerRepository extends BaseRepository {
  constructor(ctx) { super(ctx, "player"); }
  async register(session, data) { /* منطق المجال */ }
}
```

`BaseRepository` يضمن لكل كتابة: **فحص الصلاحية → تحقق الكيان → كتابة → سجل تغيير → حدث → حالة مزامنة**.
`scope: "branch"` يقيّد غير السوبر أدمن بفروعه تلقائيًا في كل قراءة وكتابة.
`systemOnly: true` (مثل الأصناف) يجعل الكتابة للسوبر أدمن فقط حتى لو وُضعت الصلاحية في دور آخر.

### 4.3 ناقل الأحداث (Event bus)

```js
ctx.events.on("sale.recorded", ({ record }) => { /* وحدة جديدة تتفاعل دون تعديل وحدة المخزون */ });
ctx.events.on("player.*", handler);   // بدل
```
أحداث جاهزة: `branch.created|updated|deleted`, `player.*`, `player.renewed`, `payment.recorded`,
`sale.recorded`, `stockcount.completed`, `permissions.changed`, `settings.changed`, `schema.migrated`.

### 4.4 الهجرات (Versioned schema + migrations)

- رقم الإصدار يُخزَّن في قاعدة البيانات (`meta.schemaVersion`) **وفي كل تصدير** (`schemaVersion` في JSON).
- إضافة حقل أو كيان = هجرة جديدة في `js/core/migrations.js`:

```js
{ version: 4, name: "add-player-photo", description: "حقل صورة اللاعب",
  async up(storage, ctx) { /* تعديل آمن وقابل للتكرار */ } }
```
ثم ارفع `SCHEMA_VERSION` إلى 4. تُشغَّل الهجرات المعلقة بالترتيب عند الإقلاع، وتُسجَّل في شاشة «حول».
الاستيراد يرفض أي ملف `schemaVersion` أحدث من التطبيق ويقبل الأقدم.

---

## 5. نموذج البيانات | Data model

كل السجلات في مخزن واحد `records` بمفتاح `id`، ولكل سجل: `type`, `createdAt`, `updatedAt`, `deleted`, `syncState`.
الحذف **منطقي** (يبقى الأثر في سجل التغييرات وفي النسخ الاحتياطية).

| الكيان | الحقول الأساسية |
|---|---|
| `user` | `username, displayName, phone, roleId, branchIds[], active, salt, hash, iterations, mustChangePassword` |
| `role` | `key, name, description, system, permissions{33 مفتاحًا}` |
| `branch` | `name, code, address, phone, dayTypes[men/women/mixed], shifts[{id,name,start,end,staffIds[]}], active` |
| `system` | `name, kind(iron/cardio/combined/zumba_women/military_prep/custom), branchIds[], sessionsFixed, notes, active` |
| `plan` | `name, category(fixed/sessions/custom), durationMonths, allowedSessions, sessionCount, validityDays, goal, durationDays, price, active` |
| `player` | `code, name, phone, gender, birthDate, nationalId, address, emergencyContact, branchId, systemId, planId, startDate, endDate, totalSessions, usedSessions, agreedPrice, instalments[{id,dueDate,amount,paid,paidAt}], notes, active` |
| `attendance` | `playerId, branchId, at, note` |
| `payment` | `playerId, branchId, amount, kind(subscription/sessions/product/other), method(cash/card/wallet/transfer), at, note` |
| `item` | `name, category, baseUnit, conversionFactor, purchasePrice, salePrice, stockByBranch{branchId:qty}, sku, active` |
| `sale` | `itemId, itemName, branchId, qtyBase, unit, unitPrice, purchasePrice, total, cost, at, playerId?, note` |
| `stockcount` | `branchId, at, lines[{itemId,itemName,theoretical,actual,difference,reason}], note, applied` |
| `expense` | `branchId, categoryId, amount, at, method, description` |
| `expensecategory` | `name, builtin` |
| `audit` | `at, userId, userName, userRole, action, entityType, entityId, entityLabel, branchId, details` |
| `conflict` | `at, recordType, recordId, label, localUpdatedAt, incomingUpdatedAt, winner, resolution` |

### 5.1 قواعد مهمة

- **الأسعار** في `item` لكل **وحدة أساسية** (كيس/باكو/قطعة/علبة). سعر الكرتونة = السعر × `conversionFactor`
  (يُعرض في الشاشة تلقائيًا). الكميات تُخزَّن دائمًا بالوحدة الأساسية، والتحويل يتم في `qtyToBase`.
- **المخزون لكل فرع** (`stockByBranch`)، والبيع يخصم من فرع البيع، والجرد اليومي لكل فرع.
- **المالية**: المتأخر = `agreedPrice − مجموع الدفعات (اشتراك/جلسات/أخرى)`. الأقساط تُسجَّل على اللاعب،
  وسداد القسط يُنشئ دفعة حقيقية في سجل الدفعات.
- **الجلسات**: `totalSessions` يُحسب من نوع الاشتراك (`allowedSessions`) أو من النظام (`sessionsFixed`)،
  والحضور يزيد `usedSessions` ويمنع التسجيل عند نفاد الرصيد.
- **الفروع بالمعرّف**: كل السجلات تحمل `branchId`، والاسم يُقرأ من الفرع لحظة العرض. لذلك إعادة تسمية
  الفرع تظهر فورًا في التقارير واللاعبين والورديات وسجل التغييرات دون أي ترحيل.

---

## 6. الصلاحيات | Roles & permissions

أدوار افتراضية: `super_admin` (كل الصلاحيات)، `branch_manager`، `shift_supervisor`، `reception`،
`accountant`، `storekeeper`. ويمكن إنشاء **أدوار مخصصة** بمفاتيح تشغيل دقيقة (33 صلاحية في 8 مجموعات):
الفروع، الأنظمة، الاشتراكات، اللاعبون، المخزون، المصروفات، التقارير، الإدارة.

- **الفحص في طبقة البيانات** لا في الواجهة: كل عملية كتابة تمر بـ`requirePermission` داخل
  `BaseRepository`، فمناداة الدالة مباشرة من الكونسول تُرفض بـ`PermissionError`.
- الأصناف (إضافة/تعديل/حذف) **للسوبر أدمن فقط** (`systemOnly`)، بينما **الجرد** (`stock.count`) و
  **تعديل المخزون** (`stock.adjust`) صلاحيات قابلة للمنح صراحةً.
- أدوار النظام محمية من التعديل والحذف؛ لتخصيصها أنشئ دورًا مخصصًا.
- سجل التغييرات يسجّل: من أنشأ/عدّل/حذف أي سجل، من شغّل الجرد، من عدّل المخزون، من غيّر صلاحية
  (بما فيها اسم الصلاحية)، ومن سجّل الدخول أو فشل في الدخول.

---

## 7. المزامنة والنسخ الاحتياطي | Sync & backups

- `CloudSyncProvider` واجهة مجردة (`isConfigured/status/connect/test/push/pull`).
- `DriveSyncAdapter` ينفّذها بالكامل لكنه **خامل**: كل الدوال ترجع `{ok:false, inert:true}` و**صفر طلبات شبكة**
  (يتحقق منه الاختبار `6b`). الشاشة تعرض: الحالة، حساب السوبر أدمن، آخر مزامنة، عدد السجلات المعلقة/المتزامنة/المتعارضة،
  وزر «اختبار الاتصال» و«تصدير حزمة مزامنة».
- لكل سجل `syncState`: `pending` / `synced` / `conflict`.
- **تصدير/استيراد JSON كامل** من الإعدادات ← نسخ واستيراد:
  - `replace`: استبدال كامل (يتطلب صلاحية `sync.import`، ويطلب إعادة دخول بعد التنفيذ).
  - `merge`: دمج ذكي حسب `updatedAt`، والأحدث يفوز، وكل تعارض يُسجَّل في جدول `conflict` ويُعرض في الشاشة.
- التصدير يحتوي `schemaVersion` + `exportedAt` + `updatedAt` + عدّادات لكل نوع.

---

## 8. التقارير وتصدير Excel | Reports & Excel

- لوحة تحكم: منتجات مباعة في كل الفروع بسعر الشراء والبيع والهامش (مبلغ ونسبة)، إيراد اليوم/الشهر،
  صافي التدفق، المتأخرات، الجلسات المتبقية.
- تقارير من أي تاريخ إلى أي تاريخ + فترات جاهزة (يومي/أسبوعي/شهري/سنوي)، لكل فرع أو لكل الفروع:
  إيراد (اشتراكات/جلسات/منتجات/أخرى)، مصروفات، صافي، متأخرات، حضور، وعدد اللاعبين.
  الاختبار `4` يتحقق أن مجموع تقارير الفروع = تقرير كل الفروع.
- **التصدير CSV بترميز UTF-8 مع BOM** (`\uFEFF`) وفواصل CRLF، لذلك تظهر العربية صحيحة في Excel مباشرة.
  تُصدَّر: ملخص التقارير، المنتجات، الدفعات، المصروفات، والتطور اليومي.

### تصدير قاعدة العملاء | Customer data export

من الإعدادات ← تصدير العملاء:

| الملف | الوصف |
|---|---|
| `energy-gym-customers-YYYY-MM-DD.json` | كل العملاء + `schemaVersion` + `updatedAt` + `fieldMapping` + مراجع الفروع/الأنظمة/الاشتراكات |
| `energy-gym-customers-YYYY-MM-DD.csv` | نفس البيانات بأعمدة القالب، UTF-8 + BOM |
| `customer-field-mapping.json` | قالب ربط الحقول (29 حقلًا: العمود، المعنى، النوع، مطلوب، ملاحظات) |
| `customer-example.csv` / `.json` | ملف مثال جاهز بنفس القالب |

نفس الملفات موجودة جاهزة في مجلد `data/` (مولّدة بـ`node tests/generate-templates.mjs`).
للربط المستقبلي بأنظمة مثل **Query / Qwery** أو **Google Drive**: استخدم `customer_id` كمفتاح تحديث،
و`code` للبحث، ولا تعتمد على الاسم (غير فريد). عند إضافة حقول جديدة أضفها إلى `CUSTOMER_FIELD_MAPPING`
في `js/modules/players/export.js` (مصدر واحد للحقيقة) وأعد توليد ملفات `data/`.

---

## 9. الاختبارات | Tests

```bash
node tests/selftest.mjs        # 16 اختبارًا لطبقة البيانات والبنية وملفات PWA
node tests/ui-smoke.mjs        # 25 شاشة/تفاعل عبر DOM مصغّر (بدون متصفح)
node tests/app-boot.mjs        # تشغيل js/app.js الحقيقي: تهيئة + شاشة دخول + دخول + لوحة تحكم
node tests/check-syntax.mjs    # node --check على كل ملفات JS
node tests/generate-templates.mjs  # إعادة توليد ملفات data/
```

نتائج آخر تشغيل: **selftest 16/16 نجاح**، **ui-smoke 25/25 نجاح**، **app-boot 6/6 نجاح**،
**58 ملف JS بلا أخطاء نحوية**، **150 استيرادًا نسبيًا كلها موجودة**.

`tests/dom-shim.mjs` تمثيل مصغّر لـ DOM يسمح بتشغيل الواجهة في Node. لتشغيل نقطة الدخول الحقيقية في الاختبار
يوجد منفذ واحد للتخزين: `globalThis.__ENERGYGYM_STORAGE__` (غير معرّف في المتصفح، فلا أثر له).

---

## 10. حدود معروفة | Known limitations (صريحة)

1. **المزامنة السحابية غير مفعّلة**: `DriveSyncAdapter` خامل بطلب صريح من المتطلبات. لا يوجد أي طلب شبكة،
   والمزامنة بين الأجهزة حاليًا يدوية عبر تصدير/استيراد JSON.
2. **لا خادم ولا تسجيل دخول عبر الشبكة**: كل شيء محلي. من يملك الجهاز يملك قاعدة البيانات (حماية بكلمة مرور
   للتطبيق لا تعني تشفير القرص).
3. **لم يُختبر في متصفح حقيقي داخل هذه البيئة**: الواجهة اجتازت اختبار DOM مصغّر (رسم كل الشاشات + إنشاء لاعب
   عبر النموذج)، لكن التثبيت على الشاشة الرئيسية، وعامل الخدمة، والعرض الفعلي على iOS/Android
   **تحتاج تحققًا يدويًا** — الخطوات في القسم 3.
4. **الجرد لا يمنع الجرد المتكرر في اليوم نفسه**؛ يُسجَّل كل جرد كسجل مستقل (مفيد للمقارنة).
5. **`stockcount.applied`** يطبّق الفروق على مخزون الفرع فقط عند امتلاك `stock.adjust`.
6. **الترقيم لاتيني (1,234.50)** في كل الشاشات؛ النصوص عربية بالكامل. يمكن تغيير التنسيق من `js/core/util.js`.
7. **لا دعم للمرفقات/الصور** (مثل صورة اللاعب أو إيصال المصروف) في هذا الإصدار؛ مكانها جاهز كهجرة جديدة.
8. **تصدير Excel هو CSV+BOM** (المسار الآمن بدون build). ملف `.xlsx` حقيقي يحتاج مكتبة خارجية.

---

## 11. كيف تضيف ميزة | How to extend (بدون إعادة بناء)

**إضافة شاشة داخل وحدة قائمة:** أضف مسارًا في `routes` الخاص بالوحدة + دالة عرض تستخدم `ui/components.js`.

**إضافة وحدة جديدة (مثال: «الحصص الجماعية»):**
1. أنشئ `js/modules/classes/module.js` (+ `repository.js`, `views.js` حسب الحاجة).
2. عرّف الكيانات بـ`defineEntity` وسجّل المستودعات في `register(ctx)`.
3. أضف الخدمات التي تريد مشاركتها إلى `ctx.services.classes`.
4. أضف سطرًا واحدًا في `js/app.js`.
5. إن احتجت حقولًا جديدة في كيان قائم، أضف هجرة في `migrations.js` وارفع `SCHEMA_VERSION`.

**إضافة حقل لكيان قائم:** عدّل `validate` في ملف مستودع الوحدة + أضف هجرة لتعبئة القيمة الافتراضية للسجلات القديمة.

---

## 12. English summary

Energy GYM is a complete offline-first gym-chain management PWA: Arabic RTL UI, no build step, relative paths,
installable on iOS/Android/desktop, fully functional offline after the first load (service worker precaches 69 files).

- **Stack:** vanilla JavaScript ES modules + IndexedDB. No frameworks, no bundler.
- **Architecture:** one folder per domain module (`branches`, `subscriptions`, `players`, `inventory`, `expenses`,
  `reports`, `staff`, `settings`, `dashboard`). Each module owns its routes, views, validation and repositories and
  registers itself through a module registry — adding a module is one import line, not edits across files.
  A generic entity registry + `BaseRepository` keep all permission checks, validation, auditing, events and sync
  bookkeeping in one place. Core contains no domain logic (enforced by a test).
- **Schema:** versioned (`SCHEMA_VERSION = 3`) with explicit ordered migrations; the version is stored in the database
  and in every export; imports reject newer schemas.
- **Security:** PBKDF2-HMAC-SHA256, per-user 16-byte random salt, 210k iterations; permissions enforced in the data
  layer (`PermissionError` even on direct calls); full audit log (who created/edited/deleted, who ran a stock count,
  who changed a permission).
- **Sync:** `CloudSyncProvider` interface + inert `DriveSyncAdapter` (zero network calls, verified by a test) +
  manual JSON export/import with `replace` or smart `merge` by `updatedAt` and a conflict log.
- **Reports:** dashboard with product margins, arbitrary date ranges, per-branch and all-branch breakdowns,
  CSV export with UTF-8 BOM (Arabic-safe in Excel).
- **Default login:** `admin` / `EnergyGym@2026` — change it immediately in Settings → My account.
- **Tests:** `node tests/selftest.mjs` (16/16), `node tests/ui-smoke.mjs` (25/25),
  `node tests/app-boot.mjs` (6/6, runs the real `js/app.js`), `node tests/check-syntax.mjs` (58 files clean).

**Known limitations:** cloud sync is wired but inert by design; everything is device-local (no server); the UI was
validated through a DOM shim in Node, not a real browser — installability and service-worker behaviour on real
devices still need a manual check (steps in section 3); no attachments/images yet; "Excel" export is CSV+BOM.
