// Sends the order to the Vercel function. Only ids, sizes, colors and
// quantities are sent: the server re-reads prices and stock from Sanity.

export function newSubmissionId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Returns { ok:true, orderNumber, total, lines } or
 * { ok:false, status, error, fields?, problems?, code? } — never throws.
 */
export async function submitOrder({ customer, items, submissionId, startedAt, website }) {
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
  }
}
