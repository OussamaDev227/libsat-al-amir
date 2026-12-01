// Compares cart lines with fresh catalog data before checkout.
import { effectivePrice } from '../../../shared/money.js'

/**
 * Returns { issues: Map(key -> {level, message}), updates: Map(key -> partial line), ok }
 *  level "block": the line cannot be ordered as is (removed, sold out, too many)
 *  level "info" : something changed but ordering is fine (new price)
 */
export function validateCart(items, freshProducts) {
  const byId = new Map(freshProducts.map((p) => [p._id, p]))
  const issues = new Map()
  const updates = new Map()

  for (const line of items) {
    const p = byId.get(line.productId)
    if (!p) {
      issues.set(line.key, { level: 'block', message: 'لم تعد هذه القطعة متوفرة في المتجر. احذفها لمتابعة الطلب.' })
      continue
    }
    const size = (p.sizes || []).find((s) => String(s.label).trim() === line.size)
    const stock = Number(size?.stock) || 0
    const colorOk = !(p.colors || []).length || (p.colors || []).some((c) => c.name === line.color)
    const price = effectivePrice(p)
    updates.set(line.key, { name: p.name, unitPrice: price, listPrice: Number(p.price) || 0, stock, image: p.mainImage || line.image, slug: p.slug })

    if (!size) issues.set(line.key, { level: 'block', message: `المقاس ${line.size} لم يعد متوفراً لهذه القطعة.` })
    else if (!colorOk) issues.set(line.key, { level: 'block', message: 'اللون المختار لم يعد متوفراً.' })
    else if (stock === 0) issues.set(line.key, { level: 'block', message: `نفد المقاس ${line.size}. احذف القطعة أو اختر مقاساً آخر.` })
    else if (line.quantity > stock) issues.set(line.key, { level: 'block', message: `المتوفر من هذا المقاس ${stock} فقط. خفّض الكمية.` })
    else if (price !== line.unitPrice) issues.set(line.key, { level: 'info', message: 'تم تحديث السعر حسب المتجر.' })
  }
  const ok = ![...issues.values()].some((i) => i.level === 'block')
  return { issues, updates, ok }
}
