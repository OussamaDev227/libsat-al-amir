// Communes per wilaya. Kept apart from wilayas.js because the dataset is
// ~60 KB: only the checkout page (lazy chunk) and the order function load it.
import { COMMUNES_BY_WILAYA } from './geo/communes-data.js'
import { normalizeArabic } from './text.js'

const cache = new Map()

/** Communes of a wilaya as [{ id, name, latin }], sorted by Arabic name. */
export function communesOf(wilayaCode) {
  const code = Number(wilayaCode)
  if (!cache.has(code)) {
    cache.set(code, (COMMUNES_BY_WILAYA[code] || []).map(([id, name, latin]) => Object.freeze({ id, name, latin })))
  }
  return cache.get(code)
}

/**
 * Returns the commune only if it belongs to that wilaya, so a commune id from
 * another wilaya can never be combined with the selected one.
 */
export function findCommune(wilayaCode, communeId) {
  const id = Number(communeId)
  if (!Number.isInteger(id) || id <= 0) return null
  return communesOf(wilayaCode).find((c) => c.id === id) || null
}

export function searchCommunes(list, query) {
  const q = normalizeArabic(query)
  if (!q) return list
  return list.filter((c) => normalizeArabic(`${c.name} ${c.latin}`).includes(q))
}

export const COMMUNE_TOTAL = Object.values(COMMUNES_BY_WILAYA).reduce((n, l) => n + l.length, 0)
