import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cartReducer, cartSubtotal, initialCart, makeLine, sanitizeStored } from '../src/features/cart/cart-reducer.js'
import { validateCart } from '../src/features/cart/validate-cart.js'
import { ageLabel, allSizeLabels, filterProducts } from '../src/features/products/product-utils.js'
import { DEMO_PRODUCTS } from '../shared/demo-catalog.js'

const suit = DEMO_PRODUCTS.find((p) => p._id === 'demo-p1')
const size = (label) => suit.sizes.find((s) => s.label === label)
const navy = suit.colors[0]

test('cart: same product in different sizes/colors = distinct lines', () => {
  let s = cartReducer(initialCart, { type: 'add', line: makeLine(suit, { size: size('6'), color: navy, quantity: 1 }) })
  s = cartReducer(s, { type: 'add', line: makeLine(suit, { size: size('4'), color: navy, quantity: 1 }) })
  s = cartReducer(s, { type: 'add', line: makeLine(suit, { size: size('4'), color: suit.colors[1], quantity: 1 }) })
  s = cartReducer(s, { type: 'add', line: makeLine(suit, { size: size('4'), color: navy, quantity: 2 }) })
  assert.equal(s.items.length, 3)
  assert.equal(s.items.find((i) => i.size === '4' && i.color === navy.name).quantity, 3)
})

test('cart: quantity is capped by size stock', () => {
  let s = cartReducer(initialCart, { type: 'add', line: makeLine(suit, { size: size('6'), color: navy, quantity: 5 }) })
  assert.equal(s.items[0].quantity, 2, 'size 6 has 2 in stock')
  s = cartReducer(s, { type: 'setQuantity', key: s.items[0].key, quantity: 0 })
  assert.equal(s.items[0].quantity, 1, 'never below 1')
  assert.equal(cartSubtotal(s.items), 14500)
  s = cartReducer(s, { type: 'remove', key: s.items[0].key })
  assert.equal(s.items.length, 0)
})

test('cart: corrupted localStorage is sanitized', () => {
  assert.deepEqual(sanitizeStored(null), initialCart)
  assert.deepEqual(sanitizeStored({ items: 'x' }), initialCart)
  const s = sanitizeStored({ items: [{ productId: 'p', size: '6', name: 'n', quantity: 999, unitPrice: '100', stock: 3 }, { foo: 1 }] })
  assert.equal(s.items.length, 1)
  assert.equal(s.items[0].quantity, 3)
  assert.equal(s.items[0].unitPrice, 100)
})

test('cart validation against fresh catalog', () => {
  const line = makeLine(suit, { size: size('6'), color: navy, quantity: 2 })
  const soldOut = { ...suit, sizes: suit.sizes.map((x) => (x.label === '6' ? { ...x, stock: 0 } : x)) }
  assert.equal(validateCart([line], [soldOut]).ok, false)
  assert.equal(validateCart([line], []).issues.get(line.key).level, 'block')
  const cheaper = { ...suit, discountPrice: 12000 }
  const r = validateCart([line], [cheaper])
  assert.equal(r.ok, true)
  assert.equal(r.issues.get(line.key).level, 'info')
  assert.equal(r.updates.get(line.key).unitPrice, 12000)
})

test('catalog filtering', () => {
  assert.equal(filterProducts(DEMO_PRODUCTS, { category: 'suits' }).length, 2)
  assert.ok(filterProducts(DEMO_PRODUCTS, { q: 'بدله' }).length >= 2, 'ta marbuta-insensitive search')
  assert.ok(filterProducts(DEMO_PRODUCTS, { q: 'LA-SU-101' }).some((p) => p._id === 'demo-p1'), 'search by SKU')
  const inSize8 = filterProducts(DEMO_PRODUCTS, { size: '8' })
  assert.ok(!inSize8.some((p) => p._id === 'demo-p1'), 'size 8 of demo-p1 is sold out')
  assert.ok(filterProducts(DEMO_PRODUCTS, { inStock: true }).every((p) => p._id !== 'demo-p6'))
  const asc = filterProducts(DEMO_PRODUCTS, { sort: 'price-asc', inStock: true })
  assert.ok(asc.every((p, i) => i === 0 || (p.discountPrice || p.price) >= (asc[i - 1].discountPrice || asc[i - 1].price)))
  assert.ok(filterProducts(DEMO_PRODUCTS, { min: 15000 }).every((p) => (p.discountPrice || p.price) >= 15000))
  assert.equal(filterProducts(DEMO_PRODUCTS).at(-1)._id, 'demo-p6', 'sold-out pieces last')
  assert.deepEqual(allSizeLabels(DEMO_PRODUCTS), ['2', '3', '4', '6', '8', '10', '12'])
})

test('age labels', () => {
  assert.equal(ageLabel({ from: 2, to: 12 }), 'من سنتين إلى 12 سنة')
  assert.equal(ageLabel({ from: 4, to: 8 }), 'من 4 سنوات إلى 8 سنوات')
  assert.equal(ageLabel(null), '')
})
