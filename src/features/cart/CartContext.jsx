import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { cartCount, cartReducer, cartSubtotal, initialCart, sanitizeStored } from './cart-reducer.js'

const STORAGE_KEY = 'libsat-al-amir:cart:v1'
const CartContext = createContext(null)

function readStored() {
  try {
    return sanitizeStored(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'))
  } catch {
    return initialCart
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, readStored)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [lastAdded, setLastAdded] = useState(null)
  const skipWrite = useRef(false)

  // Persist on change.
  useEffect(() => {
    if (skipWrite.current) {
      skipWrite.current = false
      return
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* storage full or blocked: cart still works for this visit */
    }
  }, [state])

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY) return
      try {
        skipWrite.current = true
        dispatch({ type: 'hydrate', state: JSON.parse(e.newValue || 'null') })
      } catch {
        /* ignore malformed */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = useCallback((line) => {
    dispatch({ type: 'add', line })
    setLastAdded(line.key)
    setDrawerOpen(true)
  }, [])

  const value = useMemo(
    () => ({
      items: state.items,
      count: cartCount(state.items),
      subtotal: cartSubtotal(state.items),
      add,
      setQuantity: (key, quantity) => dispatch({ type: 'setQuantity', key, quantity }),
      remove: (key) => dispatch({ type: 'remove', key }),
      refresh: (updates) => dispatch({ type: 'refresh', updates }),
      clear: () => dispatch({ type: 'clear' }),
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      lastAdded,
    }),
    [state.items, add, drawerOpen, lastAdded],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
