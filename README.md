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
npm test             # 26 unit tests (validation, pricing, Telegram, cart, filters)
npm run build        # production build to dist/
```

With no `VITE_SANITY_PROJECT_ID` set, the storefront runs on a **demo catalog** ([`shared/demo-catalog.js`](shared/demo-catalog.js)): 8 sample products with no photos, and a gold banner at the top saying it's demo mode. You can click through the whole flow: browse → filter → choose a size → cart → checkout.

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
  handle-order.js        order flow, spam traps, idempotency, rate limits
  order.js               pricing + Telegram message format
  telegram.js            Bot API client (plain text, retries, chunking)
  catalog.js             authoritative product reads from Sanity
  guards.js              rate limiter, duplicate-submission store, origin check
shared/                  used by BOTH browser and server
  order-rules.js         customer + cart validation (same rules both sides)
  phone.js  wilayas.js  money.js  text.js  demo-catalog.js
src/
  pages/                 Home, Catalog, Product, Cart, Checkout, OrderSuccess, SizeGuide
  layouts/               StoreLayout, Header, Footer
  components/            BrandLogo, ProductImage, TapeMeasure, Sheet (<dialog>), Controls…
  features/products/     catalog API, hooks, filters, ProductCard, SizeTape, gallery
  features/cart/         reducer (pure), context + localStorage, validation vs live catalog
  features/checkout/     submit-order.js
  sanity/                public read-only client, GROQ queries, image URLs
  hooks/                 useQuery (tiny cache), useSeo
studio/                  Sanity Studio (merchant dashboard) + schemas + starter seed
tests/                   node:test unit tests
scripts/                 brand asset generator, seed generator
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
4. **Import the starter data (optional).** This loads 6 categories, 3 occasions, and store settings with default copy:
   ```bash
   npm run seed
   ```
   It contains **no products and no size-chart numbers**. The merchant adds the real ones.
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
- **Store settings** (single document): hero photo + caption + linked product, intro text, assurances, delivery note, contact details and social links, **size chart table**, sizing advice.

The Studio desk also has merchant shortcuts: *hidden products*, *sold out*, and *at least one size sold out*.

---

## 5. Set up Telegram (order notifications)

1. In Telegram, talk to **@BotFather** → `/newbot` → copy the **token**.
2. Send any message to your new bot from the merchant's account (or add the bot to a private group and send a message there).
3. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and copy `message.chat.id`. Group IDs are negative, e.g. `-1001234567890`.
4. Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` on Vercel. These are **server-only**; never prefix them with `VITE_`.
5. Place a test order and check that it arrives.

**Message format** (sent as plain text, so customer input can't inject formatting or links):

```
👑 لبسة الأمير – طلب جديد

رقم الطلب: #ORD-261201-EQB8

معلومات الزبون:
الاسم: محمد أمين
رقم الهاتف: 0661 23 45 67
الولاية: 16 - الجزائر
البلدية: باب الزوار
العنوان: حي 5 جويلية، عمارة 12، الطابق 3

تفاصيل الطلب:
- بدلة ثلاثية كحلية بصدرية (LA-SU-101)
  المقاس: 6
  اللون: كحلي
  الكمية: 1
  السعر: 14 500 DZD

المجموع: 14 500 DZD
الدفع: عند الاستلام (التوصيل غير محسوب)

ملاحظات إضافية: طول الطفل 118 سم

⚠️ المخزون غير محجوز تلقائياً. تأكد من توفر القطع قبل تأكيد الطلب مع الزبون.
```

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

1. The browser sends only **product IDs, size, color and quantity**, plus the customer's details.
2. `/api/orders` checks, in order:
   - origin, per-IP rate limit, body size, the honeypot field and the minimum fill time;
   - customer fields, with the same rules as the form ([`shared/order-rules.js`](shared/order-rules.js)): Algerian mobile/fixed numbers, Arabic-Indic digits accepted, one of the 58 wilayas;
   - every line against **live Sanity data**: product active, size exists, colour valid, size stock ≥ quantity. **Prices are recomputed on the server.**
3. The message is sent to Telegram, with one retry on rate limiting or server errors and a timeout.
4. **Only if Telegram confirms delivery** does the customer see the confirmation page and the cart get emptied. On any failure the customer gets an explicit error, the cart is kept, and they can retry.
5. Each checkout attempt carries a submission ID, so a double-click, a refresh or a retry after a lost response does not send the order twice.

**Limitations of this MVP, by design:**
- **No order database.** Orders exist only in Telegram. There is no order history or status tracking in the dashboard.
- **Stock is not reserved or decremented automatically.** After confirming an order by phone, the merchant lowers the stock in Studio. The Telegram message reminds them.
- **Order numbers** are date + random suffix (`ORD-YYMMDD-XXXX`), not sequential `#ORD-001`. A global counter would need storage.
- **"Best sellers" is a manual flag**, since there is no sales data to compute it from.
- **Rate limiting and duplicate protection are in-memory per function instance**: effective against double-clicks and casual spam, but not a global guarantee. For strict limits, back [`server/guards.js`](server/guards.js) with a shared store (e.g. Upstash Redis via the Vercel Marketplace).
- **Delivery fees are not calculated.** The total covers the items only, and the delivery note (editable in Studio) tells customers the fee is confirmed by phone.
- **Communes are a free-text field**, with the wilaya chosen from a list. Embedding all 1,541 communes would be a separate data task.
- **Wilayas:** the list contains the 58 wilayas in force since 2019. If the administrative map changes, edit [`shared/wilayas.js`](shared/wilayas.js), which drives both the form and the server.

---

## 8. SEO & performance

- Arabic `lang="ar" dir="rtl"`, semantic landmarks, breadcrumbs, per-page titles/descriptions/canonical URLs, and `noindex` on cart and checkout.
- **Product pages** set their own title, description, Open Graph image (from the product photo) and **schema.org `Product` JSON-LD** (DZD price, availability).
- Live `sitemap.xml` (products, categories, occasions) and `robots.txt`.
- Images come from the Sanity CDN in WebP/AVIF with `srcset`, honour the merchant's crop/hotspot, lazy-load, and use the blurred LQIP placeholder. The hero image is `fetchpriority="high"`.
- Every route except the homepage is code-split.

**Known limitation:** this is a client-rendered SPA. Google renders JavaScript and sees per-product metadata. **Facebook/WhatsApp link previews do not run JavaScript**, so shared product links show the site-wide preview (logo and tagline) rather than the product photo. Per-product social previews would need server rendering, or a small function that serves meta tags to crawlers, which is a possible next step.

---

## 9. Testing

**Done:**
- `npm test`: 26 unit tests:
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
- Sanity Studio: `sanity build` and `sanity schema validate` pass (0 errors, 0 warnings).

**Not yet tested (needs your credentials):**
- the real Telegram bot;
- a real Sanity project: merchant product edits, image uploads, CORS;
- the Vercel production deployment.

Follow the checklist below and place one test order.

---

## 10. Manual configuration checklist

- [ ] Sanity project created, `production` dataset set to **Public**
- [ ] CORS origins: localhost + production URL
- [ ] Starter data imported (`cd studio && npm run seed`), or categories created by hand
- [ ] Studio deployed (`npm run deploy`) and merchant invited as **Editor**
- [ ] Merchant fills **إعدادات المتجر**: hero photo, phone/WhatsApp, social links, **real size chart**, delivery note
- [ ] Merchant adds products, each with real photos of boys wearing the outfits
- [ ] Telegram bot created; `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` set on Vercel
- [ ] Vercel env vars: `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, `SANITY_PROJECT_ID`, `SITE_URL`, `VITE_SITE_URL`
- [ ] One real test order placed and received in Telegram
- [ ] (Optional) custom domain on Vercel, then update CORS, `SITE_URL` and `VITE_SITE_URL`

---

## 11. دليل التاجر (لوحة التحكم)

ادخلوا إلى لوحة التاجر من الرابط `https://<الاسم>.sanity.studio` بالحساب الذي وصلته الدعوة.

- **إضافة منتج:** المنتجات ← زر "+" ← املؤوا الاسم ثم اضغطوا **Generate** بجانب الرابط، والسعر والتصنيف والوصف. في تبويب **الصور** أضيفوا الصورة الرئيسية والصور الإضافية (اسحبوها لترتيبها). في تبويب **المقاسات والمخزون** أضيفوا كل مقاس مع الكمية المتوفرة منه. ثم اضغطوا **Publish**.
- **تعديل السعر أو التخفيض:** افتحوا المنتج، عدّلوا "السعر" أو "السعر بعد التخفيض" ثم **Publish**.
- **تحديث المخزون:** عند تأكيد طلب مع الزبون، أنقصوا كمية المقاس المباع. المقاس الذي كميته 0 يظهر للزبائن "نفد" ولا يمكن طلبه.
- **إخفاء منتج مؤقتاً:** أطفئوا "ظاهر في المتجر" ثم **Publish**. يبقى المنتج محفوظاً ويمكن إظهاره لاحقاً.
- **حذف منتج:** من قائمة "…" أعلى المنتج ← **Delete**.
- **التصنيفات والمناسبات:** يمكن إضافتها وترتيبها ("ترتيب العرض") وإخفاؤها بنفس الطريقة. التصنيف الذي لا يحتوي قطعاً معروضة لا يظهر في المتجر.
- **إعدادات المتجر:** صورة الواجهة، أرقام التواصل، **جدول المقاسات الفعلي لقطعكم**، وملاحظة التوصيل.
- **الطلبات** تصل إلى حساب تيليغرام فقط ولا تُحفظ في لوحة التاجر. اتصلوا بالزبون لتأكيد المقاس والعنوان وتكلفة التوصيل.

---

## Environment variables

See [`.env.example`](.env.example). Only variables prefixed with `VITE_` reach the browser, and those are public identifiers (project ID, dataset), never secrets. `TELEGRAM_*` and `SANITY_READ_TOKEN` exist only in the Vercel Functions. `TELEGRAM_API_BASE` is for local testing against a mock and should not be set in production.
