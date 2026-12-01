// Generates studio/seed/starter.ndjson: starter CATEGORIES, OCCASIONS and
// SETTINGS for a fresh Sanity dataset. Demo products and demo size-chart
// numbers are intentionally NOT included — the merchant enters real ones.
//   node scripts/make-seed.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEMO_CATEGORIES, DEMO_OCCASIONS, DEMO_SETTINGS } from '../shared/demo-catalog.js'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const out = path.join(root, 'studio', 'seed', 'starter.ndjson')
fs.mkdirSync(path.dirname(out), { recursive: true })

const slug = (current) => ({ _type: 'slug', current })
const docs = [
  ...DEMO_CATEGORIES.map((c) => ({
    _id: `category-${c.slug}`,
    _type: 'category',
    name: c.name,
    slug: slug(c.slug),
    description: c.description,
    displayOrder: c.displayOrder * 10,
    isActive: true,
  })),
  ...DEMO_OCCASIONS.map((o) => ({
    _id: `occasion-${o.slug}`,
    _type: 'occasion',
    name: o.name,
    slug: slug(o.slug),
    description: o.description,
    displayOrder: o.displayOrder * 10,
    isActive: true,
  })),
  {
    _id: 'siteSettings',
    _type: 'siteSettings',
    introTitle: DEMO_SETTINGS.introTitle,
    introText: DEMO_SETTINGS.introText,
    assurances: DEMO_SETTINGS.assurances.map(({ _key, title, text }) => ({ _key, _type: 'assurance', title, text })),
    deliveryNote: DEMO_SETTINGS.deliveryNote,
    sizeGuideNote: 'إذا كان الطفل بين مقاسين فاختاروا الأكبر.',
  },
]
fs.writeFileSync(out, docs.map((d) => JSON.stringify(d)).join('\n') + '\n')
console.log(`wrote ${docs.length} documents to ${path.relative(root, out)}`)
