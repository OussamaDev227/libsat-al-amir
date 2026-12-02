// Sends the order to the Vercel function. Only ids, sizes, colors, quantities,
// the destination and the delivery METHOD are sent. The server re-reads product
// prices, stock and the delivery fee from Sanity.
//
// `delivery.fee` and `expected.subtotal` are what the customer SAW. The server
// does not use them to price the order: it only compares them with its own
// calculation and refuses (code "price_changed") to charge anything different
// without the customer's confirmation.

export function newSubmissionId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Returns { ok:true, orderNumber, subtotal, deliveryFee, total, delivery, destination, lines } or
 * { ok:false, status, error, code?, fields?, problems?, quote?, shown?, methods? }. Never throws.
 */
export async function submitOrder({ customer, delivery, expectedSubtotal, items, submissionId, startedAt, website }) {
  let res
  try {
    res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        submissionId,
        startedAt,
        website,
        customer,
        delivery,
        expected: { subtotal: expectedSubtotal },
        items: items.map((i) => ({ productId: i.productId, size: i.size, color: i.color, quantity: i.quantity })),
      }),
    })
  } catch {
    return {
      ok: false,
      status: 0,
      code: 'network',
      error: 'انقطع الاتصال قبل وصول الرد. تحقّق من الإنترنت ثم أعد الإرسال، ولن يتكرر طلبك إن كان قد وصل.',
    }
  }
  const data = await res.json().catch(() => null)
  if (res.ok && data?.ok) return data
  return {
    ok: false,
    status: res.status,
    error: data?.error || 'تعذّر إرسال الطلب. لم يُسجَّل أي طلب، أعد المحاولة.',
    fields: data?.fields,
    problems: data?.problems,
    code: data?.code,
    quote: data?.quote,
    shown: data?.shown,
    methods: data?.methods,
  }
}
