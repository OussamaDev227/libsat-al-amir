// POST /api/orders — the only place an order becomes "sent".
// Flow: guards → validate customer + destination → read products AND delivery
// settings live from Sanity → re-price everything → compare with what the
// customer saw → Telegram → respond.
// The customer sees a confirmation ONLY if Telegram accepted the message.
//
// Never trusted from the browser: product prices, delivery fee, totals. The
// browser sends what it DISPLAYED (delivery.fee, expected.subtotal) only so the
// server can refuse to charge anything different without asking first.
import { createHash } from 'node:crypto'
import { validateCustomer } from '../shared/customer-rules.js'
import { availableMethods, isMethod, METHODS, quoteDelivery } from '../shared/delivery.js'
import { validateLines } from '../shared/order-rules.js'
import { fetchProductsByIds, isDemoCatalog } from './catalog.js'
import { fetchDeliveryConfig } from './delivery-config.js'
import { serverEnv } from './env.js'
import { IdempotencyStore, RateLimiter, SUBMISSION_ID, clientIp, isAllowedOrigin } from './guards.js'
import { buildOrderMessage, createOrderNumber, priceOrder } from './order.js'
import { TelegramError, sendTelegramMessage } from './telegram.js'

const MAX_BODY_BYTES = 20_000
const MIN_FILL_MS = 2500

const attempts = new RateLimiter({ limit: 20 }) // any POST, per IP / 10 min
const orders = new RateLimiter({ limit: 5 }) // successful orders, per IP / 10 min
const submissions = new IdempotencyStore() // same submission id (double-click, retry)
const recentOrders = new IdempotencyStore({ ttlMs: 10 * 60 * 1000 }) // same content (refresh + resubmit)

function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })
}

const fail = (status, error, extra = {}, headers = {}) => json(status, { ok: false, error, ...extra }, headers)

const asAmount = (v) => (v === null || v === undefined || v === '' ? NaN : Number(v))

/** Same customer, destination, method and lines → same fingerprint. */
function orderFingerprint(customer, method, lines) {
  const parts = [customer.phone, customer.wilaya.code, customer.commune.id, method, ...lines.map((l) => `${l.productId}:${l.size}:${l.color || ''}:${l.quantity}`).sort()]
  return createHash('sha256').update(parts.join('|')).digest('hex')
}

export async function handleOrder(request, deps = {}) {
  const env = deps.env || serverEnv()
  const send = deps.sendTelegramMessage || sendTelegramMessage
  const loadProducts = deps.fetchProductsByIds || fetchProductsByIds
  const loadDelivery = deps.fetchDeliveryConfig || fetchDeliveryConfig
  const log = deps.log || console

  if (request.method !== 'POST') return fail(405, 'Method not allowed', {})
  if (!isAllowedOrigin(request, env.allowedOrigins)) return fail(403, 'مصدر الطلب غير مسموح.')

  const ip = clientIp(request)
  const gate = attempts.hit(ip)
  if (!gate.allowed) {
    return fail(429, 'محاولات كثيرة في وقت قصير. حاول بعد بضع دقائق أو اتصل بنا مباشرة.', {}, { 'retry-after': String(gate.retryAfterSec) })
  }

  if (!(request.headers.get('content-type') || '').includes('application/json')) {
    return fail(415, 'صيغة الطلب غير مدعومة.')
  }
  const raw = await request.text()
  if (raw.length > MAX_BODY_BYTES) return fail(413, 'حجم الطلب كبير جداً.')
  let body
  try {
    body = JSON.parse(raw)
  } catch {
    return fail(400, 'تعذّرت قراءة الطلب.')
  }

  // Spam traps: hidden field must be empty; humans need a few seconds to fill the form.
  if (body.website) return fail(400, 'تعذّر قبول الطلب.')
  const startedAt = Number(body.startedAt)
  if (!Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_MS) {
    return fail(400, 'تم الإرسال بسرعة غير معتادة. راجع البيانات ثم أعد الإرسال.')
  }

  const submissionId = String(body.submissionId || '')
  if (!SUBMISSION_ID.test(submissionId)) return fail(400, 'معرّف الإرسال غير صالح. حدّث الصفحة ثم أعد المحاولة.')
  const previous = submissions.get(submissionId)
  if (previous?.state === 'done') return json(200, { ...previous.result, duplicate: true })
  if (previous?.state === 'pending') return fail(409, 'طلبك قيد الإرسال، انتظر لحظة.')

  // 1–2. Customer, wilaya, and a commune that belongs to that wilaya.
  const customer = validateCustomer(body.customer)
  const method = String(body.delivery?.method || '')
  const fields = { ...customer.errors }
  if (!isMethod(method)) fields.delivery = 'اختر طريقة التوصيل.'
  if (Object.keys(fields).length) return fail(422, 'راجع الحقول المظلّلة.', { fields })
  const lines = validateLines(body.items)
  if (!lines.ok) return fail(422, lines.error)

  // What the customer was shown. Required: we never charge an amount the
  // customer did not see.
  const shownFee = asAmount(body.delivery?.fee)
  const shownSubtotal = asAmount(body.expected?.subtotal)
  if (!Number.isInteger(shownFee) || !Number.isInteger(shownSubtotal)) {
    return fail(400, 'بيانات المجموع ناقصة. حدّث الصفحة ثم أعد المحاولة.')
  }

  if (!env.telegramToken || !env.telegramChatId) {
    log.error('[orders] TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing — order NOT sent')
    return fail(503, 'استقبال الطلبات غير مفعّل حالياً. اتصل بنا هاتفياً لإتمام طلبك.', { code: 'not_configured' })
  }

  submissions.begin(submissionId)
  try {
    // 3 & 7. Latest PUBLISHED products and delivery settings, read in parallel.
    let catalog, deliveryConfig
    try {
      ;[catalog, deliveryConfig] = await Promise.all([loadProducts(lines.lines.map((l) => l.productId), env), loadDelivery(env)])
    } catch (err) {
      log.error('[orders] Sanity read failed:', err?.message)
      submissions.fail(submissionId)
      return fail(502, 'تعذّر التحقق من المنتجات وأسعار التوصيل الآن. أعد المحاولة بعد لحظات.')
    }

    // 7–8. Product prices and stock from the catalog.
    const priced = priceOrder(lines.lines, catalog)
    if (!priced.ok) {
      submissions.fail(submissionId)
      return fail(409, priced.error, { problems: priced.problems, code: 'cart_changed' })
    }

    // 4–6. Wilaya active, method enabled, authoritative price.
    const { wilaya, commune } = customer.value
    const quote = quoteDelivery(deliveryConfig, wilaya.code, method)
    if (!quote.ok) {
      submissions.fail(submissionId)
      return fail(409, quote.message, {
        code: 'delivery_unavailable',
        fields: { delivery: quote.message },
        methods: availableMethods(deliveryConfig, wilaya.code).map(({ method: id, price }) => ({ method: id, price })),
      })
    }

    // 9. Final total, compared with what the customer saw.
    const subtotal = priced.total
    const total = subtotal + quote.price
    if (quote.price !== shownFee || subtotal !== shownSubtotal) {
      submissions.fail(submissionId)
      const what = quote.price !== shownFee ? 'تغيّر سعر التوصيل' : 'تغيّرت أسعار بعض القطع'
      return fail(409, `${what} منذ فتح الصفحة. راجعوا المجموع الجديد ثم أكّدوا الطلب.`, {
        code: 'price_changed',
        quote: { method, deliveryFee: quote.price, subtotal, total },
        shown: { deliveryFee: shownFee, subtotal: shownSubtotal, total: shownFee + shownSubtotal },
      })
    }

    // Same order re-sent after a refresh (new submission id, same content).
    const fingerprint = orderFingerprint(customer.value, method, priced.lines)
    const same = recentOrders.get(fingerprint)
    if (same?.state === 'done') {
      submissions.complete(submissionId, same.result)
      return json(200, { ...same.result, duplicate: true })
    }

    const limit = orders.hit(ip)
    if (!limit.allowed) {
      submissions.fail(submissionId)
      return fail(429, 'أرسلت عدة طلبات متتالية. إذا كان الأمر عاجلاً اتصل بنا مباشرة.')
    }

    // 10–11. Server-side reference, then Telegram.
    const orderNumber = createOrderNumber()
    const delivery = { method, price: quote.price }
    const text = buildOrderMessage({
      orderNumber,
      customer: customer.value,
      delivery,
      lines: priced.lines,
      subtotal,
      total,
      demo: isDemoCatalog(env),
    })

    await send({ token: env.telegramToken, chatId: env.telegramChatId, text, apiBase: env.telegramApiBase })

    const result = {
      ok: true,
      orderNumber,
      subtotal,
      deliveryFee: quote.price,
      total,
      delivery: { method, label: METHODS[method].label },
      destination: { wilaya: wilaya.name, wilayaCode: wilaya.code, commune: commune.name },
      lines: priced.lines,
    }
    submissions.complete(submissionId, result)
    recentOrders.complete(fingerprint, result)
    return json(201, result)
  } catch (err) {
    submissions.fail(submissionId)
    if (err instanceof TelegramError) {
      log.error('[orders]', err.message)
      return fail(502, 'لم يصل طلبك إلى المتجر بسبب خلل في الإرسال. لم يُسجَّل أي طلب، أعد المحاولة.', { code: 'delivery_failed' })
    }
    log.error('[orders] unexpected error:', err?.message)
    return fail(500, 'حدث خطأ غير متوقع. لم يُسجَّل أي طلب، أعد المحاولة.')
  }
}
