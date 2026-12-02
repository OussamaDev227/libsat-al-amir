// Server-side Sanity client shared by the order function and the sitemap.
// useCdn:false — orders must see the latest PUBLISHED prices, stock and
// delivery settings, never a cached copy. Drafts are never visible.
import { createClient } from '@sanity/client'

let client = null
let clientKey = ''

export function sanityServerClient(env) {
  const key = `${env.sanityProjectId}/${env.sanityDataset}/${env.sanityApiVersion}/${env.sanityReadToken ? 't' : ''}`
  if (!client || key !== clientKey) {
    client = createClient({
      projectId: env.sanityProjectId,
      dataset: env.sanityDataset,
      apiVersion: env.sanityApiVersion,
      useCdn: false,
      perspective: 'published',
      token: env.sanityReadToken || undefined,
    })
    clientKey = key
  }
  return client
}
