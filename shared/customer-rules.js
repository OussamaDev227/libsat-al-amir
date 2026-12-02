// Customer + destination rules shared by the checkout form (instant feedback)
// and the /api/orders function (authoritative validation). Kept out of
// order-rules.js because it loads the commune dataset, which must not end up
// in the main storefront bundle (the cart imports order-rules.js).
import { cleanText, toLatinDigits } from './text.js'
import { normalizeAlgerianPhone } from './phone.js'
import { findWilaya } from './wilayas.js'
import { findCommune } from './communes.js'
import { LIMITS } from './order-rules.js'

/**
 * input.wilaya   — wilaya code ("31")
 * input.commune  — ONS commune code ("3101"); must belong to that wilaya
 */
export function validateCustomer(input = {}) {
  const errors = {}
  const wilaya = findWilaya(toLatinDigits(input.wilaya))
  const value = {
    fullName: cleanText(input.fullName, { max: LIMITS.name[1] }),
    phone: normalizeAlgerianPhone(input.phone),
    wilaya,
    commune: wilaya ? findCommune(wilaya.code, toLatinDigits(input.commune)) : null,
    address: cleanText(input.address, { max: LIMITS.address[1] }),
    notes: cleanText(input.notes, { max: LIMITS.notes, multiline: true }),
  }

  if (value.fullName.length < LIMITS.name[0]) errors.fullName = 'اكتب الاسم الكامل (3 أحرف على الأقل).'
  else if (!/\p{L}/u.test(value.fullName)) errors.fullName = 'الاسم يجب أن يحتوي على حروف.'

  if (!String(input.phone ?? '').trim()) errors.phone = 'رقم الهاتف مطلوب لتأكيد الطلب.'
  else if (!value.phone) errors.phone = 'رقم غير صالح. مثال: 0555 12 34 56'

  if (!value.wilaya) errors.wilaya = 'اختر الولاية.'
  if (!value.commune) {
    errors.commune = !value.wilaya
      ? 'اختر الولاية أولاً ثم البلدية.'
      : String(input.commune ?? '').trim()
        ? 'هذه البلدية لا تتبع الولاية المختارة. اختر البلدية من القائمة.'
        : 'اختر البلدية.'
  }
  if (value.address.length < LIMITS.address[0]) errors.address = 'اكتب العنوان بالتفصيل: الحي، الشارع، رقم المنزل.'

  return { value, errors, ok: Object.keys(errors).length === 0 }
}
