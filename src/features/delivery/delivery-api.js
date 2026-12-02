// Published delivery settings for checkout. Loaded only on the checkout page
// (not on every page), and re-fetched every time checkout opens.
//
// It uses the live API (useCdn:false) rather than the CDN, so a price the
// merchant just published shows immediately. It is one small request per
// checkout visit. The order function re-reads the settings anyway and never
// trusts what the browser displayed.
import { useQuery } from '../../hooks/useQuery.js'
import { isDemoMode, sanity } from '../../sanity/client.js'
import { DELIVERY_QUERY, normalizeConfig } from '../../../shared/delivery.js'
import { DEMO_DELIVERY } from '../../../shared/demo-delivery.js'

let live = null

export async function fetchDeliveryConfig() {
  if (isDemoMode) return normalizeConfig(DEMO_DELIVERY)
  live ??= sanity.withConfig({ useCdn: false })
  return normalizeConfig(await live.fetch(DELIVERY_QUERY))
}

export const useDeliveryConfig = () => useQuery('delivery', fetchDeliveryConfig)
