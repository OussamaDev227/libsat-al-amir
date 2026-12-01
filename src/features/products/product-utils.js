// Pure product helpers: stock, ages, filtering and sorting (unit-tested).
import { effectivePrice } from '../../../shared/money.js'
import { normalizeArabic } from '../../../shared/text.js'

export const totalStock = (p) => (p?.sizes || []).reduce((n, s) => n + (Number(s.stock) || 0), 0)
export const isInStock = (p) => totalStock(p) > 0
export const sizeInStock = (size) => (Number(size?.stock) || 0) > 0

export function ageLabel(range) {
  const from = range?.from
  const to = range?.to
  if (from == null && to == null) return ''
  const unit = (n) => (n === 1 ? 'سنة' : n === 2 ? 'سنتان' : n <= 10 ? `${n} سنوات` : `${n} سنة`)
  if (from != null && to != null && from !== to) return `من ${from === 2 ? 'سنتين' : unit(from)} إلى ${unit(to)}`
  return unit(from ?? to)
}

/** Age span across the whole catalog, e.g. for the hero sentence. */
export function catalogAgeSpan(products) {
  const froms = products.map((p) => p.ageRange?.from).filter((n) => Number.isFinite(n))
  const tos = products.map((p) => p.ageRange?.to).filter((n) => Number.isFinite(n))
  if (!froms.length || !tos.length) return null
  return { from: Math.min(...froms), to: Math.max(...tos) }
}

export function allSizeLabels(products) {
  const set = new Set()
  products.forEach((p) => (p.sizes || []).forEach((s) => s.label && set.add(String(s.label).trim())))
  return [...set].sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) || a.localeCompare(b, 'ar'))
}

export const SORTS = [
  { value: 'new', label: 'الأحدث' },
  { value: 'price-asc', label: 'السعر: من الأقل' },
  { value: 'price-desc', label: 'السعر: من الأعلى' },
  { value: 'featured', label: 'المختارات أولاً' },
]

/**
 * filters: { q, category, occasion, min, max, size, inStock, sort }
 */
export function filterProducts(products, f = {}) {
  const q = normalizeArabic(f.q || '')
  const min = Number(f.min) || 0
  const max = Number(f.max) || Infinity
  let list = products.filter((p) => {
    if (f.category && p.category?.slug !== f.category) return false
    if (f.occasion && !p.occasions?.some((o) => o.slug === f.occasion)) return false
    const price = effectivePrice(p)
    if (price < min || price > max) return false
    if (f.inStock && !isInStock(p)) return false
    if (f.size && !(p.sizes || []).some((s) => String(s.label).trim() === f.size && sizeInStock(s))) return false
    if (q) {
      const hay = normalizeArabic([p.name, p.sku, p.category?.name, ...(p.colors || []).map((c) => c.name), ...(p.occasions || []).map((o) => o.name)].join(' '))
      if (!q.split(' ').every((word) => hay.includes(word))) return false
    }
    return true
  })
  const byDate = (a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
  const sorters = {
    new: byDate,
    'price-asc': (a, b) => effectivePrice(a) - effectivePrice(b),
    'price-desc': (a, b) => effectivePrice(b) - effectivePrice(a),
    featured: (a, b) => Number(!!b.isFeatured) - Number(!!a.isFeatured) || byDate(a, b),
  }
  list = [...list].sort(sorters[f.sort] || sorters.new)
  // Sold-out pieces stay visible (parents like to know they exist) but sink to the end.
  return list.sort((a, b) => Number(isInStock(b)) - Number(isInStock(a)))
}

export function priceBounds(products) {
  if (!products.length) return { min: 0, max: 0 }
  const prices = products.map(effectivePrice)
  return { min: Math.min(...prices), max: Math.max(...prices) }
}
