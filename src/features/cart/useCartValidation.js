import { useEffect, useMemo } from 'react'
import { useCart } from './CartContext.jsx'
import { useProductsByIds } from '../products/hooks.js'
import { validateCart } from './validate-cart.js'

/** Re-checks the cart against the live catalog and syncs prices/stock. */
export function useCartValidation() {
  const { items, refresh } = useCart()
  const ids = items.map((i) => i.productId)
  const { data, loading, error, refetch } = useProductsByIds(ids)

  const result = useMemo(() => (data ? validateCart(items, data) : null), [items, data])

  useEffect(() => {
    if (!result) return
    const changed = [...result.updates].some(([key, u]) => {
      const line = items.find((i) => i.key === key)
      return line && (line.unitPrice !== u.unitPrice || line.stock !== u.stock || line.name !== u.name)
    })
    if (changed) refresh(result.updates)
  }, [result, items, refresh])

  return {
    checking: items.length > 0 && loading,
    error,
    issues: result?.issues || new Map(),
    ok: items.length > 0 && !!result?.ok && !error,
    recheck: refetch,
  }
}
