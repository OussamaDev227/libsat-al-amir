// POST /api/orders — the only place an order becomes "sent".
// Flow: guards -> validate -> re-price from catalog -> Telegram -> respond.
// The customer sees a confirmation ONLY if Telegram accepted the message.
import { validateCustomer, validateLines } from '../shared/order-rules.js'
import { fetchProductsByIds, isDemoCatalog } from './catalog.js'
import { serverEnv } from './env.js'
import { IdempotencyStore, RateLimiter, SUBMISSION_ID, clientIp, isAllowedOrigin } from './guards.js'
import { buildOrderMessage, createOrderNumber, priceOrder } from './order.js'
import { TelegramError, sendTelegramMessage } from './telegram.js'

const MAX_BODY_BYTES = 20_000
const MIN_FILL_MS = 2500

const attempts = new RateLimiter({ limit: 20 }) // any POST, per IP / 10 min
const orders = new RateLimiter({ limit: 5 }) // successful orders, per IP / 10 min
const submissions = new IdempotencyStore()

function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })
}

const fail = (status, error, extra = {}, headers = {}) => json(status, { ok: false, error, ...extra }, headers)

export async function handleOrder(request, deps = {}) {
  const env = deps.env || serverEnv()
  const send = deps.sendTelegramMessage || sendTelegramMessage
  const loadProducts = deps.fetchProductsByIds || fetchProductsByIds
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

  const customer = validateCustomer(body.customer)
  if (!customer.ok) return fail(422, 'راجع الحقول المظلّلة.', { fields: customer.errors })
  const lines = validateLines(body.items)
  if (!lines.ok) return fail(422, lines.error)

  if (!env.telegramToken || !env.telegramChatId) {
    log.error('[orders] TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing — order NOT sent')
    return fail(503, 'استقبال الطلبات غير مفعّل حالياً. اتصل بنا هاتفياً لإتمام طلبك.', { code: 'not_configured' })
  }

  submissions.begin(submissionId)
  try {
    let catalog
    try {
      catalog = await loadProducts(lines.lines.map((l) => l.productId), env)
    } catch (err) {
      log.error('[orders] catalog read failed:', err?.message)
      submissions.fail(submissionId)
      return fail(502, 'تعذّر التحقق من المنتجات الآن. أعد المحاولة بعد لحظات.')
    }

    const priced = priceOrder(lines.lines, catalog)
    if (!priced.ok) {
      submissions.fail(submissionId)
      return fail(409, priced.error, { problems: priced.problems, code: 'cart_changed' })
    }

    const limit = orders.hit(ip)
    if (!limit.allowed) {
      submissions.fail(submissionId)
      return fail(429, 'أرسلت عدة طلبات متتالية. إذا كان الأمر عاجلاً اتصل بنا مباشرة.')
    }

    const orderNumber = createOrderNumber()
    const text = buildOrderMessage({
      orderNumber,
      customer: customer.value,
      lines: priced.lines,
      total: priced.total,
      demo: isDemoCatalog(env),
    })

    await send({ token: env.telegramToken, chatId: env.telegramChatId, text, apiBase: env.telegramApiBase })

    const result = { ok: true, orderNumber, total: priced.total, lines: priced.lines }
    submissions.complete(submissionId, result)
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
