/** wa.me link with a prefilled message. `number` in international format, digits only. */
export function whatsappLink(number, text = '') {
  const digits = String(number || '').replace(/\D/g, '')
  if (!digits) return null
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}
