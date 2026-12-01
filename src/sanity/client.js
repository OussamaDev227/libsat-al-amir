import { createClient } from '@sanity/client'

export const sanityConfig = {
  projectId: import.meta.env.VITE_SANITY_PROJECT_ID || '',
  dataset: import.meta.env.VITE_SANITY_DATASET || 'production',
  apiVersion: import.meta.env.VITE_SANITY_API_VERSION || '2025-02-19',
}

/** No project id configured -> the storefront runs on the bundled demo catalog. */
export const isDemoMode = !sanityConfig.projectId

// Public, token-less, read-only client. Only PUBLISHED documents of a public
// dataset are visible to it. Never add a token here: anything in src/ ships
// to the browser.
export const sanity = isDemoMode
  ? null
  : createClient({ ...sanityConfig, useCdn: true, perspective: 'published' })
