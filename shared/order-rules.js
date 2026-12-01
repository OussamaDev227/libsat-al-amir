// Order rules shared by the checkout form (instant feedback) and the
// /api/orders function (authoritative validation). The server never trusts
// prices, names or stock sent by the browser: it only accepts ids, sizes,
// colors and quantities, then re-reads everything from the catalog.
import { cleanText, toLatinDigits } from './text.js'
import { normalizeAlgerianPhone } from './phone.js'
import { findWilaya } from './wilayas.js'

export const LIMITS = {
  maxLines: 20,
  maxQtyPerLine: 10,
  name: [3, 80],
  commune: [2, 60],
  address: [8, 220],
  notes: 500,
}

export function validateCustomer(input = {}) {
  const errors = {}
  const value = {
    fullName: cleanText(input.fullName, { max: LIMITS.name[1] }),
    phone: normalizeAlgerianPhone(input.phone),
    wilaya: findWilaya(toLatinDigits(input.wilaya)),
    commune: cleanText(input.commune, { max: LIMITS.commune[1] }),
    address: cleanText(input.address, { max: LIMITS.address[1] }),
    notes: cleanText(input.notes, { max: LIMITS.notes, multiline: true }),
  }

  if (value.fullName.length < LIMITS.name[0]) errors.fullName = 'اكتب الاسم الكامل (3 أحرف على الأقل).'
  else if (!/\p{L}/u.test(value.fullName)) errors.fullName = 'الاسم يجب أن يحتوي على حروف.'

  if (!String(input.phone ?? '').trim()) errors.phone = 'رقم الهاتف مطلوب لتأكيد الطلب.'
  else if (!value.phone) errors.phone = 'رقم غير صالح. مثال: 0555 12 34 56'

  if (!value.wilaya) errors.wilaya = 'اختر الولاية.'
  if (value.commune.length < LIMITS.commune[0]) errors.commune = 'اكتب اسم البلدية.'
  if (value.address.length < LIMITS.address[0]) errors.address = 'اكتب العنوان بالتفصيل: الحي، الشارع، رقم المنزل.'

  return { value, errors, ok: Object.keys(errors).length === 0 }
}

/** Structural validation of the cart lines sent by the client. */
export function validateLines(items) {
  if (!Array.isArray(items) || items.length === 0) return { ok: false, error: 'السلة فارغة.' }
  if (items.length > LIMITS.maxLines) return { ok: false, error: 'عدد المنتجات في الطلب كبير جداً.' }
  const merged = new Map()
  for (const raw of items) {
    const productId = String(raw?.productId ?? '')
    const size = cleanText(raw?.size, { max: 40 })
    const color = raw?.color ? cleanText(raw.color, { max: 40 }) : null
    const quantity = Number(raw?.quantity)
    if (!/^[A-Za-z0-9._-]{1,128}$/.test(productId) || productId.startsWith('drafts.')) {
      return { ok: false, error: 'منتج غير صالح في السلة.' }
    }
    if (!size) return { ok: false, error: 'يجب اختيار المقاس لكل منتج.' }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > LIMITS.maxQtyPerLine) {
      return { ok: false, error: `الكمية يجب أن تكون بين 1 و ${LIMITS.maxQtyPerLine}.` }
    }
    const key = lineKey({ productId, size, color })
    const prev = merged.get(key)
    merged.set(key, { productId, size, color, quantity: (prev?.quantity || 0) + quantity })
  }
  return { ok: true, lines: [...merged.values()] }
}

/** Same product in a different size or color is a different cart line. */
export function lineKey({ productId, size, color }) {
  return `${productId}::${size}::${color || ''}`
}
