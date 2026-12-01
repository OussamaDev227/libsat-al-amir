import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildOrderMessage, createOrderNumber, priceOrder } from '../server/order.js'
import { IdempotencyStore, RateLimiter, isAllowedOrigin } from '../server/guards.js'
import { sendTelegramMessage, splitMessage, TelegramError } from '../server/telegram.js'
import { handleOrder } from '../server/handle-order.js'
import { DEMO_PRODUCTS } from '../shared/demo-catalog.js'
import { findWilaya } from '../shared/wilayas.js'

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

test('Telegram message follows the merchant format', () => {
  const priced = priceOrder(
    [
      { productId: 'demo-p1', size: '6', color: 'كحلي', quantity: 1 },
      { productId: 'demo-p5', size: '4', color: 'أبيض', quantity: 2 },
    ],
    catalog,
  )
  const text = buildOrderMessage({
    orderNumber: 'ORD-261201-AB7K',
    customer: { fullName: 'محمد أمين', phone: '0661000000', wilaya: findWilaya(16), commune: 'باب الزوار', address: 'حي 5 جويلية', notes: '' },
    lines: priced.lines,
    total: priced.total,
  })
  assert.ok(text.startsWith('👑 لبسة الأمير – طلب جديد'))
  assert.ok(text.includes('رقم الطلب: #ORD-261201-AB7K'))
  assert.ok(text.includes('رقم الهاتف: 0661 00 00 00'))
  assert.ok(text.includes('الولاية: 16 - الجزائر'))
  assert.ok(text.includes('- بدلة ثلاثية كحلية بصدرية (LA-SU-101)'))
  assert.ok(text.includes('  المقاس: 6'))
  assert.ok(text.includes('  الكمية: 2'))
  assert.ok(text.includes('المجموع: 21 300 DZD'))
  assert.ok(text.includes('ملاحظات إضافية: لا توجد'))
  assert.ok(text.includes('المخزون غير محجوز'))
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

// ── End-to-end handler tests (Telegram + catalog injected) ──

const ENV = { telegramToken: 't', telegramChatId: '1', allowedOrigins: [], sanityProjectId: '' }
const silent = { error() {} }
let ipCounter = 0

function orderRequest(body, headers = {}) {
  ipCounter++
  return new Request('http://shop.dz/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'shop.dz', origin: 'http://shop.dz', 'x-forwarded-for': `10.0.0.${ipCounter}`, ...headers },
    body: JSON.stringify(body),
  })
}

const validBody = (over = {}) => ({
  submissionId: `sub-${Math.random().toString(36).slice(2)}-0000000000`,
  startedAt: Date.now() - 60_000,
  website: '',
  customer: { fullName: 'محمد أمين', phone: '0661000000', wilaya: '16', commune: 'باب الزوار', address: 'حي 5 جويلية، عمارة 12' },
  items: [{ productId: 'demo-p1', size: '6', color: 'كحلي', quantity: 1, price: 1 /* ignored */ }],
  ...over,
})

test('handler: success only after Telegram accepts; duplicate submission is not re-sent', async () => {
  const sent = []
  const deps = { env: ENV, log: silent, sendTelegramMessage: async ({ text }) => sent.push(text) }
  const body = validBody()
  const res = await handleOrder(orderRequest(body), deps)
  assert.equal(res.status, 201)
  const data = await res.json()
  assert.equal(data.ok, true)
  assert.equal(data.total, 14500, 'client-sent price ignored')
  assert.equal(sent.length, 1)
  assert.ok(sent[0].includes('طلب تجريبي'), 'demo catalog orders are labelled')

  const again = await handleOrder(orderRequest(body), deps)
  const againData = await again.json()
  assert.equal(againData.orderNumber, data.orderNumber)
  assert.equal(againData.duplicate, true)
  assert.equal(sent.length, 1, 'not sent twice')
})

test('handler: Telegram failure -> 502 and no confirmation; retry with same id can succeed', async () => {
  const body = validBody()
  const failing = { env: ENV, log: silent, sendTelegramMessage: async () => { throw new TelegramError('down', { status: 502 }) } }
  const res = await handleOrder(orderRequest(body), failing)
  assert.equal(res.status, 502)
  const data = await res.json()
  assert.equal(data.ok, false)
  assert.equal(data.orderNumber, undefined)

  const working = { env: ENV, log: silent, sendTelegramMessage: async () => true }
  const retry = await handleOrder(orderRequest(body), working)
  assert.equal(retry.status, 201)
})

test('handler: missing Telegram config -> 503, nothing pretends to succeed', async () => {
  const res = await handleOrder(orderRequest(validBody()), { env: { ...ENV, telegramToken: '' }, log: silent })
  assert.equal(res.status, 503)
  assert.equal((await res.json()).code, 'not_configured')
})

test('handler: validation, spam traps, origin and stock', async () => {
  const deps = { env: ENV, log: silent, sendTelegramMessage: async () => assert.fail('must not send') }
  const bad = await handleOrder(orderRequest(validBody({ customer: { fullName: '', phone: '12' } })), deps)
  assert.equal(bad.status, 422)
  assert.ok((await bad.json()).fields.phone)

  assert.equal((await handleOrder(orderRequest(validBody({ website: 'http://spam' })), deps)).status, 400, 'honeypot')
  assert.equal((await handleOrder(orderRequest(validBody({ startedAt: Date.now() })), deps)).status, 400, 'too fast')
  assert.equal((await handleOrder(orderRequest(validBody(), { origin: 'https://evil.example' }), deps)).status, 403)

  const sold = await handleOrder(orderRequest(validBody({ items: [{ productId: 'demo-p1', size: '8', color: 'كحلي', quantity: 1 }] })), deps)
  assert.equal(sold.status, 409)
  assert.equal((await sold.json()).code, 'cart_changed')

  const get = await handleOrder(new Request('http://shop.dz/api/orders'), deps)
  assert.equal(get.status, 405)
})

test('handler: per-IP rate limiting', async () => {
  const deps = { env: ENV, log: silent, sendTelegramMessage: async () => true }
  const headers = { 'x-forwarded-for': '203.0.113.9' }
  const statuses = []
  for (let i = 0; i < 7; i++) {
    const res = await handleOrder(orderRequest(validBody(), headers), deps)
    statuses.push(res.status)
  }
  assert.deepEqual(statuses.slice(0, 5), [201, 201, 201, 201, 201])
  assert.equal(statuses[5], 429)
})
