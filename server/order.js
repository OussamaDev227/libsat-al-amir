// Order pricing and the Telegram message. Pure functions, unit-tested.
import { randomInt } from 'node:crypto'
import { effectivePrice, formatAmount } from '../shared/money.js'
import { formatAlgerianPhone } from '../shared/phone.js'
import { METHODS } from '../shared/delivery.js'
import { findWilaya, formatWilayaCode } from '../shared/wilayas.js'

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ' // no 0/O/1/I confusion on the phone

/**
 * Without an order database there is no global counter, so numbers are
 * date + random suffix: ORD-261201-7K3Q (easy to read out on the phone).
 */
export function createOrderNumber(date = new Date()) {
  const ymd = date.toISOString().slice(2, 10).replace(/-/g, '')
  let suffix = ''
  for (let i = 0; i < 4; i++) suffix += ALPHABET[randomInt(ALPHABET.length)]
  return `ORD-${ymd}-${suffix}`
}

/**
 * Re-prices the requested lines against the catalog.
 * Returns { ok, lines, total } (total = products only, before delivery) or { ok:false, error, problems }.
 */
export function priceOrder(requested, catalog) {
  const lines = []
  const problems = []
  for (const req of requested) {
    const product = catalog.get(req.productId)
    if (!product) {
      problems.push({ productId: req.productId, reason: 'unavailable', message: 'منتج لم يعد متوفراً في المتجر.' })
      continue
    }
    const size = (product.sizes || []).find((s) => String(s.label).trim() === req.size)
    if (!size) {
      problems.push({ productId: req.productId, reason: 'size', message: `المقاس ${req.size} غير موجود في "${product.name}".` })
      continue
    }
    const colors = (product.colors || []).map((c) => c.name)
    if (colors.length > 0 && !colors.includes(req.color)) {
      problems.push({ productId: req.productId, reason: 'color', message: `اختر لوناً متوفراً لـ "${product.name}".` })
      continue
    }
    const stock = Number(size.stock) || 0
    if (stock < req.quantity) {
      problems.push({
        productId: req.productId,
        size: req.size,
        reason: 'stock',
        available: stock,
        message:
          stock === 0
            ? `المقاس ${req.size} من "${product.name}" نفد.`
            : `المتوفر من "${product.name}" مقاس ${req.size}: ${stock} فقط.`,
      })
      continue
    }
    const unitPrice = effectivePrice(product)
    lines.push({
      productId: product._id,
      name: product.name,
      sku: product.sku || '',
      size: req.size,
      color: colors.length > 0 ? req.color : null,
      quantity: req.quantity,
      unitPrice,
      lineTotal: unitPrice * req.quantity,
    })
  }
  if (problems.length) return { ok: false, error: problems[0].message, problems }
  const total = lines.reduce((n, l) => n + l.lineTotal, 0)
  return { ok: true, lines, total }
}

const dzd = (n) => `${formatAmount(n)} دج`

/**
 * Builds the plain-text Telegram notification in the merchant's format.
 * Every value comes from server-validated data: the customer as normalized by
 * validateCustomer, lines re-priced from the catalog, and the delivery fee
 * from the published delivery settings.
 */
export function buildOrderMessage({ orderNumber, customer, delivery, lines, subtotal, total, demo = false }) {
  const w = customer.wilaya
  const parent = w.parent ? findWilaya(w.parent) : null
  const out = []
  if (demo) out.push('🧪 طلب تجريبي (كتالوج العرض، ليس منتجاً حقيقياً)', '')
  out.push('👑 لبسة الأمير – طلب جديد', '')
  out.push(`رقم الطلب: #${orderNumber}`, '')
  out.push('معلومات الزبون:')
  out.push(`الاسم: ${customer.fullName}`)
  out.push(`الهاتف: ${formatAlgerianPhone(customer.phone)}`)
  out.push(`الولاية: ${w.name}`)
  out.push(`رمز الولاية: ${formatWilayaCode(w.code)}`)
  if (parent) out.push(`(ولاية جديدة، كانت تابعة لولاية ${formatWilayaCode(parent.code)} - ${parent.name})`)
  out.push(`البلدية: ${customer.commune.name}`)
  out.push(`العنوان: ${customer.address}`, '')
  out.push('معلومات التوصيل:')
  out.push(`طريقة التوصيل: ${METHODS[delivery.method].short}`)
  out.push(`سعر التوصيل: ${dzd(delivery.price)}`, '')
  out.push('تفاصيل المنتجات:')
  for (const l of lines) {
    out.push(`- ${l.name}${l.sku ? ` (${l.sku})` : ''}`)
    out.push(`  المقاس: ${l.size}`)
    if (l.color) out.push(`  اللون: ${l.color}`)
    out.push(`  الكمية: ${l.quantity}`)
    out.push(`  السعر: ${dzd(l.unitPrice)}${l.quantity > 1 ? ` × ${l.quantity} = ${dzd(l.lineTotal)}` : ''}`)
  }
  out.push('')
  out.push('ملخص الحساب:')
  out.push(`مجموع المنتجات: ${dzd(subtotal)}`)
  out.push(`التوصيل: ${dzd(delivery.price)}`)
  out.push(`المجموع النهائي: ${dzd(total)}`, '')
  out.push('طريقة الدفع: الدفع عند الاستلام', '')
  out.push(`ملاحظات إضافية: ${customer.notes || 'لا توجد'}`, '')
  out.push('⚠️ المخزون غير محجوز تلقائياً. تأكد من توفر القطع قبل تأكيد الطلب مع الزبون.')
  return out.join('\n')
}
