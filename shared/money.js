/** Formats an integer amount of Algerian dinars: 12500 -> "12 500" (narrow no-break space). */
export function formatAmount(value) {
  const n = Math.round(Number(value) || 0)
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

/** "12 500 د.ج" for the storefront */
export function formatDZD(value) {
  return `${formatAmount(value)} د.ج`
}

/** Effective selling price: the discount price when it is a real reduction. */
export function effectivePrice(product) {
  const price = Number(product?.price) || 0
  const discount = Number(product?.discountPrice)
  return discount > 0 && discount < price ? discount : price
}

export function hasDiscount(product) {
  return effectivePrice(product) < (Number(product?.price) || 0)
}
