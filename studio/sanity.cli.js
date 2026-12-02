import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineCliConfig } from 'sanity/cli'

// The delivery tools reuse the storefront's rules from ../shared (wilaya list,
// price validation, bulk-change maths) so Studio, checkout and the order
// function can never disagree. Let Vite serve files from the repo root.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'your-project-id',
    dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  },
  // `npm run deploy` publishes the Studio to https://<studioHost>.sanity.studio
  // (only invited Sanity project members can sign in).
  studioHost: process.env.SANITY_STUDIO_HOST || undefined,
  deployment: { autoUpdates: true },
  vite: (config) => ({
    ...config,
    server: { ...config.server, fs: { ...config.server?.fs, allow: [...(config.server?.fs?.allow || []), repoRoot] } },
  }),
})
