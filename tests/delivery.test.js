import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  availableMethods,
  destination,
  diffRates,
  missingWilayaRows,
  normalizeConfig,
  planBulkPriceChange,
  planBulkToggle,
  quoteDelivery,
  rateProblems,
  snapshotRows,
} from '../shared/delivery.js'
import { WILAYAS, findWilaya, searchWilayas } from '../shared/wilayas.js'
import { COMMUNE_TOTAL, communesOf, findCommune, searchCommunes } from '../shared/communes.js'
import { validateCustomer } from '../shared/customer-rules.js'

// Illustrative test fixtures only, not real courier rates.
const row = (code, o = {}) => ({
  _key: `w${code}`,
  wilayaCode: code,
  wilayaName: findWilaya(code).name,
  active: true,
  homeEnabled: true,
  homePrice: 500,
  deskEnabled: true,
  deskPrice: 300,
  notes: '',
  ...o,
})

// ── Geography ──

test('69 wilayas (Law 26-06), codes 1..69, new ones know their parent', () => {
  assert.equal(WILAYAS.length, 69)
  assert.deepEqual(WILAYAS.map((w) => w.code), Array.from({ length: 69 }, (_, i) => i + 1))
  assert.equal(findWilaya(59).name, 'أفلو')
  assert.equal(findWilaya(59).parent, 3)
  assert.equal(findWilaya(68).parent, 28)
  assert.equal(findWilaya(31).parent, undefined)
  assert.equal(findWilaya('031').code, 31)
  assert.equal(findWilaya('٣١').code, 31)
  assert.equal(findWilaya(70), null)
  assert.equal(findWilaya('31; drop'), null)
})

test('1,541 communes, each belonging to exactly one wilaya', () => {
  assert.equal(COMMUNE_TOTAL, 1541)
  const ids = WILAYAS.flatMap((w) => communesOf(w.code).map((c) => c.id))
  assert.equal(new Set(ids).size, 1541, 'commune ids are unique across wilayas')
  assert.ok(WILAYAS.every((w) => communesOf(w.code).length > 0))
  assert.equal(findCommune(16, 1621).name, 'باب الزوار')
  assert.equal(findCommune(31, 1621), null, 'a commune of Algiers is refused for Oran')
  assert.equal(findCommune(59, 319).name, 'آفلو', 'moved communes keep their old ONS prefix')
  assert.equal(findCommune(3, 319), null, 'and no longer belong to the mother wilaya')
  assert.equal(findCommune(52, communesOf(52).find((c) => c.latin === 'Tabelbala').id).latin, 'Tabelbala')
})

test('wilaya and commune search: Arabic (forgiving), Latin, code', () => {
  assert.deepEqual(searchWilayas('وهران').map((w) => w.code), [31])
  assert.deepEqual(searchWilayas('oran').map((w) => w.code), [31])
  assert.equal(searchWilayas('3')[0].code, 3, 'exact code first')
  assert.equal(searchWilayas('٣١')[0].code, 31)
  assert.deepEqual(searchWilayas('توقرت').map((w) => w.code), [55], 'alias spelling')
  assert.deepEqual(searchWilayas('الاغواط').map((w) => w.code), [3], 'hamza-insensitive')
  assert.ok(searchCommunes(communesOf(16), 'زوار').some((c) => c.id === 1621))
})

test('customer validation rejects inconsistent wilaya/commune combinations', () => {
  const base = { fullName: 'محمد أمين', phone: '0661 00 00 00', address: 'حي 5 جويلية، عمارة 12' }
  const ok = validateCustomer({ ...base, wilaya: '16', commune: '1621' })
  assert.equal(ok.ok, true)
  assert.equal(ok.value.commune.name, 'باب الزوار')
  const mismatch = validateCustomer({ ...base, wilaya: '31', commune: '1621' })
  assert.match(mismatch.errors.commune, /لا تتبع الولاية/)
  assert.equal(validateCustomer({ ...base, wilaya: '31', commune: '' }).errors.commune, 'اختر البلدية.')
  assert.ok(validateCustomer({ ...base, wilaya: '', commune: '1621' }).errors.commune)
})

// ── Availability and quotes ──

test('only active wilayas with enabled, priced methods are offered', () => {
  const cfg = normalizeConfig({
    rates: [
      row(31),
      row(16, { deskEnabled: false }),
      row(1, { active: false }),
      row(9, { homePrice: null, deskPrice: null }),
      row(25, { homeEnabled: true, homePrice: null, deskPrice: 0 }),
    ],
  })
  assert.deepEqual(availableMethods(cfg, 31).map((m) => [m.method, m.price]), [['home', 500], ['desk', 300]])
  assert.deepEqual(availableMethods(cfg, 16).map((m) => m.method), ['home'], 'stop desk disabled')
  assert.equal(destination(cfg, 1).available, false, 'inactive wilaya')
  assert.equal(destination(cfg, 9).available, false, 'unconfigured = unavailable, never free')
  assert.equal(destination(cfg, 48).available, false, 'missing row = unavailable')
  assert.deepEqual(availableMethods(cfg, 25).map((m) => [m.method, m.price]), [['desk', 0]], 'an explicit 0 is a real (free) price')
  assert.equal(destination(normalizeConfig(null), 31).available, false, 'no document = nothing available')
})

test('quoteDelivery: authoritative price or a clear refusal', () => {
  const cfg = normalizeConfig({ rates: [row(31, { deskEnabled: false }), row(1, { active: false })] })
  assert.deepEqual(quoteDelivery(cfg, 31, 'home'), { ok: true, method: 'home', price: 500 })
  assert.equal(quoteDelivery(cfg, 31, 'desk').reason, 'method_unavailable')
  assert.equal(quoteDelivery(cfg, 1, 'home').reason, 'destination_unavailable')
  assert.match(quoteDelivery(cfg, 1, 'home').message, /غير متاح حالياً إلى ولاية أدرار/)
  assert.equal(quoteDelivery(cfg, 31, 'drone').reason, 'method')
  for (const evil of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    assert.equal(quoteDelivery(cfg, 31, evil).reason, 'method', `prototype key ${evil}`)
  }
  assert.equal(quoteDelivery(cfg, 99, 'home').reason, 'wilaya')
})

test('malformed or duplicated rows are never priced', () => {
  const cfg = normalizeConfig({
    rates: [row(31), row(31, { homePrice: 1 }), row(16, { homePrice: -100 }), row(9, { homePrice: 99.5 }), row(25, { homePrice: '500' }), { wilayaCode: 99, active: true }],
  })
  assert.equal(destination(cfg, 31).available, false, 'duplicate code → ambiguous → unavailable')
  assert.equal(availableMethods(cfg, 16).some((m) => m.method === 'home'), false, 'negative')
  assert.equal(availableMethods(cfg, 9).some((m) => m.method === 'home'), false, 'non-integer')
  assert.equal(availableMethods(cfg, 25).some((m) => m.method === 'home'), false, 'string')
  assert.equal(cfg.rates.has(99), false)
})

// ── Bulk changes (acceptance tests 2 & 3) ──

const rows = [row(31), row(16, { homePrice: 600, deskPrice: 400 }), row(1, { active: false, homePrice: 900 }), row(19, { deskEnabled: false }), row(9, { homePrice: null, homeEnabled: false })]
const activeCodes = rows.filter((r) => r.active).map((r) => r.wilayaCode)

test('Test 2: +100 DZD home delivery on all active wilayas, stop desk untouched', () => {
  const plan = planBulkPriceChange(rows, { codes: activeCodes, target: 'home', operation: 'increase', amount: 100 })
  assert.equal(plan.ok, true)
  assert.deepEqual(
    plan.changes.map((c) => [c.code, c.field, c.before, c.after]),
    [
      [16, 'homePrice', 600, 700],
      [19, 'homePrice', 500, 600],
      [31, 'homePrice', 500, 600],
    ],
  )
  assert.ok(plan.changes.every((c) => c.field === 'homePrice'), 'no stop desk change')
  assert.deepEqual(plan.skipped.map((s) => [s.code, s.reason]), [[9, 'disabled']], 'disabled method not modified')
})

test('Test 3: +50 DZD stop desk on three selected wilayas only', () => {
  const plan = planBulkPriceChange(rows, { codes: [31, 16, 19], target: 'desk', operation: 'increase', amount: 50 })
  assert.deepEqual(plan.changes.map((c) => [c.code, c.before, c.after]), [[16, 400, 450], [31, 300, 350]])
  assert.deepEqual(plan.skipped.map((s) => [s.code, s.reason]), [[19, 'disabled']])
})

test('inactive wilayas are skipped unless explicitly included', () => {
  assert.deepEqual(planBulkPriceChange(rows, { codes: [1], target: 'home', operation: 'increase', amount: 100 }).skipped[0].reason, 'inactive')
  const forced = planBulkPriceChange(rows, { codes: [1], target: 'home', operation: 'increase', amount: 100, includeDisabled: true })
  assert.deepEqual(forced.changes.map((c) => c.after), [1000])
})

test('bulk decrease never produces a negative price: the whole plan is refused', () => {
  const plan = planBulkPriceChange(rows, { codes: [31, 16], target: 'desk', operation: 'decrease', amount: 350 })
  assert.equal(plan.ok, false)
  assert.equal(plan.errors.length, 1)
  assert.equal(plan.errors[0].code, 31)
  assert.equal(plan.errors[0].after, -50)
  assert.equal(planBulkPriceChange(rows, { codes: [31], target: 'desk', operation: 'decrease', amount: 300 }).changes[0].after, 0, 'down to exactly 0 is allowed')
})

test('percentages, rounding, both methods, fixed price and bad input', () => {
  const up = planBulkPriceChange(rows, { codes: [31, 16], target: 'both', operation: 'percentUp', amount: 15 })
  // 500×1.15=575→580, 300×1.15=345→350 (rounded to 10), 600→690, 400→460
  assert.deepEqual(up.changes.map((c) => [c.code, c.field, c.after]), [[16, 'homePrice', 690], [16, 'deskPrice', 460], [31, 'homePrice', 580], [31, 'deskPrice', 350]])
  const down = planBulkPriceChange(rows, { codes: [31], target: 'home', operation: 'percentDown', amount: 10, rounding: 1 })
  assert.equal(down.changes[0].after, 450)
  assert.equal(planBulkPriceChange(rows, { codes: [31], target: 'home', operation: 'percentDown', amount: 100 }).changes[0].after, 0)
  assert.equal(planBulkPriceChange(rows, { codes: [31], target: 'home', operation: 'percentDown', amount: 120 }).ok, false)

  const set = planBulkPriceChange(rows, { codes: [9, 31], target: 'home', operation: 'set', amount: 700, includeDisabled: true })
  assert.deepEqual(set.changes.map((c) => [c.code, c.before, c.after]), [[9, null, 700], [31, 500, 700]], '"set" may configure an empty price')

  for (const amount of [0, -5, 'abc', 10.5]) {
    assert.equal(planBulkPriceChange(rows, { codes: [31], target: 'home', operation: 'increase', amount }).ok, false, `amount ${amount}`)
  }
  assert.equal(planBulkPriceChange(rows, { codes: [31], target: 'home', operation: 'set', amount: 500 }).skipped[0].reason, 'unchanged')
})

test('bulk enable refuses methods without a price; snapshot allows undo', () => {
  const plan = planBulkToggle(rows, { codes: [9, 19], field: 'homeEnabled', value: true })
  assert.deepEqual(plan.skipped.map((s) => [s.code, s.reason]), [[9, 'unconfigured'], [19, 'unchanged']])
  const off = planBulkToggle(rows, { codes: [31, 16], field: 'deskEnabled', value: false })
  assert.deepEqual(off.changes.map((c) => c.code), [16, 31])

  const snap = snapshotRows(rows, [31])
  assert.deepEqual(snap, [{ _key: 'w31', wilayaCode: 31, active: true, homeEnabled: true, homePrice: 500, deskEnabled: true, deskPrice: 300 }])
})

// ── Defaults, validation, draft diff ──

test('defaults only fill missing wilayas and never overwrite existing prices', () => {
  const existing = [row(31, { homePrice: 450 })]
  const added = missingWilayaRows(existing, { homePrice: 700, deskPrice: 450, homeEnabled: true, deskEnabled: true, active: true }, 'T')
  assert.equal(added.length, 68)
  assert.equal(added.some((r) => r.wilayaCode === 31), false)
  assert.equal(existing[0].homePrice, 450)
  assert.deepEqual(added.find((r) => r.wilayaCode === 59), {
    _key: 'w59', _type: 'wilayaRate', wilayaCode: 59, wilayaName: 'أفلو', active: true, homeEnabled: true, homePrice: 700, deskEnabled: true, deskPrice: 450, notes: '', updatedAt: 'T',
  })
  const blank = missingWilayaRows([], {})
  assert.equal(blank.length, 69)
  assert.ok(blank.every((r) => !r.active && !r.homeEnabled && !r.deskEnabled && r.homePrice === null), 'without defaults: unavailable')
  const half = missingWilayaRows([], { homeEnabled: true, active: true })
  assert.ok(half.every((r) => !r.homeEnabled && !r.active), 'enabled default without a price stays unavailable')
})

test('Studio validation: duplicates, unknown codes, bad prices, enabled without price', () => {
  const problems = rateProblems([row(31), row(31), { _key: 'x', wilayaCode: 99 }, row(16, { homePrice: -1 }), row(9, { deskPrice: null })])
  const text = problems.map((p) => p.message).join('\n')
  assert.match(text, /31 وهران: الولاية مكررة/)
  assert.match(text, /الرمز 99/)
  assert.match(text, /16 الجزائر: سعر إلى المنزل/)
  assert.match(text, /09 البليدة: التوصيل إلى المكتب \(Stop Desk\) مفعّل بدون سعر/)
  assert.deepEqual(rateProblems([row(31), row(16, { deskEnabled: false, deskPrice: null })]), [])
})

test('draft vs published diff lists only changed wilayas', () => {
  const pub = [row(31), row(16)]
  const draft = [row(31, { homePrice: 600 }), row(16, { notes: '' }), row(1)]
  assert.deepEqual(diffRates(draft, pub), [
    { code: 31, name: 'وهران', fields: ['homePrice'], added: false },
    { code: 1, name: 'أدرار', fields: ['active', 'homeEnabled', 'homePrice', 'deskEnabled', 'deskPrice'], added: true },
  ])
})
