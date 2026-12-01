import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Price from '../components/Price.jsx'
import Sheet from '../components/Sheet.jsx'
import { ColorPicker, LoadError, QuantityStepper } from '../components/Controls.jsx'
import { useCart } from '../features/cart/CartContext.jsx'
import { makeLine } from '../features/cart/cart-reducer.js'
import ProductGallery from '../features/products/ProductGallery.jsx'
import SizeTape from '../features/products/SizeTape.jsx'
import SizeGuideTable from '../features/products/SizeGuideTable.jsx'
import { ProductGrid } from '../features/products/ProductCard.jsx'
import { useCatalog, useProduct, useSettings } from '../features/products/hooks.js'
import { ageLabel, isInStock } from '../features/products/product-utils.js'
import { effectivePrice } from '../../shared/money.js'
import { LIMITS } from '../../shared/order-rules.js'
import { imageUrl } from '../sanity/image.js'
import { whatsappLink } from '../lib/contact.js'
import { SITE_URL, useSeo } from '../hooks/useSeo.js'
import NotFoundPage from './NotFoundPage.jsx'

function productJsonLd(p, url) {
  const inStock = isInStock(p)
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    sku: p.sku,
    description: p.seoDescription || p.description,
    image: imageUrl(p.mainImage, 1200, 1500) || undefined,
    category: p.category?.name,
    brand: { '@type': 'Brand', name: 'لبسة الأمير' },
    audience: { '@type': 'PeopleAudience', suggestedGender: 'male', suggestedMinAge: p.ageRange?.from, suggestedMaxAge: p.ageRange?.to },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'DZD',
      price: effectivePrice(p),
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  }
}

export default function ProductPage() {
  const { slug } = useParams()
  const { data: product, loading, error, refetch } = useProduct(slug)
  const { data: catalog } = useCatalog()
  const { data: settings } = useSettings()
  const { add } = useCart()

  const [size, setSize] = useState(null)
  const [color, setColor] = useState(null)
  const [qty, setQty] = useState(1)
  const [showErrors, setShowErrors] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)

  // Reset choices when navigating to another product
  const [seenSlug, setSeenSlug] = useState(slug)
  if (seenSlug !== slug) {
    setSeenSlug(slug)
    setSize(null)
    setColor(null)
    setQty(1)
    setShowErrors(false)
  }

  const p = product
  const path = `/product/${slug}`
  const jsonLd = useMemo(() => (p ? productJsonLd(p, (SITE_URL || window.location.origin) + path) : null), [p, path])
  useSeo({
    title: p?.name,
    description: p ? p.seoDescription || p.description : undefined,
    image: p ? imageUrl(p.mainImage) : undefined,
    path,
    type: 'product',
    jsonLd,
  })

  if (error) return <div className="container-x py-20"><LoadError onRetry={refetch} message="تعذّر تحميل القطعة. أعد المحاولة." /></div>
  if (loading) return <ProductSkeleton />
  if (!p) return <NotFoundPage message="هذه القطعة غير موجودة أو لم تعد معروضة." />

  const colors = p.colors || []
  const sizes = p.sizes || []
  const selectedSize = sizes.find((s) => s.label === size)
  const selectedColor = colors.find((c) => c.name === color) || (colors.length === 1 ? colors[0] : null)
  const needsColor = colors.length > 1 && !selectedColor
  const soldOut = !isInStock(p)
  const maxQty = Math.min(LIMITS.maxQtyPerLine, selectedSize?.stock || LIMITS.maxQtyPerLine)
  const images = [p.mainImage, ...(p.images || [])].filter(Boolean)
  const related = (catalog?.products || []).filter((x) => x.category?._id === p.category?._id && x._id !== p._id).slice(0, 4)
  const wa = whatsappLink(settings?.whatsapp, `السلام عليكم، أسأل عن "${p.name}" (${p.sku}). عمر الطفل: … وطوله: … سم`)

  const onAdd = (e) => {
    e.preventDefault()
    if (!selectedSize || needsColor) {
      setShowErrors(true)
      return
    }
    add(makeLine(p, { size: selectedSize, color: selectedColor, quantity: Math.min(qty, maxQty) }))
    setQty(1)
  }

  return (
    <div className="pb-24">
      <div className="container-x pt-6 lg:pt-10">
        <nav aria-label="مسار التصفح" className="mb-6 text-sm text-stone">
          <Link to="/" className="hover:text-ink">الرئيسية</Link>
          <span className="mx-2" aria-hidden="true">/</span>
          {p.category ? <Link to={`/shop/category/${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link> : <Link to="/shop">المتجر</Link>}
        </nav>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <ProductGallery images={images} name={p.name} />
          </div>

          <form onSubmit={onAdd} className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start" noValidate>
            <h1 className="font-display text-3xl">{p.name}</h1>
            <p className="mt-1 text-sm text-stone">
              المرجع: <span className="num" dir="ltr">{p.sku}</span>
            </p>
            <Price product={p} size="lg" className="mt-5" />
            {p.ageRange && <p className="mt-1 text-stone">الفئة العمرية: {ageLabel(p.ageRange)}</p>}

            {colors.length > 0 && (
              <div className="mt-8">
                <p className="mb-3 text-sm font-medium">
                  اللون{selectedColor ? `: ${selectedColor.name}` : ''}
                </p>
                {colors.length > 1 ? (
                  <ColorPicker colors={colors} value={color} onChange={setColor} invalid={showErrors && needsColor} />
                ) : (
                  <p className="flex items-center gap-2 text-sm">
                    {colors[0].hex && <span className="size-4 rounded-full border border-ink/20" style={{ background: colors[0].hex }} aria-hidden="true" />}
                    {colors[0].name}
                  </p>
                )}
                {showErrors && needsColor && <p className="field-error">اختر اللون.</p>}
              </div>
            )}

            <div className="mt-8">
              <div className="mb-3 flex items-baseline justify-between">
                <p className="text-sm font-medium">
                  المقاس{selectedSize ? `: ${selectedSize.label}${selectedSize.age ? `، ${selectedSize.age}` : ''}${selectedSize.heightCm ? `، طول ${selectedSize.heightCm} سم تقريباً` : ''}` : ''}
                </p>
                <button type="button" onClick={() => setGuideOpen(true)} className="link inline-flex items-center gap-1.5 text-sm">
                  <Icon name="ruler" size={18} /> دليل المقاسات
                </button>
              </div>
              {sizes.length > 0 ? (
                <SizeTape sizes={sizes} value={size} onChange={(v) => { setSize(v); setQty(1) }} invalid={showErrors && !selectedSize} />
              ) : (
                <p className="text-stone">لا توجد مقاسات مسجّلة لهذه القطعة.</p>
              )}
              <p className="mt-2 min-h-6 text-sm" aria-live="polite">
                {showErrors && !selectedSize ? (
                  <span className="text-alert">اختر المقاس أولاً.</span>
                ) : selectedSize ? (
                  selectedSize.stock <= 2 ? (
                    <span className="text-bronze">بقيت {selectedSize.stock === 1 ? 'قطعة واحدة' : 'قطعتان'} من هذا المقاس.</span>
                  ) : (
                    <span className="text-ok">متوفر.</span>
                  )
                ) : null}
              </p>
            </div>

            {soldOut ? (
              <div className="mt-6 border border-line bg-linen/60 p-5">
                <p className="font-medium">نفدت كل مقاسات هذه القطعة حالياً.</p>
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-block text-sm">
                    اسألونا عن موعد توفرها
                  </a>
                )}
              </div>
            ) : (
              <div className="mt-6 flex gap-3">
                <QuantityStepper value={qty} onChange={setQty} max={maxQty} />
                <button type="submit" className="btn btn-ink flex-1">
                  أضف إلى السلة
                </button>
              </div>
            )}

            {wa && !soldOut && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm text-stone hover:text-ink">
                <Icon name="whatsapp" size={20} /> لستم متأكدين من المقاس؟ اسألونا عبر واتساب
              </a>
            )}

            <div className="mt-8 border-t border-line pt-6">
              <h2 className="sr-only">الوصف</h2>
              <p className="max-w-[60ch] whitespace-pre-line text-ink/85">{p.description}</p>
              {p.details?.length > 0 && (
                <ul className="mt-5 space-y-1.5 text-sm text-ink/80">
                  {p.details.map((d, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="mt-2.5 h-px w-3 shrink-0 bg-bronze" aria-hidden="true" />
                      {d}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <dl className="mt-6 space-y-2 border-t border-line pt-6 text-sm">
              <div className="flex gap-2"><dt className="text-stone">الدفع:</dt><dd>عند الاستلام</dd></div>
              <div className="flex gap-2"><dt className="text-stone">التوصيل:</dt><dd>{settings?.deliveryNote}</dd></div>
            </dl>
          </form>
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-x mt-24" aria-labelledby="related-title">
          <h2 id="related-title" className="section-title mb-8">من نفس التصنيف</h2>
          <ProductGrid products={related} />
        </section>
      )}

      <Sheet open={guideOpen} onClose={() => setGuideOpen(false)} title="دليل المقاسات" side="center">
        <div className="px-5 py-6">
          <SizeGuideTable rows={settings?.sizeGuide} note={settings?.sizeGuideNote} highlight={size} />
          {sizes.some((s) => s.heightCm) && (
            <p className="mt-4 text-sm text-stone">
              مقاسات هذه القطعة: {sizes.filter((s) => s.heightCm).map((s) => `${s.label} (${s.heightCm} سم)`).join('، ')}
            </p>
          )}
        </div>
      </Sheet>
    </div>
  )
}

function ProductSkeleton() {
  return (
    <div className="container-x grid animate-pulse gap-10 pt-16 pb-24 lg:grid-cols-12" aria-busy="true" aria-label="جارٍ التحميل">
      <div className="aspect-[4/5] bg-linen lg:col-span-7" />
      <div className="space-y-4 lg:col-span-5">
        <div className="h-9 w-3/4 bg-linen" />
        <div className="h-5 w-1/3 bg-linen" />
        <div className="h-20 bg-linen" />
        <div className="h-12 bg-linen" />
      </div>
    </div>
  )
}
