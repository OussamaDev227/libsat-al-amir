// Text helpers shared by the storefront and the serverless functions.

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩'
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹'

/** Converts Arabic-Indic / Persian digits to ASCII digits. */
export function toLatinDigits(value) {
  return String(value ?? '').replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_INDIC.indexOf(d)
    return String(i >= 0 ? i : PERSIAN.indexOf(d))
  })
}

/**
 * Removes control characters, zero-width and bidi-override characters
 * (which can be used to disguise text), collapses whitespace and caps length.
 */
export function cleanText(value, { max = 200, multiline = false } = {}) {
  let s = String(value ?? '')
    .normalize('NFC')
    .replace(/[​-‏‪-‮⁦-⁩﻿]/g, '')
  s = multiline
    ? s
        .replace(/\r\n?/g, '\n')
        .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
    : s.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ')
  s = s.trim()
  return s.length > max ? s.slice(0, max).trim() : s
}

/** Normalizes Arabic for forgiving search (hamza forms, ta marbuta, diacritics). */
export function normalizeArabic(value) {
  return toLatinDigits(value)
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '') // harakat + tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
}
