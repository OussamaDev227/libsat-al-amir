import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildOrderMessage, createOrderNumber, priceOrder } from '../server/order.js'
import { IdempotencyStore, RateLimiter, isAllowedOrigin } from '../server/guards.js'
import { sendTelegramMessage, splitMessage, TelegramError } from '../server/telegram.js'
import { handleOrder } from '../server/handle-order.js'
import { DEMO_PRODUCTS } from '../shared/demo-catalog.js'
import { findWilaya } from '../shared/wilayas.js'
import { findCommune } from '../shared/communes.js'
import { normalizeConfig } from '../shared/delivery.js'

const catalog = new Map(DEMO_PRODUCTS.map((p) => [p._id, p]))

test('order numbers', () => {
  assert.match(createOrderNumber(new Date('2026-12-01T10:00:00Z')), /^ORD-261201-[2-9A-HJ-NP-Z]{4}$/)
})

test('pricing uses catalog prices, never client prices', () => {
  const r = priceOrder([{ productId: 'demo-p2', size: '4', color: 'عاجي', quantity: 2 }], catalog)
  assert.equal(r.ok, true)
  assert.equal(r.lines[0].unitPrice, 16500, 'discount price applied')
  assert.equal(r.total, 33000)
})

test('pricing rejects sold-out sizes, excess quantity, unknown sizes/colors/products', () => {
  assert.equal(priceOrder([{ productId: 'demo-p1', size: '8', color: 'كحلي', quantity: 1 }], catalog).problems[0].reason, 'stock')
  const over = priceOrder([{ productId: 'demo-p1', size: '6', color: 'كحلي', quantity: 3 }], catalog)
  assert.equal(over.problems[0].reason, 'stock')
  assert.equal(over.problems[0].available, 2)
  assert.equal(priceOrder([{ productId: 'demo-p1', size: '99', color: 'كحلي', quantity: 1 }], catalog).problems[0].reason, 'size')
  assert.equal(priceOrder([{ productId: 'demo-p1', size: '6', color: 'وردي', quantity: 1 }], catalog).problems[0].reason, 'color')
  assert.equal(priceOrder([{ productId: 'nope', size: '6', color: null, quantity: 1 }], catalog).problems[0].reason, 'unavailable')
})

test('Telegram message follows the merchant format, with delivery and totals', () => {
  const priced = priceOrder(
    [
      { productId: 'demo-p1', size: '6', color: 'كحلي', quantity: 1 },
      { productId: 'demo-p5', size: '4', color: 'أبيض', quantity: 2 },
    ],
    catalog,
  )
  const text = buildOrderMessage({
    orderNumber: 'ORD-261201-AB7K',
    customer: { fullName: 'محمد أمين', phone: '0661000000', wilaya: findWilaya(31), commune: findCommune(31, 3105), address: 'حي 5 جويلية', notes: '' },
    delivery: { method: 'home', price: 500 },
    lines: priced.lines,
    subtotal: priced.total,
    total: priced.total + 500,
  })
  const expectedLines = [
    '👑 لبسة الأمير – طلب جديد',
    'رقم الطلب: #ORD-261201-AB7K',
    'الاسم: محمد أمين',
    'الهاتف: 0661 00 00 00',
    'الولاية: وهران',
    'رمز الولاية: 31',
    'البلدية: السانية',
    'العنوان: حي 5 جويلية',
    'معلومات التوصيل:',
    'طريقة التوصيل: إلى المنزل',
    'سعر التوصيل: 500 دج',
    'تفاصيل المنتجات:',
    '- بدلة ثلاثية كحلية بصدرية (LA-SU-101)',
    '  المقاس: 6',
    '  الكمية: 2',
    'ملخص الحساب:',
    'مجموع المنتجات: 21 300 دج',
    'التوصيل: 500 دج',
    'المجموع النهائي: 21 800 دج',
    'طريقة الدفع: الدفع عند الاستلام',
    'ملاحظات إضافية: لا توجد',
  ]
  const got = text.split('\n')
  for (const line of expectedLines) assert.ok(got.includes(line), `missing line: ${line}`)
  assert.ok(text.startsWith('👑 لبسة الأمير – طلب جديد'))
  assert.ok(!text.includes('ولاية جديدة'), 'no parent note for old wilayas')

  const aflou = buildOrderMessage({
    orderNumber: 'ORD-1',
    customer: { fullName: 'أحمد', phone: '0661000000', wilaya: findWilaya(59), commune: findCommune(59, 319), address: 'حي المحطة', notes: '' },
    delivery: { method: 'desk', price: 400 },
    lines: priced.lines,
    subtotal: priced.total,
    total: priced.total + 400,
  })
  assert.ok(aflou.includes('رمز الولاية: 59'))
  assert.ok(aflou.includes('(ولاية جديدة، كانت تابعة لولاية 03 - الأغواط)'), 'courier hint for new wilayas')
  assert.ok(aflou.includes('طريقة التوصيل: إلى المكتب'))
})

test('long messages are split on line boundaries', () => {
  const text = Array.from({ length: 400 }, (_, i) => `سطر رقم ${i} `.repeat(3)).join('\n')
  const parts = splitMessage(text, 4000)
  assert.ok(parts.length > 1)
  assert.ok(parts.every((p) => p.length <= 4000))
  assert.equal(parts.join('\n'), text)
})

test('rate limiter and idempotency store', () => {
  let t = 0
  const rl = new RateLimiter({ limit: 2, windowMs: 1000, now: () => t })
  assert.equal(rl.hit('ip').allowed, true)
  assert.equal(rl.hit('ip').allowed, true)
  assert.equal(rl.hit('ip').allowed, false)
  assert.equal(rl.hit('other').allowed, true)
  t = 1500
  assert.equal(rl.hit('ip').allowed, true, 'window slides')

  const store = new IdempotencyStore({ ttlMs: 1000, now: () => t })
  store.begin('k')
  assert.equal(store.get('k').state, 'pending')
  store.complete('k', { ok: true })
  assert.equal(store.get('k').state, 'done')
  t += 2000
  assert.equal(store.get('k'), null, 'expires')
})

test('origin check', () => {
  const req = (origin, host = 'shop.dz') => new Request('https://shop.dz/api/orders', { headers: { ...(origin ? { origin } : {}), host } })
  assert.equal(isAllowedOrigin(req('https://shop.dz')), true)
  assert.equal(isAllowedOrigin(req(null)), true)
  assert.equal(isAllowedOrigin(req('https://evil.example')), false)
  assert.equal(isAllowedOrigin(req('https://preview.vercel.app'), ['https://preview.vercel.app']), true)
})

test('Telegram client: success, retry on 429, failure surfaces as TelegramError', async () => {
  let calls = 0
  const ok = async () => {
    calls++
    return new Response(JSON.stringify({ ok: true }), { status: 200 })
  }
  assert.equal(await sendTelegramMessage({ token: 't', chatId: '1', text: 'hi', fetchImpl: ok }), true)
  assert.equal(calls, 1)

  calls = 0
  const flaky = async () => {
    calls++
    return calls === 1
      ? new Response(JSON.stringify({ ok: false, parameters: { retry_after: 0 } }), { status: 429 })
      : new Response(JSON.stringify({ ok: true }), { status: 200 })
  }
  assert.equal(await sendTelegramMessage({ token: 't', chatId: '1', text: 'hi', fetchImpl: flaky }), true)
  assert.equal(calls, 2)

  const bad = async () => new Response(JSON.stringify({ ok: false, description: 'Bad Request: chat not found' }), { status: 400 })
  await assert.rejects(sendTelegramMessage({ token: 'secret-token', chatId: '1', text: 'hi', fetchImpl: bad }), (err) => {
    assert.ok(err instanceof TelegramError)
    assert.ok(!err.message.includes('secret-token'), 'token never leaks into errors')
    return true
  })
  await assert.rejects(sendTelegramMessage({ token: '', chatId: '', text: 'hi', fetchImpl: ok }), TelegramError)
})

// ── End-to-end handler tests (Telegram, catalog and delivery settings injected) ──

const ENV = { telegramToken: 't', telegramChatId: '1', allowedOrigins: [], sanityProjectId: '' }
const silent = { error() {} }
let ipCounter = 0
let phoneCounter = 0

function orderRequest(body, headers = {}) {
  ipCounter++
  return new Request('http://shop.dz/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'shop.dz', origin: 'http://shop.dz', 'x-forwarded-for': `10.0.0.${ipCounter}`, ...headers },
    body: JSON.stringify(body),
  })
}

// Illustrative delivery settings for the tests (not real courier rates).
const DELIVERY = normalizeConfig({
  rates: [
    { wilayaCode: 31, active: true, homeEnabled: true, homePrice: 500, deskEnabled: false, deskPrice: 300 },
    { wilayaCode: 16, active: true, homeEnabled: true, homePrice: 600, deskEnabled: true, deskPrice: 400 },
    { wilayaCode: 1, active: false, homeEnabled: true, homePrice: 900, deskEnabled: true, deskPrice: 600 },
  ],
})
const withDelivery = (cfg = DELIVERY) => async () => cfg

// Each body gets its own phone so the "same content" duplicate guard does not
// link unrelated tests together.
const validBody = (over = {}) => ({
  submissionId: `sub-${Math.random().toString(36).slice(2)}-0000000000`,
  startedAt: Date.now() - 60_000,
  website: '',
  customer: { fullName: 'محمد أمين', phone: `0661${String(++phoneCounter).padStart(6, '0')}`, wilaya: '31', commune: '3105', address: 'حي 5 جويلية، عمارة 12' },
  delivery: { method: 'home', fee: 500 },
  expected: { subtotal: 14500 },
  items: [{ productId: 'demo-p1', size: '6', color: 'كحلي', quantity: 1, price: 1 /* ignored */ }],
  ...over,
})

const deps = (over = {}) => ({ env: ENV, log: silent, fetchDeliveryConfig: withDelivery(), sendTelegramMessage: async () => true, ...over })

test('handler: success only after Telegram accepts; duplicate submission is not re-sent', async () => {
  const sent = []
  const d = deps({ sendTelegramMessage: async ({ text }) => sent.push(text) })
  const body = validBody()
  const res = await handleOrder(orderRequest(body), d)
  assert.equal(res.status, 201)
  const data = await res.json()
  assert.equal(data.ok, true)
  assert.equal(data.subtotal, 14500, 'client-sent product price ignored')
  assert.equal(data.deliveryFee, 500)
  assert.equal(data.total, 15000)
  assert.deepEqual(data.destination, { wilaya: 'وهران', wilayaCode: 31, commune: 'السانية' })
  assert.equal(sent.length, 1)
  assert.ok(sent[0].includes('طلب تجريبي'), 'demo catalog orders are labelled')

  const again = await handleOrder(orderRequest(body), d)
  const againData = await again.json()
  assert.equal(againData.orderNumber, data.orderNumber)
  assert.equal(againData.duplicate, true)
  assert.equal(sent.length, 1, 'not sent twice')
})

test('handler: same order re-submitted after a refresh (new submission id) is not sent twice', async () => {
  const sent = []
  const d = deps({ sendTelegramMessage: async ({ text }) => sent.push(text) })
  const first = validBody()
  const second = { ...first, submissionId: `sub-${Math.random().toString(36).slice(2)}-1111111111` }
  const a = await (await handleOrder(orderRequest(first), d)).json()
  const b = await (await handleOrder(orderRequest(second), d)).json()
  assert.equal(b.duplicate, true)
  assert.equal(b.orderNumber, a.orderNumber)
  assert.equal(sent.length, 1)
})

test('Test 6 + 9: total = products + one delivery fee; Telegram gets server-validated values', async () => {
  const sent = []
  const body = validBody({
    customer: { ...validBody().customer, wilaya: '16', commune: '1621' },
    delivery: { method: 'desk', fee: 400 },
    expected: { subtotal: 14500 + 2 * 3400 },
    items: [
      { productId: 'demo-p1', size: '6', color: 'كحلي', quantity: 1 },
      { productId: 'demo-p5', size: '4', color: 'أبيض', quantity: 2 },
    ],
  })
  const res = await handleOrder(orderRequest(body), deps({ sendTelegramMessage: async ({ text }) => sent.push(text) }))
  const data = await res.json()
  assert.equal(res.status, 201, JSON.stringify(data))
  assert.equal(data.total, 21300 + 400, 'delivery charged once, not per product')
  const text = sent[0]
  for (const line of ['الولاية: الجزائر', 'رمز الولاية: 16', 'البلدية: باب الزوار', 'طريقة التوصيل: إلى المكتب', 'سعر التوصيل: 400 دج', 'مجموع المنتجات: 21 300 دج', 'المجموع النهائي: 21 700 دج']) {
    assert.ok(text.includes(line), `Telegram is missing: ${line}`)
  }
})

test('Test 7: a manipulated delivery fee is never charged; the authoritative price is returned', async () => {
  const d = deps({ sendTelegramMessage: async () => assert.fail('must not send') })
  const res = await handleOrder(orderRequest(validBody({ delivery: { method: 'home', fee: 0 } })), d)
  assert.equal(res.status, 409)
  const data = await res.json()
  assert.equal(data.code, 'price_changed')
  assert.deepEqual(data.quote, { method: 'home', deliveryFee: 500, subtotal: 14500, total: 15000 })

  const missing = await handleOrder(orderRequest(validBody({ delivery: { method: 'home' } })), d)
  assert.equal(missing.status, 400, 'a missing displayed fee is refused')
  const negative = await handleOrder(orderRequest(validBody({ delivery: { method: 'home', fee: -500 } })), d)
  assert.equal((await negative.json()).quote.deliveryFee, 500)
})

test('Test 8: price changed during checkout → customer must confirm the new total', async () => {
  const body = validBody() // customer saw 500
  const raised = normalizeConfig({ rates: [{ wilayaCode: 31, active: true, homeEnabled: true, homePrice: 600 }] })
  const sent = []
  const d = deps({ fetchDeliveryConfig: withDelivery(raised), sendTelegramMessage: async ({ text }) => sent.push(text) })
  const res = await handleOrder(orderRequest(body), d)
  assert.equal(res.status, 409)
  const data = await res.json()
  assert.equal(data.code, 'price_changed')
  assert.match(data.error, /تغيّر سعر التوصيل/)
  assert.deepEqual(data.shown, { deliveryFee: 500, subtotal: 14500, total: 15000 })
  assert.equal(data.quote.total, 15100)
  assert.equal(sent.length, 0)

  // Customer reviews and confirms with the new fee: same submission id works.
  const ok = await handleOrder(orderRequest({ ...body, delivery: { method: 'home', fee: 600 } }), d)
  assert.equal(ok.status, 201)
  assert.equal((await ok.json()).total, 15100)
  assert.ok(sent[0].includes('سعر التوصيل: 600 دج'))
})

test('product price changed during checkout is also confirmed first', async () => {
  const res = await handleOrder(orderRequest(validBody({ expected: { subtotal: 13000 } })), deps())
  const data = await res.json()
  assert.equal(data.code, 'price_changed')
  assert.match(data.error, /أسعار بعض القطع/)
})

test('Test 4: disabled stop desk is refused with the methods still available', async () => {
  const res = await handleOrder(orderRequest(validBody({ delivery: { method: 'desk', fee: 300 } })), deps())
  assert.equal(res.status, 409)
  const data = await res.json()
  assert.equal(data.code, 'delivery_unavailable')
  assert.deepEqual(data.methods, [{ method: 'home', price: 500 }])
})

test('Test 5: disabled or unconfigured wilaya → order refused with a clear reason', async () => {
  const inactive = await handleOrder(orderRequest(validBody({ customer: { ...validBody().customer, wilaya: '1', commune: '101' } })), deps())
  assert.equal(inactive.status, 409)
  const data = await inactive.json()
  assert.equal(data.code, 'delivery_unavailable')
  assert.match(data.error, /التوصيل غير متاح حالياً إلى ولاية أدرار/)
  assert.deepEqual(data.methods, [])

  const none = await handleOrder(orderRequest(validBody()), deps({ fetchDeliveryConfig: withDelivery(normalizeConfig(null)) }))
  assert.equal((await none.json()).code, 'delivery_unavailable', 'no published settings = nothing available')
})

test('commune from another wilaya and missing method are rejected (422)', async () => {
  const d = deps({ sendTelegramMessage: async () => assert.fail('must not send') })
  const mismatch = await handleOrder(orderRequest(validBody({ customer: { ...validBody().customer, wilaya: '31', commune: '1621' } })), d)
  assert.equal(mismatch.status, 422)
  assert.match((await mismatch.json()).fields.commune, /لا تتبع الولاية/)
  for (const method of ['teleport', '__proto__', 'toString']) {
    const noMethod = await handleOrder(orderRequest(validBody({ delivery: { method, fee: 0 } })), d)
    assert.equal(noMethod.status, 422, method)
    assert.ok((await noMethod.json()).fields.delivery)
  }
})

test('handler: Sanity unreachable → 502, nothing sent', async () => {
  const d = deps({ fetchDeliveryConfig: async () => { throw new Error('ECONNRESET') }, sendTelegramMessage: async () => assert.fail('must not send') })
  const res = await handleOrder(orderRequest(validBody()), d)
  assert.equal(res.status, 502)
})

test('handler: demo mode uses the demo delivery settings when none are injected', async () => {
  const res = await handleOrder(orderRequest(validBody({ customer: { ...validBody().customer, wilaya: '16', commune: '1621' }, delivery: { method: 'home', fee: 600 } })), { env: ENV, log: silent, sendTelegramMessage: async () => true })
  assert.equal(res.status, 201)
})

test('handler: Telegram failure -> 502 and no confirmation; retry with same id can succeed', async () => {
  const body = validBody()
  const failing = deps({ sendTelegramMessage: async () => { throw new TelegramError('down', { status: 502 }) } })
  const res = await handleOrder(orderRequest(body), failing)
  assert.equal(res.status, 502)
  const data = await res.json()
  assert.equal(data.ok, false)
  assert.equal(data.orderNumber, undefined)

  const retry = await handleOrder(orderRequest(body), deps())
  assert.equal(retry.status, 201)
})

test('handler: missing Telegram config -> 503, nothing pretends to succeed', async () => {
  const res = await handleOrder(orderRequest(validBody()), deps({ env: { ...ENV, telegramToken: '' } }))
  assert.equal(res.status, 503)
  assert.equal((await res.json()).code, 'not_configured')
})

test('handler: validation, spam traps, origin and stock', async () => {
  const d = deps({ sendTelegramMessage: async () => assert.fail('must not send') })
  const bad = await handleOrder(orderRequest(validBody({ customer: { fullName: '', phone: '12' } })), d)
  assert.equal(bad.status, 422)
  assert.ok((await bad.json()).fields.phone)

  assert.equal((await handleOrder(orderRequest(validBody({ website: 'http://spam' })), d)).status, 400, 'honeypot')
  assert.equal((await handleOrder(orderRequest(validBody({ startedAt: Date.now() })), d)).status, 400, 'too fast')
  assert.equal((await handleOrder(orderRequest(validBody(), { origin: 'https://evil.example' }), d)).status, 403)

  const sold = await handleOrder(orderRequest(validBody({ items: [{ productId: 'demo-p1', size: '8', color: 'كحلي', quantity: 1 }] })), d)
  assert.equal(sold.status, 409)
  assert.equal((await sold.json()).code, 'cart_changed')

  const get = await handleOrder(new Request('http://shop.dz/api/orders'), d)
  assert.equal(get.status, 405)
})

test('handler: per-IP rate limiting', async () => {
  const headers = { 'x-forwarded-for': '203.0.113.9' }
  const statuses = []
  for (let i = 0; i < 7; i++) {
    const res = await handleOrder(orderRequest(validBody(), headers), deps())
    statuses.push(res.status)
  }
  assert.deepEqual(statuses.slice(0, 5), [201, 201, 201, 201, 201])
  assert.equal(statuses[5], 429)
})
