# لبسة الأمير — متجر البدلات والأطقم الرسمية للأولاد

**أناقة الصغار.. فخامة الحضور**

Arabic-first (RTL) e-commerce storefront for a single Algerian boutique selling **boys' formalwear only**. Cash on delivery, orders delivered to the merchant's Telegram, catalog managed by the merchant in Sanity Studio.

| Layer | Choice |
|---|---|
| Storefront | React 19 + Vite 8 + Tailwind CSS 4, React Router 7 |
| Content / merchant dashboard | Sanity (hosted Content Lake + Sanity Studio in [`studio/`](studio/)) |
| Hosting | Vercel (static site + Vercel Functions in [`api/`](api/)) |
| Orders | `POST /api/orders` → Telegram Bot API |

There is no custom backend and no self-managed database.

---

## 1. Quick start (demo mode, no accounts needed)

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # 51 unit tests (validation, pricing, delivery, bulk changes, Telegram, cart, filters)
npm run build        # production build to dist/
```

With no `VITE_SANITY_PROJECT_ID` set, the storefront runs on a **demo catalog** ([`shared/demo-catalog.js`](shared/demo-catalog.js)): 8 sample products with no photos, and a gold banner at the top saying it's demo mode. You can click through the whole flow: browse → filter → choose a size → cart → checkout.

Demo mode also uses **demo delivery settings** ([`shared/demo-delivery.js`](shared/demo-delivery.js)). These are *illustrative prices for a few wilayas only, not courier rates*, and they are never seeded into Sanity. The demo covers all four states: Sétif has stop desk disabled, Tindouf is disabled, and most wilayas are unconfigured.

`npm run dev` also serves the `/api` functions locally (a small Vite plugin in [`vite.config.js`](vite.config.js)), so checkout calls the real order endpoint:
- Without Telegram variables, the order is **refused** with "استقبال الطلبات غير مفعّل حالياً". Nothing pretends to succeed.
- With `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` in `.env.local`, demo orders are really sent, prefixed with `🧪 طلب تجريبي`.

---

## 2. Brand identity

Taken from the original logo ([`logo/amir-logo.jpg`](logo/amir-logo.jpg)).

**Logo usage.** The logo file is used as-is: copied to `public/brand/logo.jpg`, always square, never redrawn or recolored. The JPG has its own dark backdrop, so a radial CSS mask (`.logo-feather`) feathers only its outer edge to blend into the dark bands. It appears in the header, footer, the loading screen, the favicon/app icons and the 1200×630 share image. `npm run brand:assets` regenerates the derived files from the original.

**Palette** (sampled from the logo):

| Token | Hex | Use |
|---|---|---|
| `ink` | `#0F0F12` | header, hero, footer: matches the logo's backdrop |
| `ink-soft` | `#1B1B20` | raised surfaces on ink; the logo's own top-light |
| `gold` / `gold-light` / `gold-deep` | `#C6AA7A` / `#E0C59A` / `#947B5C` | **only on ink surfaces** (metallic range of the logo) |
| `ivory` / `linen` | `#F7F4EE` / `#ECE6DB` | page background / secondary surfaces |
| `bronze` | `#7A5F3A` | accents and links on ivory (gold on ivory fails contrast) |
| `stone` | `#6E6A63` | secondary text |

**Type.**
- **Amiri** (classical Naskh) for headings. It sits naturally beside the logo's Naskh wordmark, and its name means "princely".
- **Readex Pro** for text and UI.

**Signature motif: the tailor's tape.** Sizing is the hardest part of buying children's formalwear, so the one bold device is a measuring tape:
- in cm, running beside the hero portrait;
- as a height scale placing each size at a child's height;
- as the size selector on product pages.

Everything else stays quiet: square-cut images, hairline rules, no shadows. There is one load animation, and `prefers-reduced-motion` is respected.

---

## 3. Project structure

```
api/                     Vercel Functions
  orders/index.js        POST /api/orders  → validate → re-price → Telegram
  sitemap.js             GET  /sitemap.xml (live from Sanity)
  robots.js              GET  /robots.txt
server/                  server-only logic (never imported by src/)
  handle-order.js        order flow, spam traps, idempotency, rate limits, price re-check
  order.js               pricing + Telegram message format
  telegram.js            Bot API client (plain text, retries, chunking)
  catalog.js             authoritative product reads from Sanity
  delivery-config.js     authoritative delivery settings (live API, no cache)
  sanity.js              shared server Sanity client (useCdn: false)
  guards.js              rate limiter, duplicate-submission store, origin check
shared/                  used by BOTH browser and server
  order-rules.js         cart line validation (light: used by the cart bundle)
  customer-rules.js      customer + wilaya/commune validation (same rules both sides)
  delivery.js            delivery pricing rules: quotes, availability, bulk-change maths
  wilayas.js  communes.js  geo/   Algerian administrative dataset (generated, see geo/README.md)
  phone.js  money.js  text.js  demo-catalog.js  demo-delivery.js
src/
  pages/                 Home, Catalog, Product, Cart, Checkout, OrderSuccess, SizeGuide
  layouts/               StoreLayout, Header, Footer
  components/            BrandLogo, ProductImage, TapeMeasure, Sheet (<dialog>), SearchSelect (combobox), Controls…
  features/products/     catalog API, hooks, filters, ProductCard, SizeTape, gallery
  features/cart/         reducer (pure), context + localStorage, validation vs live catalog
  features/checkout/     submit-order.js, DeliveryOptions (method + price cards)
  features/delivery/     published delivery settings for checkout
  sanity/                public read-only client, GROQ queries, image URLs
  hooks/                 useQuery (tiny cache), useSeo
studio/                  Sanity Studio (merchant dashboard) + schemas + starter seed
  components/delivery/   إدارة التوصيل: table, inline editing, bulk tools, undo
tests/                   node:test unit tests
scripts/                 brand asset generator, seed generator, geo dataset generator
```

---

## 4. Set up Sanity (catalog + merchant dashboard)

1. **Create the project.** Create a free account at <https://www.sanity.io>. Then, in `studio/`:
   ```bash
   cd studio
   npm install
   npx sanity login
   npx sanity init --bare      # creates a project + "production" dataset, prints the project ID
   cp .env.example .env        # set SANITY_STUDIO_PROJECT_ID=<id>
   ```
2. **Make the dataset public (read-only).** At <https://www.sanity.io/manage> → project → *Datasets*, set `production` to **Public**. Anonymous visitors can then read *published* documents only. They can never write, and never see drafts. *(Alternative: keep it private and set `SANITY_READ_TOKEN`, a **Viewer** token, on Vercel. The order function then uses it, but the browser storefront cannot read a private dataset without a proxy. Public is the intended setup.)*
3. **Allow the storefront's origin.** *API → CORS origins*: add `http://localhost:5173` and your production URL (e.g. `https://libsat-al-amir.vercel.app`). Credentials are **not** needed.
4. **Import the starter data (optional).** This loads 6 categories, 3 occasions, store settings with default copy, and **delivery settings listing the 69 wilayas, all unpriced and disabled**:
   ```bash
   npm run seed
   ```
   It contains **no products, no size-chart numbers and no delivery prices**. The merchant adds the real ones. (`--missing` never overwrites documents that already exist. Without the seed, the merchant can also create the delivery table from Studio with one click.)
5. **Run or deploy the Studio:**
   ```bash
   npm run dev        # http://localhost:3333
   npm run deploy     # https://<name>.sanity.studio — the merchant's dashboard
   ```
6. **Give the merchant access.** In *manage → Members*, invite the merchant's email with the **Editor** role. Studio sign-in is authenticated by Sanity, and only invited members can edit.
7. **Point the storefront at Sanity.** Set `VITE_SANITY_PROJECT_ID` (and `SANITY_PROJECT_ID` for the functions) in `.env.local` / Vercel.

Changes appear on the storefront **without a rebuild**: the site queries Sanity's CDN at runtime, and published edits show within about a minute.

### Schemas ([`studio/schemaTypes/`](studio/schemaTypes/))

- **Product**
  - Basics: name, slug, SKU, category, occasions, price, discount price (validated to be lower than the price), description, details list.
  - Photos: main image (with hotspot and alt text) and an orderable gallery.
  - Sizing and stock: age range, and **sizes with stock per size** (+ age label and child height in cm). Duplicate sizes are rejected. Total stock = sum of the size stocks.
  - Colors: name + hex.
  - Display: active/hidden, featured, best seller, creation date, SEO description.
- **Category**: name, slug, description, image, display order, active.
- **Occasion** (shopping by event: weddings, Eid…): same fields as a category.
- **Delivery settings / إدارة التوصيل** (single document `deliverySettings`). See [section 8](#8-delivery-management-إدارة-التوصيل).
- **Store settings** (single document): hero photo + caption + linked product, intro text, assurances, delivery note, contact details and social links, **size chart table**, sizing advice.

The Studio desk also has merchant shortcuts: *hidden products*, *sold out*, and *at least one size sold out*.

---

## 5. Set up Telegram (order notifications)

1. In Telegram, talk to **@BotFather** → `/newbot` → copy the **token**.
2. Send any message to your new bot from the merchant's account (or add the bot to a private group and send a message there).
3. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and copy `message.chat.id`. Group IDs are negative, e.g. `-1001234567890`.
4. Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` on Vercel. These are **server-only**; never prefix them with `VITE_`.
5. Place a test order and check that it arrives.

**Message format** (sent as plain text, so customer input can't inject formatting or links). Every value comes from the server: the customer data as validated, product prices re-read from Sanity, and the delivery fee from the published delivery settings.

```
👑 لبسة الأمير – طلب جديد

رقم الطلب: #ORD-261201-EQB8

معلومات الزبون:
الاسم: محمد أمين
الهاتف: 0661 23 45 67
الولاية: وهران
رمز الولاية: 31
البلدية: السانية
العنوان: حي 5 جويلية، عمارة 12، الطابق 3

معلومات التوصيل:
طريقة التوصيل: إلى المنزل
سعر التوصيل: 500 دج

تفاصيل المنتجات:
- بدلة ثلاثية كحلية بصدرية (LA-SU-101)
  المقاس: 6
  اللون: كحلي
  الكمية: 1
  السعر: 14 500 دج

ملخص الحساب:
مجموع المنتجات: 14 500 دج
التوصيل: 500 دج
المجموع النهائي: 15 000 دج

طريقة الدفع: الدفع عند الاستلام

ملاحظات إضافية: طول الطفل 118 سم

⚠️ المخزون غير محجوز تلقائياً. تأكد من توفر القطع قبل تأكيد الطلب مع الزبون.
```

(The prices above are an example.) For a wilaya numbered 59–69, a line such as `(ولاية جديدة، كانت تابعة لولاية 03 - الأغواط)` follows the wilaya code. During the 2026 transition, couriers may still book these wilayas under the old code.

---

## 6. Deploy to Vercel

1. Push this folder to a Git repository and import it in Vercel. The framework (Vite) and settings are read from [`vercel.json`](vercel.json).
2. Add the environment variables from [`.env.example`](.env.example) (Production + Preview).
3. Deploy, then add the production URL to Sanity's CORS origins (step 4.3) and set `SITE_URL` / `VITE_SITE_URL`.

`vercel.json` includes:
- SPA routing, with `/sitemap.xml` and `/robots.txt` served by functions;
- immutable caching for hashed assets;
- security headers, including a Content-Security-Policy that only allows the Sanity CDN and Google Fonts.

---

## 7. How an order works (and what it does *not* do)

1. The browser sends:
   - **product IDs, size, color and quantity**;
   - the customer's details;
   - the **wilaya code, the commune's ONS code and the delivery method**;
   - the delivery fee and products subtotal the customer **saw**. These are used only for comparison, never for pricing.
2. `/api/orders` checks, in order:
   - origin, per-IP rate limit, body size, the honeypot field and the minimum fill time;
   - customer fields, with the same rules as the form ([`shared/customer-rules.js`](shared/customer-rules.js)):
     - Algerian mobile/fixed numbers, with Arabic-Indic digits accepted;
     - one of the 69 wilayas;
     - a commune that **belongs to that wilaya**;
   - every line against **live Sanity data**: product active, size exists, colour valid, size stock ≥ quantity. **Prices are recomputed on the server.**
   - the **published delivery settings**, read live with no CDN and no cache: the wilaya must be active and the method enabled with a price. **The delivery fee comes from Sanity, never from the browser.**
   - if the fee or subtotal differs from what the customer saw (price changed meanwhile, or a tampered request), nothing is sent. The response (`409 price_changed`) carries the new amounts, and checkout asks the customer to confirm the new total.
3. The message is sent to Telegram, with one retry on rate limiting or server errors and a timeout.
4. **Only if Telegram confirms delivery** does the customer see the confirmation page and the cart get emptied. On any failure the customer gets an explicit error, the cart is kept, and they can retry.
5. Each checkout attempt carries a submission ID, so a double-click or a retry after a lost response does not send the order twice. Separately, an order with the same phone, destination, method and items within 10 minutes counts as the same order (for example after a refresh), and its existing order number is returned.

**Limitations of this MVP, by design:**
- **No order database.** Orders exist only in Telegram. There is no order history or status tracking in the dashboard.
- **Stock is not reserved or decremented automatically.** After confirming an order by phone, the merchant lowers the stock in Studio. The Telegram message reminds them.
- **Order numbers** are date + random suffix (`ORD-YYMMDD-XXXX`), not sequential `#ORD-001`. A global counter would need storage.
- **"Best sellers" is a manual flag**, since there is no sales data to compute it from.
- **Rate limiting and duplicate protection are in-memory per function instance**: effective against double-clicks, refresh-resubmits and casual spam, but not a global guarantee. For strict limits, back [`server/guards.js`](server/guards.js) (`IdempotencyStore`) with a shared store (e.g. Upstash Redis via the Vercel Marketplace).
- **Delivery prices are entered manually by the merchant.** No courier API (Yalidine, ZR Express…) is connected. There are no automatic labels and no tracking. See section 8.
- **Wilayas and communes:** 69 wilayas and 1,541 communes per Law 26-06 (2026). The data is generated; see [`shared/geo/README.md`](shared/geo/README.md) for sources and how to update it.

---

## 8. Delivery management (إدارة التوصيل)

Two methods: **home delivery** (التوصيل إلى المنزل) and **office pickup** (التوصيل إلى المكتب, *Stop Desk*). Each wilaya has its own price per method and its own on/off switches. The merchant manages all of it in Studio, with no code and no JSON.

### Data model

There is one singleton document, `deliverySettings` ([`studio/schemaTypes/deliverySettings.js`](studio/schemaTypes/deliverySettings.js)). It holds a `rates` array with one row per wilaya:

| Field | Type | Meaning |
|---|---|---|
| `wilayaCode` / `wilayaName` | number / string | official code (1–69) and Arabic name (read-only) |
| `active` | boolean | delivery to the whole wilaya |
| `homeEnabled` / `homePrice` | boolean / integer DZD | home delivery |
| `deskEnabled` / `deskPrice` | boolean / integer DZD | stop desk |
| `notes` | text | shown to the customer for that wilaya |
| `updatedAt` | datetime | last change to that row |

The document also has `defaults` (used only to add missing wilayas) and `lastBulk` (a hidden snapshot that powers **undo**).

**Why one document and not 69:**
- A bulk change is **one atomic transaction and one Publish**, so customers never see half an update.
- Drafts work natively.
- 69 rows is far below Sanity's limits.
- Uniqueness of wilaya codes is enforced in one place.

**Validation blocks publishing** when:
- a wilaya appears twice, or its code is unknown;
- a price is negative, a decimal, or above 50 000 DZD;
- a method is enabled with no price.

**Availability rule** ([`shared/delivery.js`](shared/delivery.js)): a method is offered **only if** the wilaya is active, the method is enabled, **and** a valid price was entered. Anything missing or malformed means *unavailable*, never "free" and never a default price. The seed lists all 69 wilayas unpriced and disabled.

### Merchant tools (Studio → إدارة التوصيل)

The custom input [`studio/components/delivery/`](studio/components/delivery/) is Arabic and RTL. It is a real table when the pane is wide and stacked rows on a phone.

- **Status banner:** the draft is compared with the published version, and the banner names the wilayas whose changes are not yet live.
- **Inline editing:** price inputs (Arabic-Indic digits accepted), method switches, wilaya switch, notes.
- **Search** by name or code. **Filters:** active, inactive, home on, desk on, needs review.
- **Selection:** individual, select shown, select all active, clear.
- **Bulk price changes:**
  - operations: ± fixed amount, ± percentage (rounded to 10 / 50 / 1 DZD), or one fixed price;
  - targets: home only, desk only, or both;
  - scope: the selected wilayas or all active wilayas.
  - The dialog shows a **preview of every old → new price** and what will be skipped and why. It applies nothing until a **two-step confirmation**.
  - Disabled methods and inactive wilayas are skipped unless the merchant explicitly includes them.
  - Any result below 0 **refuses the whole operation**.
- **Bulk enable/disable** of a wilaya or of a method. Enabling a method that has no price is refused for that row.
- **Undo the latest bulk change.** The snapshot is stored in the document, and a preview shows the values that will come back. Sanity's document history covers older versions.
- **Add missing wilayas** (first-time setup, or after a future change to the administrative map). This uses `defaults` only for rows that don't exist yet.

### Checkout

The sequence is: name → phone → wilaya → commune → address → delivery method → price → total → review → confirm.

- **Wilaya:** a searchable combobox that matches Arabic (forgiving hamza and ta marbuta), Latin names and codes. Wilayas without delivery are flagged in the list.
- **Commune:** a combobox restricted to the chosen wilaya's communes. Free text can never become a value. Changing the wilaya **resets the commune and the method**.
- **Methods:** only the available methods are shown, each with its price. If none is available, a clear Arabic message appears and the submit button is disabled.
- **Totals:** total = products subtotal + **one** delivery fee per order. It updates immediately, and is shown again above the button on mobile.
- **Freshness:** delivery settings are read only on the checkout page, through Sanity's live API (no CDN), and re-read on every checkout visit. A just-published price shows immediately.

### Server-side validation

See [`server/handle-order.js`](server/handle-order.js), which follows the 11 steps of the brief:
1. Wilaya valid.
2. Commune belongs to it.
3. Delivery settings read live from Sanity (`useCdn: false`, published only).
4. Wilaya active.
5. Method enabled.
6. Authoritative price.
7. Product prices re-read.
8. Subtotal recomputed.
9. Total recomputed and compared with what the customer saw. Any difference returns `409 price_changed` with the new amounts, and nothing is charged silently.
10. Server-side order number.
11. Telegram.

### Future courier integration

Nothing is integrated today, and the code does not pretend otherwise.
- Checkout, validation and Telegram depend only on the normalized config shape (`{ rates: Map(code → row) }`) and on `quoteDelivery()`.
- To add Yalidine, ZR Express or another courier, write a loader next to [`server/delivery-config.js`](server/delivery-config.js) that builds the same shape from the courier's rate API, and select it there.
- Labels and tracking would be new features, outside the order flow.

### Wilayas and communes

The dataset covers 69 wilayas (Law 26-06, JO n° 25 of 5 April 2026) and 1,541 communes with official ONS codes. It is generated by `npm run geo:build` and kept apart from components and from prices. Provenance, cross-check and update procedure: [`shared/geo/README.md`](shared/geo/README.md).

---

## 9. SEO & performance

- Arabic `lang="ar" dir="rtl"`, semantic landmarks, breadcrumbs, per-page titles/descriptions/canonical URLs, and `noindex` on cart and checkout.
- **Product pages** set their own title, description, Open Graph image (from the product photo) and **schema.org `Product` JSON-LD** (DZD price, availability).
- Live `sitemap.xml` (products, categories, occasions) and `robots.txt`.
- Images come from the Sanity CDN in WebP/AVIF with `srcset`, honour the merchant's crop/hotspot, lazy-load, and use the blurred LQIP placeholder. The hero image is `fetchpriority="high"`.
- Every route except the homepage is code-split.

**Known limitation:** this is a client-rendered SPA. Google renders JavaScript and sees per-product metadata. **Facebook/WhatsApp link previews do not run JavaScript**, so shared product links show the site-wide preview (logo and tagline) rather than the product photo. Per-product social previews would need server rendering, or a small function that serves meta tags to crawlers, which is a possible next step.

---

## 10. Testing

**Done:**
- `npm test`: 51 unit tests, including the delivery acceptance scenarios (tests 2–9 of the brief):
  - geography: 69 wilayas, 1,541 unique communes, commune ↔ wilaya consistency, Arabic/Latin/code search;
  - delivery: availability rules (inactive, disabled, unconfigured, duplicate rows), quotes, bulk +/−/%/set with preview data, never negative, disabled methods untouched, selective updates, defaults never overwrite, undo snapshot, Studio validation, draft-vs-published diff;
  - order handler: manipulated fee refused (409), price changed during checkout then confirmed, disabled method / inactive wilaya refused, commune from another wilaya refused, Sanity outage (502), refresh-resubmit not sent twice, exact Telegram lines;
  - phone, wilaya and customer validation;
  - server-side pricing (client prices ignored);
  - stock, size and colour rejection;
  - the exact Telegram message format;
  - message chunking;
  - the Telegram client's success, retry and failure paths (and that the token never leaks into errors);
  - the order handler end-to-end: success only after delivery, duplicate submission not re-sent, 502 on Telegram failure, 503 when unconfigured, honeypot, too-fast submission, cross-origin requests, rate limit;
  - the cart reducer (distinct lines per size/colour, stock caps, corrupted storage) and catalog filters.
- **Browser end-to-end run** (headless Chrome, 390px mobile and 1440px desktop), 14 checks:
  - no horizontal scroll on any page at 390px;
  - size and Arabic-search filters;
  - size required before adding to cart; sold-out size disabled;
  - two sizes = two cart lines; cart persists across reloads;
  - checkout field errors and focus; invalid phone rejected;
  - a full order delivered to a **local mock of the Telegram API**, then the cart emptied;
  - with Telegram unconfigured, the order refused and the cart kept.
- **Delivery browser end-to-end** (headless Chrome against `npm run dev` in demo mode + a local Telegram mock), 14 checks:
  - wilaya search by Arabic name, code and Latin name;
  - communes limited to the chosen wilaya, and reset when the wilaya changes;
  - method and price cards; the total updates when the method changes;
  - Sétif shows home delivery only; Tindouf (disabled) and Ouargla (unconfigured) explain the situation and block submission;
  - a tampered/stale fee leads to a review dialog, then confirmation, then the Telegram message with server values;
  - 390px mobile with no horizontal scroll; keyboard combobox.
- **Merchant UI end-to-end:** the real `DeliveryManager` component (Sanity UI), rendered in a harness with the `sanity` module mocked (patch helpers + draft/published store). 13 checks:
  - Oran 500 → 600 stays a draft until Publish;
  - search and filters;
  - +100 home on all active wilayas, with preview and two-step confirm, stop desk untouched;
  - undo;
  - +50 stop desk on 3 selected wilayas only;
  - a negative result blocked;
  - disable stop desk / a whole wilaya;
  - "enabled without price" blocks publishing;
  - Arabic-Indic digits in price inputs;
  - bulk enable skips unpriced wilayas;
  - notes;
  - 390px layout;
  - first-time setup of 69 wilayas.
- Sanity Studio: `sanity build` and `sanity schema validate` pass (0 errors, 0 warnings).

**Not yet tested (needs your credentials):**
- the real Telegram bot;
- a real Sanity project: merchant product edits, image uploads, CORS, and **إدارة التوصيل inside the real Studio** (the component was tested in a harness, not signed in to Sanity);
- the Vercel production deployment.

Follow the checklist below and place one test order.

---

## 11. Manual configuration checklist

- [ ] Sanity project created, `production` dataset set to **Public**
- [ ] CORS origins: localhost + production URL
- [ ] Starter data imported (`cd studio && npm run seed`), or categories created by hand
- [ ] Studio deployed (`npm run deploy`) and merchant invited as **Editor**
- [ ] Merchant fills **إعدادات المتجر**: hero photo, phone/WhatsApp, social links, **real size chart**, delivery note
- [ ] Merchant adds products, each with real photos of boys wearing the outfits
- [ ] Merchant opens **إدارة التوصيل**, adds the 69 wilayas (or imports the seed), enters the **real courier prices**, enables the right methods, and presses **Publish**
- [ ] One test order per delivery method, checked against the Telegram message
- [ ] Telegram bot created; `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` set on Vercel
- [ ] Vercel env vars: `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, `SANITY_PROJECT_ID`, `SITE_URL`, `VITE_SITE_URL`
- [ ] One real test order placed and received in Telegram
- [ ] (Optional) custom domain on Vercel, then update CORS, `SITE_URL` and `VITE_SITE_URL`

---

## 12. دليل التاجر (لوحة التحكم)

ادخلوا إلى لوحة التاجر من الرابط `https://<الاسم>.sanity.studio` بالحساب الذي وصلته الدعوة.

- **إضافة منتج:** المنتجات ← زر "+" ← املؤوا الاسم ثم اضغطوا **Generate** بجانب الرابط، والسعر والتصنيف والوصف. في تبويب **الصور** أضيفوا الصورة الرئيسية والصور الإضافية (اسحبوها لترتيبها). في تبويب **المقاسات والمخزون** أضيفوا كل مقاس مع الكمية المتوفرة منه. ثم اضغطوا **Publish**.
- **تعديل السعر أو التخفيض:** افتحوا المنتج، عدّلوا "السعر" أو "السعر بعد التخفيض" ثم **Publish**.
- **تحديث المخزون:** عند تأكيد طلب مع الزبون، أنقصوا كمية المقاس المباع. المقاس الذي كميته 0 يظهر للزبائن "نفد" ولا يمكن طلبه.
- **إخفاء منتج مؤقتاً:** أطفئوا "ظاهر في المتجر" ثم **Publish**. يبقى المنتج محفوظاً ويمكن إظهاره لاحقاً.
- **حذف منتج:** من قائمة "…" أعلى المنتج ← **Delete**.
- **التصنيفات والمناسبات:** يمكن إضافتها وترتيبها ("ترتيب العرض") وإخفاؤها بنفس الطريقة. التصنيف الذي لا يحتوي قطعاً معروضة لا يظهر في المتجر.
- **إعدادات المتجر:** صورة الواجهة، أرقام التواصل (يظهر رقم الهاتف للزبون عندما يكون التوصيل غير متاح لولايته)، **جدول المقاسات الفعلي لقطعكم**، وملاحظة التوصيل العامة.
- **الطلبات** تصل إلى حساب تيليغرام فقط ولا تُحفظ في لوحة التاجر. اتصلوا بالزبون لتأكيد المقاس والعنوان. سعر التوصيل في الرسالة هو السعر الذي دفعه الزبون فعلاً حسب إعداداتكم.

### إدارة التوصيل

افتحوا **إدارة التوصيل** من القائمة الرئيسية. في الجدول سطر لكل ولاية من الولايات الـ69.

- **قاعدة أساسية:** الزبون لا يرى إلا ما هو **منشور**. كل تعديل يُحفظ كمسودة، ويظهر أعلى الصفحة تنبيه "تعديلات غير منشورة" مع أسماء الولايات المعدّلة. اضغطوا **Publish** أسفل الصفحة لتطبيقها على المتجر.
- **تعديل سعر ولاية واحدة:** اكتبوا السعر في خانة "المنزل" أو "المكتب" ثم Publish. السعر 0 يعني توصيلاً مجانياً، والخانة الفارغة تعني أن الطريقة غير متاحة.
- **تفعيل أو تعطيل:**
  - المفتاح بجانب كل سعر يفعّل تلك الطريقة أو يعطّلها.
  - المفتاح "التوصيل للولاية" يوقف التوصيل إلى الولاية كلها مؤقتاً دون حذف أسعارها.
  - الطريقة المفعّلة بدون سعر تمنع النشر، ويظهر سبب ذلك في سطر الولاية.
- **ملاحظة للزبون:** زر الملاحظة في آخر السطر. مثال: "التوصيل يستغرق 3 إلى 5 أيام". تظهر للزبون عند اختيار هذه الولاية.
- **البحث والتصفية:** ابحثوا بالاسم أو بالرمز (مثلاً 31). التصفية تعرض المفعّلة، أو غير المفعّلة، أو التي فيها التوصيل إلى المنزل أو إلى المكتب مفعّل، أو "تحتاج مراجعة".
- **تعديل جماعي للأسعار:**
  1. حدّدوا الولايات بخانات التحديد، أو بزر "تحديد كل المفعّلة"، أو "تحديد المعروض" بعد البحث.
  2. اضغطوا **تعديل الأسعار جماعياً**.
  3. اختاروا: الطريقة (المنزل، المكتب، أو الاثنتان)، ونوع التعديل (زيادة أو إنقاص بمبلغ، زيادة أو تخفيض بنسبة، أو سعر موحّد)، والقيمة.
  4. تظهر **معاينة** بكل سعر قديم وجديد. لا يُكتب أي شيء قبل الضغط على "متابعة" ثم **"نعم، طبّق التعديل"**.
  5. يتم تخطي الطرق المعطّلة والولايات غير المفعّلة تلقائياً، إلا إذا اخترتم ذلك صراحة.
  6. يُرفض التعديل إذا جعل أي سعر سالباً.
- **التراجع:** بعد كل تعديل جماعي يظهر زر **تراجع عن آخر تعديل جماعي**. يعرض القيم التي ستُسترجع قبل تطبيقها، ثم Publish. للرجوع إلى نسخ أقدم استعملوا سجل النسخ (History) أعلى المستند.
- **تفعيل / تعطيل جماعي:** حدّدوا الولايات ثم اضغطوا "تفعيل / تعطيل". لا يُفعَّل التوصيل في ولاية ليس لها سعر.
- **الإعدادات الافتراضية للولايات الجديدة** (أسفل الصفحة): تُستعمل فقط عند إضافة ولاية غير موجودة في الجدول. لا تغيّر أبداً أسعار الولايات الموجودة.

---

## Environment variables

See [`.env.example`](.env.example). The delivery system needs **no new variables**: it uses the existing `VITE_SANITY_*` (storefront) and `SANITY_*` / `TELEGRAM_*` (order function). Only variables prefixed with `VITE_` reach the browser, and those are public identifiers (project ID, dataset), never secrets. `TELEGRAM_*` and `SANITY_READ_TOKEN` exist only in the Vercel Functions. `TELEGRAM_API_BASE` is for local testing against a mock and should not be set in production.
