// Algeria's wilayas (69 since Law 26-06 of 2026). The list itself is generated
// into ./geo/wilayas-data.js — see shared/geo/README.md for sources and how to
// update it. Used by checkout, the order function and Sanity Studio.
import { WILAYA_DATA } from './geo/wilayas-data.js'
import { normalizeArabic, toLatinDigits } from './text.js'

export const WILAYAS = WILAYA_DATA.map((w) => Object.freeze({ ...w }))

const BY_CODE = new Map(WILAYAS.map((w) => [w.code, w]))

/** Accepts 31, "31", "031" or "٣١". Returns the wilaya or null. */
export function findWilaya(code) {
  const raw = toLatinDigits(code).trim()
  if (!/^\d{1,3}$/.test(raw)) return null
  return BY_CODE.get(Number(raw)) || null
}

export const formatWilayaCode = (code) => String(code).padStart(2, '0')

export function wilayaLabel(w) {
  return `${formatWilayaCode(w.code)} - ${w.name}`
}

/** Text used for forgiving search: Arabic name, aliases, Latin name and code. */
export function wilayaSearchText(w) {
  return normalizeArabic([w.name, ...(w.aliases || []), w.latin, w.code, formatWilayaCode(w.code)].join(' '))
}

/**
 * Filters wilayas by Arabic/Latin name or code. A query made only of digits
 * matches the code exactly first ("3" → 03 الأغواط before 30, 31…).
 */
export function searchWilayas(query, list = WILAYAS) {
  const q = normalizeArabic(query)
  if (!q) return list
  if (/^\d+$/.test(q)) {
    const n = Number(q)
    const exact = list.filter((w) => w.code === n)
    const prefix = list.filter((w) => w.code !== n && formatWilayaCode(w.code).startsWith(q))
    return [...exact, ...prefix]
  }
  return list.filter((w) => wilayaSearchText(w).includes(q))
}
