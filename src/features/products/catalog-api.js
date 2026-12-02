// Catalog data access. Pages never talk to Sanity directly; they go through
// these functions, which fall back to the demo catalog in demo mode.
import { sanity, isDemoMode } from '../../sanity/client.js'
import { CATALOG_QUERY, PRODUCT_QUERY, PRODUCTS_BY_IDS_QUERY, SETTINGS_QUERY } from '../../sanity/queries.js'
import { DEMO_CATEGORIES, DEMO_OCCASIONS, DEMO_PRODUCTS, DEMO_SETTINGS } from '../../../shared/demo-catalog.js'

// Defaults used when the merchant hasn't filled a settings field yet.
// Everything here is true of how the store works (COD + phone confirmation).
export const DEFAULT_SETTINGS = {
  heroImage: null,
  heroCaption: '',
  heroProduct: null,
  introTitle: 'خيّاط صغير في كل قطعة',
  introText:
    'بدلات وأطقم رسمية للأولاد، بقصّات تُحترم فيها التفاصيل كما في بدلات الكبار. نتصل بكم بعد كل طلب لتأكيد المقاس والعنوان قبل الشحن.',
  assurances: [
    { _key: 'd1', title: 'الدفع عند الاستلام', text: 'لا تدفعون شيئاً قبل أن تصلكم القطعة.' },
    { _key: 'd2', title: 'تأكيد هاتفي', text: 'نتصل بكم بعد كل طلب لتأكيد المقاس والعنوان.' },
  ],
  deliveryNote: 'تُحسب حسب الولاية وطريقة التوصيل عند إتمام الطلب.',
  sizeGuide: [],
  sizeGuideNote: '',
}

const withCounts = (items, products, field) =>
  items.map((t) => ({
    ...t,
    count: products.filter((p) => (field === 'category' ? p.category?._id === t._id : p.occasions?.some((o) => o._id === t._id))).length,
  }))

function withoutEmpty(obj) {
  return Object.fromEntries(Object.entries(obj || {}).filter(([, v]) => v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)))
}

export async function fetchCatalog() {
  if (isDemoMode) {
    const products = [...DEMO_PRODUCTS].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    return {
      products,
      categories: withCounts(DEMO_CATEGORIES, products, 'category'),
      occasions: withCounts(DEMO_OCCASIONS, products, 'occasion'),
    }
  }
  const data = await sanity.fetch(CATALOG_QUERY)
  return { products: data.products || [], categories: data.categories || [], occasions: data.occasions || [] }
}

export async function fetchProduct(slug) {
  if (isDemoMode) return DEMO_PRODUCTS.find((p) => p.slug === slug) || null
  return sanity.fetch(PRODUCT_QUERY, { slug })
}

export async function fetchProductsByIds(ids) {
  if (!ids.length) return []
  if (isDemoMode) return DEMO_PRODUCTS.filter((p) => ids.includes(p._id))
  return sanity.fetch(PRODUCTS_BY_IDS_QUERY, { ids })
}

export async function fetchSettings() {
  if (isDemoMode) return { ...DEFAULT_SETTINGS, ...DEMO_SETTINGS }
  const s = await sanity.fetch(SETTINGS_QUERY)
  return { ...DEFAULT_SETTINGS, ...withoutEmpty(s) }
}
