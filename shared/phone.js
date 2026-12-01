import { toLatinDigits } from './text.js'

/**
 * Algerian phone numbers.
 *  - Mobile: 05 / 06 / 07 + 8 digits  (e.g. 0555 12 34 56)
 *  - Fixed : 02 / 03 / 04 + 7 digits  (e.g. 021 23 45 67)
 * Accepts the +213 / 00213 international prefixes and Arabic-Indic digits.
 * Returns the national format ("0555123456") or null when invalid.
 */
export function normalizeAlgerianPhone(input) {
  const digits = toLatinDigits(input).replace(/[\s.\-()/]/g, '')
  const m = /^(\+213|00213|0)?([567]\d{8}|[234]\d{7})$/.exec(digits)
  if (!m) return null
  // Without any prefix we only accept a 9-digit mobile (e.g. "555123456").
  if (!m[1] && m[2].length !== 9) return null
  return '0' + m[2]
}

export function formatAlgerianPhone(national) {
  if (!national) return ''
  return national.length === 10
    ? national.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4')
    : national.replace(/^(\d{3})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4')
}
