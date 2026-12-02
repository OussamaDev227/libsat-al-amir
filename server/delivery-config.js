// Authoritative delivery configuration for the order function.
//
// Read on EVERY order from Sanity's live API (no CDN, no in-memory cache), so a
// price the merchant just published is the price that gets charged, and a price
// the browser sends is never trusted.
//
// Courier integrations (Yalidine, ZR Express…) are NOT implemented. Prices are
// entered manually by the merchant. To plug a courier in later, write another
// loader that returns the same normalized shape ({ rates: Map(code → row) }),
// e.g. from the courier's rate API, and select it here. Checkout, validation
// and the Telegram message only depend on that shape (see shared/delivery.js).
import { DEMO_DELIVERY } from '../shared/demo-delivery.js'
import { DELIVERY_QUERY, normalizeConfig } from '../shared/delivery.js'
import { isDemoCatalog } from './catalog.js'
import { serverEnv } from './env.js'
import { sanityServerClient } from './sanity.js'

export async function fetchDeliveryConfig(env = serverEnv()) {
  if (isDemoCatalog(env)) return normalizeConfig(DEMO_DELIVERY)
  const doc = await sanityServerClient(env).fetch(DELIVERY_QUERY)
  // No published document yet → every destination is unavailable.
  return normalizeConfig(doc)
}
