// Delivery pricing rules, shared by checkout (display), the order function
// (authoritative quote) and Sanity Studio (merchant editing + bulk changes).
// Pure functions only: no I/O, unit-tested in tests/delivery.test.js.
//
// A rate row is what the merchant edits in Studio (document "deliverySettings",
// array "rates"):
//   { _key: "w31", wilayaCode: 31, wilayaName: "وهران", active: true,
//     homeEnabled: true, homePrice: 500, deskEnabled: false, deskPrice: 300,
//     notes: "", updatedAt: "2026-12-02T10:00:00Z" }
//
// Golden rule: a method is offered ONLY when the wilaya is active, the method is
// enabled AND it has an explicitly entered, valid price. Anything missing or
// malformed means "unavailable", never "free" and never a default price.
import { WILAYAS, findWilaya, formatWilayaCode } from './wilayas.js'

export const MAX_DELIVERY_PRICE = 50_000 // DZD, sanity bound against typos (5000 → 50000 is still allowed)

export const METHODS = {
  home: {
    id: 'home',
    label: 'التوصيل إلى المنزل',
    short: 'إلى المنزل',
    hint: 'يصلكم الطلب إلى العنوان الذي كتبتموه.',
    priceField: 'homePrice',
    enabledField: 'homeEnabled',
  },
  desk: {
    id: 'desk',
    label: 'التوصيل إلى المكتب (Stop Desk)',
    short: 'إلى المكتب',
    hint: 'تستلمون الطلب من مكتب شركة التوصيل في ولايتكم.',
    priceField: 'deskPrice',
    enabledField: 'deskEnabled',
  },
}
export const METHOD_IDS = Object.keys(METHODS)

/** Own-property check: "__proto__", "toString"… are never methods. */
export const isMethod = (id) => typeof id === 'string' && Object.hasOwn(METHODS, id)

export const isValidPrice = (v) => Number.isInteger(v) && v >= 0 && v <= MAX_DELIVERY_PRICE

export const rateKey = (code) => `w${Number(code)}`

export const DELIVERY_DOC_ID = 'deliverySettings'

/** Same projection for the storefront and the order function (published only). */
export const DELIVERY_QUERY = /* groq */ `*[_id == "${DELIVERY_DOC_ID}"][0]{
  _updatedAt,
  "rates": rates[]{ wilayaCode, wilayaName, active, homeEnabled, homePrice, deskEnabled, deskPrice, notes }
}`

// ── Reading the configuration ────────────────────────────────────────────────

/**
 * Turns the published Sanity document into a lookup. Rows with unknown codes are
 * ignored; a code listed twice is treated as unavailable (ambiguous price).
 */
export function normalizeConfig(doc) {
  const rates = new Map()
  const duplicates = new Set()
  for (const row of Array.isArray(doc?.rates) ? doc.rates : []) {
    const code = Number(row?.wilayaCode)
    if (!findWilaya(code)) continue
    if (rates.has(code)) duplicates.add(code)
    rates.set(code, row)
  }
  for (const code of duplicates) rates.delete(code)
  return { rates, updatedAt: doc?._updatedAt || null }
}

/** 'available' | 'missing' | 'inactive' | 'disabled' | 'unconfigured' */
export function methodStatus(row, methodId) {
  if (!isMethod(methodId)) return 'unknown'
  const m = METHODS[methodId]
  if (!row) return 'missing'
  if (row.active !== true) return 'inactive'
  if (row[m.enabledField] !== true) return 'disabled'
  if (!isValidPrice(row[m.priceField])) return 'unconfigured'
  return 'available'
}

/** Methods the customer may choose for a wilaya, with their prices. */
export function availableMethods(config, wilayaCode) {
  const row = config?.rates?.get(Number(wilayaCode))
  return METHOD_IDS.filter((id) => methodStatus(row, id) === 'available').map((id) => ({
    method: id,
    label: METHODS[id].label,
    short: METHODS[id].short,
    hint: METHODS[id].hint,
    price: row[METHODS[id].priceField],
  }))
}

export function destination(config, wilayaCode) {
  const row = config?.rates?.get(Number(wilayaCode)) || null
  const methods = availableMethods(config, wilayaCode)
  return { available: methods.length > 0, methods, notes: row?.active ? String(row.notes || '').trim() : '' }
}

/** Authoritative quote used by the order function. */
export function quoteDelivery(config, wilayaCode, methodId) {
  if (!isMethod(methodId)) return { ok: false, reason: 'method', message: 'اختر طريقة التوصيل.' }
  const w = findWilaya(wilayaCode)
  if (!w) return { ok: false, reason: 'wilaya', message: 'اختر الولاية.' }
  const row = config?.rates?.get(w.code)
  const status = methodStatus(row, methodId)
  if (status === 'available') return { ok: true, method: methodId, price: row[METHODS[methodId].priceField] }
  const anyMethod = availableMethods(config, w.code).length > 0
  return {
    ok: false,
    reason: anyMethod ? 'method_unavailable' : 'destination_unavailable',
    message: anyMethod
      ? `${METHODS[methodId].label} غير متاح حالياً إلى ولاية ${w.name}. اختر طريقة أخرى.`
      : `التوصيل غير متاح حالياً إلى ولاية ${w.name}.`,
  }
}

// ── Merchant tools (Studio) ──────────────────────────────────────────────────

const OPS = {
  increase: { label: 'زيادة بمبلغ ثابت', percent: false },
  decrease: { label: 'إنقاص بمبلغ ثابت', percent: false },
  percentUp: { label: 'زيادة بنسبة مئوية', percent: true },
  percentDown: { label: 'تخفيض بنسبة مئوية', percent: true },
  set: { label: 'تحديد سعر موحّد', percent: false },
}
export const BULK_OPERATIONS = Object.entries(OPS).map(([id, o]) => ({ id, ...o }))

export const TARGETS = {
  home: { label: 'التوصيل إلى المنزل فقط', methods: ['home'] },
  desk: { label: 'التوصيل إلى المكتب فقط', methods: ['desk'] },
  both: { label: 'الطريقتان معاً', methods: ['home', 'desk'] },
}

export const SKIP_REASONS = {
  missing: 'الولاية غير مضافة بعد',
  inactive: 'التوصيل إلى الولاية معطّل',
  disabled: 'هذه الطريقة معطّلة',
  unconfigured: 'لا يوجد سعر بعد',
  unchanged: 'السعر لا يتغير',
}

const roundTo = (value, step) => (step > 1 ? Math.round(value / step) * step : Math.round(value))

/**
 * Computes, WITHOUT applying anything, what a bulk price change would do.
 * The Studio shows this as a preview (old → new) and only writes after the
 * merchant confirms. Never produces a negative price: if any row would go below
 * zero (or above the maximum) the whole plan is refused with `errors`.
 *
 * Disabled methods and inactive wilayas are skipped unless `includeDisabled`.
 * Unconfigured prices are skipped (there is nothing to add to), except for the
 * "set" operation, which is an explicit price entry.
 */
export function planBulkPriceChange(rows, { codes, target = 'home', operation, amount, rounding = 10, includeDisabled = false }) {
  const op = Object.hasOwn(OPS, operation) ? OPS[operation] : null
  const t = Object.hasOwn(TARGETS, target) ? TARGETS[target] : null
  const n = Number(amount)
  const plan = { ok: false, changes: [], skipped: [], errors: [] }
  if (!op) return { ...plan, errors: [{ message: 'اختر نوع التعديل.' }] }
  if (!t) return { ...plan, errors: [{ message: 'اختر طريقة التوصيل المعنية.' }] }
  if (operation === 'set' ? !isValidPrice(n) : !(Number.isFinite(n) && n > 0)) {
    return { ...plan, errors: [{ message: operation === 'set' ? 'اكتب سعراً صحيحاً (0 أو أكثر).' : 'اكتب قيمة أكبر من 0.' }] }
  }
  if (!op.percent && !Number.isInteger(n)) return { ...plan, errors: [{ message: 'المبلغ يجب أن يكون عدداً صحيحاً بالدينار.' }] }
  if (op.percent && n > (operation === 'percentDown' ? 100 : 500)) {
    return { ...plan, errors: [{ message: operation === 'percentDown' ? 'نسبة التخفيض لا تتجاوز 100%.' : 'نسبة الزيادة لا تتجاوز 500%.' }] }
  }

  const byCode = new Map(rows.map((r) => [Number(r.wilayaCode), r]))
  const wanted = [...new Set([...codes].map(Number))].sort((a, b) => a - b)
  for (const code of wanted) {
    const row = byCode.get(code)
    const name = row?.wilayaName || findWilaya(code)?.name || String(code)
    for (const methodId of t.methods) {
      const m = METHODS[methodId]
      const base = { code, name, method: methodId }
      if (!row) {
        plan.skipped.push({ ...base, reason: 'missing' })
        continue
      }
      if (!includeDisabled && row.active !== true) {
        plan.skipped.push({ ...base, reason: 'inactive' })
        continue
      }
      if (!includeDisabled && row[m.enabledField] !== true) {
        plan.skipped.push({ ...base, reason: 'disabled' })
        continue
      }
      const before = row[m.priceField]
      if (!isValidPrice(before) && operation !== 'set') {
        plan.skipped.push({ ...base, reason: 'unconfigured' })
        continue
      }
      let after
      if (operation === 'increase') after = before + n
      else if (operation === 'decrease') after = before - n
      else if (operation === 'percentUp') after = roundTo(before * (1 + n / 100), rounding)
      else if (operation === 'percentDown') after = roundTo(before * (1 - n / 100), rounding)
      else after = n

      if (after < 0) {
        plan.errors.push({ ...base, before, after, message: `${name}: السعر سيصبح سالباً (${before} ← ${after}).` })
        continue
      }
      if (after > MAX_DELIVERY_PRICE) {
        plan.errors.push({ ...base, before, after, message: `${name}: السعر يتجاوز الحد الأقصى ${MAX_DELIVERY_PRICE} د.ج.` })
        continue
      }
      if (after === before) {
        plan.skipped.push({ ...base, reason: 'unchanged' })
        continue
      }
      plan.changes.push({ ...base, field: m.priceField, before: isValidPrice(before) ? before : null, after })
    }
  }
  plan.ok = plan.errors.length === 0 && plan.changes.length > 0
  return plan
}

export const TOGGLE_FIELDS = {
  active: 'التوصيل إلى الولاية',
  homeEnabled: 'التوصيل إلى المنزل',
  deskEnabled: 'التوصيل إلى المكتب',
}

/**
 * Plans a bulk enable/disable. Enabling a method that has no price is refused
 * for that row (it would be enabled but still unavailable, which is confusing).
 */
export function planBulkToggle(rows, { codes, field, value }) {
  const plan = { ok: false, changes: [], skipped: [], errors: [] }
  if (!Object.hasOwn(TOGGLE_FIELDS, field)) return { ...plan, errors: [{ message: 'اختر ما تريد تفعيله أو تعطيله.' }] }
  const byCode = new Map(rows.map((r) => [Number(r.wilayaCode), r]))
  for (const code of [...new Set([...codes].map(Number))].sort((a, b) => a - b)) {
    const row = byCode.get(code)
    const name = row?.wilayaName || findWilaya(code)?.name || String(code)
    if (!row) {
      plan.skipped.push({ code, name, reason: 'missing' })
      continue
    }
    if (Boolean(row[field]) === value) {
      plan.skipped.push({ code, name, reason: 'unchanged' })
      continue
    }
    if (value && field !== 'active') {
      const priceField = field === 'homeEnabled' ? 'homePrice' : 'deskPrice'
      if (!isValidPrice(row[priceField])) {
        plan.skipped.push({ code, name, reason: 'unconfigured' })
        continue
      }
    }
    plan.changes.push({ code, name, field, before: Boolean(row[field]), after: value })
  }
  plan.ok = plan.changes.length > 0
  return plan
}

export const SNAPSHOT_FIELDS = ['active', 'homeEnabled', 'homePrice', 'deskEnabled', 'deskPrice']

/** What the rows looked like before a bulk change, so it can be undone. */
export function snapshotRows(rows, codes) {
  const wanted = new Set([...codes].map(Number))
  return rows
    .filter((r) => wanted.has(Number(r.wilayaCode)))
    .map((r) => ({
      _key: rateKey(r.wilayaCode),
      wilayaCode: Number(r.wilayaCode),
      ...Object.fromEntries(SNAPSHOT_FIELDS.map((f) => [f, r[f] ?? null])),
    }))
}

/**
 * Rows for official wilayas missing from the configuration. Uses the
 * merchant's defaults when they are complete; otherwise the new rows start
 * unavailable. Existing rows are never touched.
 */
export function missingWilayaRows(rows, defaults = {}, now = new Date().toISOString()) {
  const present = new Set(rows.map((r) => Number(r.wilayaCode)))
  const homePrice = isValidPrice(defaults.homePrice) ? defaults.homePrice : null
  const deskPrice = isValidPrice(defaults.deskPrice) ? defaults.deskPrice : null
  return WILAYAS.filter((w) => !present.has(w.code)).map((w) => ({
    _key: rateKey(w.code),
    _type: 'wilayaRate',
    wilayaCode: w.code,
    wilayaName: w.name,
    active: defaults.active === true && (homePrice !== null || deskPrice !== null),
    homeEnabled: defaults.homeEnabled === true && homePrice !== null,
    homePrice,
    deskEnabled: defaults.deskEnabled === true && deskPrice !== null,
    deskPrice,
    notes: '',
    updatedAt: now,
  }))
}

/** Validation problems for the Studio (blocking publication). */
export function rateProblems(rows) {
  const problems = []
  const seen = new Set()
  for (const r of rows || []) {
    const code = Number(r?.wilayaCode)
    const w = findWilaya(code)
    const where = w ? `${formatWilayaCode(code)} ${w.name}` : `الرمز ${r?.wilayaCode}`
    const path = [{ _key: r?._key }]
    if (!w) problems.push({ path, message: `${where}: رمز ولاية غير موجود في التقسيم الرسمي.` })
    else if (seen.has(code)) problems.push({ path, message: `${where}: الولاية مكررة.` })
    seen.add(code)
    for (const id of METHOD_IDS) {
      const m = METHODS[id]
      const price = r?.[m.priceField]
      if (price != null && !isValidPrice(price)) {
        problems.push({ path: [...path, m.priceField], message: `${where}: سعر ${m.short} يجب أن يكون عدداً صحيحاً بين 0 و ${MAX_DELIVERY_PRICE}.` })
      } else if (r?.[m.enabledField] === true && price == null) {
        problems.push({ path: [...path, m.priceField], message: `${where}: ${m.label} مفعّل بدون سعر. أدخل السعر أو عطّل الطريقة.` })
      }
    }
  }
  return problems
}

/** Wilayas whose settings differ between the draft and the published version. */
export function diffRates(draftRows = [], publishedRows = []) {
  const pub = new Map((publishedRows || []).map((r) => [Number(r.wilayaCode), r]))
  const norm = (v) => (v === undefined || v === '' ? null : v)
  const changed = []
  for (const r of draftRows || []) {
    const p = pub.get(Number(r.wilayaCode))
    const fields = [...SNAPSHOT_FIELDS, 'notes'].filter((f) => norm(r[f]) !== norm(p?.[f]))
    if (!p || fields.length) changed.push({ code: Number(r.wilayaCode), name: r.wilayaName, fields, added: !p })
  }
  return changed
}
