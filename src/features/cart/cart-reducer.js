// Cart state as a pure reducer (unit-tested). A line is identified by
// product + size + color, so two sizes of the same suit are two lines.
import { lineKey, LIMITS } from '../../../shared/order-rules.js'
import { effectivePrice } from '../../../shared/money.js'

export const initialCart = { items: [] }

const clampQty = (qty, stock) => {
  const cap = Math.min(LIMITS.maxQtyPerLine, stock > 0 ? stock : LIMITS.maxQtyPerLine)
  return Math.max(1, Math.min(cap, Math.floor(Number(qty) || 1)))
}

/** Builds a cart line from a product + the shopper's choices. */
export function makeLine(product, { size, color, quantity = 1 }) {
  return {
    key: lineKey({ productId: product._id, size: size.label, color: color?.name }),
    productId: product._id,
    slug: product.slug,
    name: product.name,
    sku: product.sku || '',
    image: product.mainImage || null,
    unitPrice: effectivePrice(product),
    listPrice: Number(product.price) || 0,
    size: String(size.label).trim(),
    age: size.age || '',
    color: color?.name || null,
    colorHex: color?.hex || null,
    stock: Number(size.stock) || 0,
    quantity,
  }
}

export function cartReducer(state, action) {
  switch (action.type) {
    case 'add': {
      const line = action.line
      const existing = state.items.find((i) => i.key === line.key)
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.key === line.key ? { ...i, ...line, quantity: clampQty(i.quantity + line.quantity, line.stock) } : i,
          ),
        }
      }
      return { items: [...state.items, { ...line, quantity: clampQty(line.quantity, line.stock) }] }
    }
    case 'setQuantity':
      return {
        items: state.items.map((i) => (i.key === action.key ? { ...i, quantity: clampQty(action.quantity, i.stock) } : i)),
      }
    case 'remove':
      return { items: state.items.filter((i) => i.key !== action.key) }
    case 'refresh': {
      // Apply fresh catalog data: current price, name, image and stock.
      const fresh = action.updates // Map(key -> partial line)
      return { items: state.items.map((i) => (fresh.has(i.key) ? { ...i, ...fresh.get(i.key) } : i)) }
    }
    case 'clear':
      return initialCart
    case 'hydrate':
      return sanitizeStored(action.state)
    default:
      return state
  }
}

/** Defensive parsing of whatever was in localStorage. */
export function sanitizeStored(raw) {
  if (!raw || !Array.isArray(raw.items)) return initialCart
  const items = raw.items
    .filter((i) => i && typeof i.productId === 'string' && typeof i.size === 'string' && typeof i.name === 'string')
    .map((i) => ({
      ...i,
      key: lineKey({ productId: i.productId, size: i.size, color: i.color }),
      quantity: clampQty(i.quantity, Number(i.stock) || 0),
      unitPrice: Number(i.unitPrice) || 0,
    }))
    .slice(0, LIMITS.maxLines)
  return { items }
}

export const cartCount = (items) => items.reduce((n, i) => n + i.quantity, 0)
export const cartSubtotal = (items) => items.reduce((n, i) => n + i.unitPrice * i.quantity, 0)
