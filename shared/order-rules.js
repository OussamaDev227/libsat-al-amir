// Order rules shared by the checkout form (instant feedback) and the
// /api/orders function (authoritative validation). The server never trusts
// prices, names or stock sent by the browser: it only accepts ids, sizes,
// colors and quantities, then re-reads everything from the catalog.
// Customer/destination validation lives in customer-rules.js (it needs the
// commune dataset, which must stay out of the main bundle).
import { cleanText } from './text.js'

export const LIMITS = {
  maxLines: 20,
  maxQtyPerLine: 10,
  name: [3, 80],
  address: [8, 220],
  notes: 500,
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
