import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeAlgerianPhone, formatAlgerianPhone } from '../shared/phone.js'
import { cleanText, normalizeArabic, toLatinDigits } from '../shared/text.js'
import { effectivePrice, formatAmount, formatDZD } from '../shared/money.js'
import { validateCustomer, validateLines } from '../shared/order-rules.js'
import { WILAYAS } from '../shared/wilayas.js'

test('Algerian phone numbers', () => {
  assert.equal(normalizeAlgerianPhone('0555 12 34 56'), '0555123456')
  assert.equal(normalizeAlgerianPhone('+213 661-23-45-67'), '0661234567')
  assert.equal(normalizeAlgerianPhone('00213770000000'), '0770000000')
  assert.equal(normalizeAlgerianPhone('٠٥٥٥١٢٣٤٥٦'), '0555123456', 'Arabic-Indic digits')
  assert.equal(normalizeAlgerianPhone('555123456'), '0555123456', 'mobile without leading 0')
  assert.equal(normalizeAlgerianPhone('021 23 45 67'), '021234567', 'fixed line')
  assert.equal(normalizeAlgerianPhone('21234567'), null, 'fixed line needs the 0 prefix')
  assert.equal(normalizeAlgerianPhone('0855123456'), null, 'invalid operator digit')
  assert.equal(normalizeAlgerianPhone('055512345'), null, 'too short')
  assert.equal(normalizeAlgerianPhone('05551234567'), null, 'too long')
  assert.equal(normalizeAlgerianPhone(''), null)
  assert.equal(formatAlgerianPhone('0555123456'), '0555 12 34 56')
})

test('text cleaning strips control and bidi characters', () => {
  assert.equal(cleanText('  أحمد‮  بن\u0000علي '), 'أحمد بن علي')
  assert.equal(cleanText('a\r\nb\n\n\n\nc', { multiline: true }), 'a\nb\n\nc')
  assert.equal(cleanText('x'.repeat(300), { max: 10 }).length, 10)
  assert.equal(toLatinDigits('١٢٣'), '123')
})

test('Arabic search normalization', () => {
  assert.equal(normalizeArabic('بدلةٌ أنيقة'), normalizeArabic('بدله انيقه'))
  assert.equal(normalizeArabic('إطلالة'), 'اطلاله')
})

test('money', () => {
  assert.equal(formatAmount(12500), '12 500')
  assert.equal(formatDZD(950), '950 د.ج')
  assert.equal(effectivePrice({ price: 10000, discountPrice: 8000 }), 8000)
  assert.equal(effectivePrice({ price: 10000, discountPrice: 12000 }), 10000, 'a "discount" above price is ignored')
  assert.equal(effectivePrice({ price: 10000, discountPrice: null }), 10000)
})

test('58 wilayas with unique codes', () => {
  assert.equal(WILAYAS.length, 58)
  assert.equal(new Set(WILAYAS.map((w) => w.code)).size, 58)
})

test('customer validation', () => {
  const ok = validateCustomer({ fullName: 'محمد أمين', phone: '0661 00 00 00', wilaya: '16', commune: 'باب الزوار', address: 'حي 5 جويلية، عمارة 12' })
  assert.equal(ok.ok, true)
  assert.equal(ok.value.wilaya.name, 'الجزائر')
  assert.equal(ok.value.phone, '0661000000')

  const bad = validateCustomer({ fullName: 'a', phone: '123', wilaya: '99', commune: '', address: 'x' })
  assert.equal(bad.ok, false)
  assert.deepEqual(Object.keys(bad.errors).sort(), ['address', 'commune', 'fullName', 'phone', 'wilaya'])
})

test('cart line validation merges duplicates and rejects bad input', () => {
  const r = validateLines([
    { productId: 'p1', size: '6', color: 'كحلي', quantity: 1 },
    { productId: 'p1', size: '6', color: 'كحلي', quantity: 2 },
    { productId: 'p1', size: '8', color: 'كحلي', quantity: 1 },
  ])
  assert.equal(r.ok, true)
  assert.equal(r.lines.length, 2, 'same product+size+color merged, other size kept separate')
  assert.equal(r.lines[0].quantity, 3)

  assert.equal(validateLines([]).ok, false)
  assert.equal(validateLines([{ productId: 'drafts.p1', size: '6', quantity: 1 }]).ok, false, 'drafts are never orderable')
  assert.equal(validateLines([{ productId: 'p1', size: '6', quantity: 0 }]).ok, false)
  assert.equal(validateLines([{ productId: 'p1', size: '6', quantity: 1.5 }]).ok, false)
  assert.equal(validateLines([{ productId: 'p1"]{*}', size: '6', quantity: 1 }]).ok, false, 'GROQ-unsafe ids rejected')
  assert.equal(validateLines([{ productId: 'p1', size: '', quantity: 1 }]).ok, false)
})
