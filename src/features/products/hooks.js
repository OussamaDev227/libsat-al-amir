import { useQuery } from '../../hooks/useQuery.js'
import { fetchCatalog, fetchProduct, fetchProductsByIds, fetchSettings } from './catalog-api.js'

export const useCatalog = () => useQuery('catalog', fetchCatalog)
export const useSettings = () => useQuery('settings', fetchSettings)
export const useProduct = (slug) => useQuery(slug ? `product:${slug}` : null, () => fetchProduct(slug))

export function useProductsByIds(ids) {
  const sorted = [...new Set(ids)].sort()
  const key = sorted.length ? `ids:${sorted.join(',')}` : null
  return useQuery(key, () => fetchProductsByIds(sorted), { enabled: sorted.length > 0 })
}
