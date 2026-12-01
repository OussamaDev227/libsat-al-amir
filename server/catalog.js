// Authoritative catalog reads for the order function. Prices, names, stock and
// availability always come from here — never from the browser.
import { createClient } from '@sanity/client'
import { DEMO_PRODUCTS } from '../shared/demo-catalog.js'
import { serverEnv } from './env.js'

const ORDER_PRODUCTS_QUERY = /* groq */ `
*[_type == "product" && _id in $ids && isActive == true && category->isActive != false]{
  _id, name, sku, price, discountPrice,
  "slug": slug.current,
  "sizes": sizes[]{label, stock},
  "colors": colors[]{name}
}`

let client = null

function getClient(env) {
  if (!client) {
    client = createClient({
      projectId: env.sanityProjectId,
      dataset: env.sanityDataset,
      apiVersion: env.sanityApiVersion,
      useCdn: false, // fresh prices and stock for orders
      perspective: 'published',
      token: env.sanityReadToken || undefined,
    })
  }
  return client
}

export function isDemoCatalog(env = serverEnv()) {
  return !env.sanityProjectId
}

/** Returns a Map(productId -> product) of the active products among `ids`. */
export async function fetchProductsByIds(ids, env = serverEnv()) {
  const unique = [...new Set(ids)]
  if (isDemoCatalog(env)) {
    return new Map(DEMO_PRODUCTS.filter((p) => unique.includes(p._id)).map((p) => [p._id, p]))
  }
  const rows = await getClient(env).fetch(ORDER_PRODUCTS_QUERY, { ids: unique })
  return new Map(rows.map((p) => [p._id, p]))
}

export async function fetchSitemapEntries(env = serverEnv()) {
  if (isDemoCatalog(env)) return { products: [], categories: [], occasions: [] }
  return getClient(env).fetch(/* groq */ `{
    "products": *[_type == "product" && isActive == true && defined(slug.current) && category->isActive != false]{ "slug": slug.current, "updated": _updatedAt },
    "categories": *[_type == "category" && isActive != false && defined(slug.current)]{ "slug": slug.current, "updated": _updatedAt },
    "occasions": *[_type == "occasion" && isActive != false && defined(slug.current)]{ "slug": slug.current, "updated": _updatedAt }
  }`)
}
