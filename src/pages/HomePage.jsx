import { Link } from 'react-router-dom'
import ProductImage from '../components/ProductImage.jsx'
import { HeightScale, VerticalTape, midHeight } from '../components/TapeMeasure.jsx'
import { LoadError } from '../components/Controls.jsx'
import Icon from '../components/Icon.jsx'
import ProductCard, { ProductGrid, ProductGridSkeleton } from '../features/products/ProductCard.jsx'
import { useCatalog, useSettings } from '../features/products/hooks.js'
import { catalogAgeSpan } from '../features/products/product-utils.js'
import { ageSpanLabel, piecesLabel } from '../lib/arabic.js'
import { whatsappLink } from '../lib/contact.js'
import { useSeo } from '../hooks/useSeo.js'

function SectionHead({ title, link, linkLabel, tone = 'light' }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-6 lg:mb-10">
      <h2 className={`section-title ${tone === 'ink' ? 'text-gold-light' : ''}`}>{title}</h2>
      {link && (
        <Link to={link} className={`shrink-0 pb-1 text-sm ${tone === 'ink' ? 'text-gold-light underline underline-offset-8' : 'link'}`}>
          {linkLabel}
        </Link>
      )}
    </div>
  )
}

function Hero({ settings, ageSpan }) {
  const caption = settings?.heroCaption
  const captionLink = settings?.heroProduct?.slug ? `/product/${settings.heroProduct.slug}` : null
  return (
    <section className="ink-light on-ink relative text-ivory" aria-labelledby="hero-title">
      <div className="container-x grid items-end gap-10 pt-10 pb-14 lg:grid-cols-12 lg:gap-12 lg:pt-16 lg:pb-0">
        <div className="lg:col-span-6 lg:self-center lg:pb-24">
          <h1 id="hero-title" className="hero-rise text-display text-gold-light" style={{ animationDelay: '450ms' }}>
            <span className="block">أناقة الصغار..</span>
            <span className="block">فخامة الحضور</span>
          </h1>
          <p className="hero-rise mt-6 max-w-[44ch] text-lg text-ivory/75" style={{ animationDelay: '650ms' }}>
            بدلات وأطقم رسمية للأولاد{ageSpan ? ` ${ageSpanLabel(ageSpan)}` : ''}، للأعراس والعيد وكل مناسبة يُنتظر فيها حضورهم.
          </p>
          <div className="hero-rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: '800ms' }}>
            <Link to="/shop" className="btn btn-gold">
              تسوّق القطع
            </Link>
            <Link to="/size-guide" className="btn btn-line-gold">
              دليل المقاسات
            </Link>
          </div>
          <p className="mt-6 text-sm text-ivory/50">الدفع عند الاستلام، ونتصل بكم لتأكيد المقاس قبل الشحن.</p>
        </div>

        <figure className="relative z-10 lg:col-span-6 lg:-mb-28">
          <div className="flex">
            <VerticalTape from={80} to={150} className="self-stretch" />
            <ProductImage
              image={settings?.heroImage}
              alt={settings?.heroImage?.alt || 'ولد يرتدي بدلة رسمية من لبسة الأمير'}
              ratio={5 / 4}
              priority
              sizes="(min-width: 1024px) 45vw, 90vw"
              widths={[480, 720, 960, 1280, 1600]}
              className="flex-1"
            />
          </div>
          {caption && (
            <figcaption className="ms-12 mt-3 text-sm text-ivory/60 lg:text-stone">
              {captionLink ? (
                <Link to={captionLink} className="underline decoration-1 underline-offset-4 hover:text-ivory lg:hover:text-ink">
                  {caption}
                </Link>
              ) : (
                caption
              )}
            </figcaption>
          )}
        </figure>
      </div>
    </section>
  )
}

function Intro({ settings }) {
  return (
    <section className="container-x py-16 lg:pt-24 lg:pb-28">
      <div className="lg:w-1/2 lg:pe-12">
        <h2 className="section-title">{settings?.introTitle}</h2>
        <p className="mt-5 max-w-[58ch] text-lg text-ink/80">{settings?.introText}</p>
      </div>
    </section>
  )
}

function Occasions({ occasions }) {
  const list = occasions.filter((o) => o.count > 0).slice(0, 3)
  if (!list.length) return null
  return (
    <section className="container-x pb-20 lg:pb-28" aria-labelledby="occasions-title">
      <div className="mb-10 max-w-xl">
        <h2 id="occasions-title" className="section-title">لكل مناسبة طقمها</h2>
        <p className="mt-3 text-stone">اختاروا حسب المناسبة، ونحن جمعنا لكم القطع التي تليق بها.</p>
      </div>
      <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {list.map((o, i) => (
          <li key={o._id} className={i === 1 ? 'lg:mt-16' : ''}>
            <Link to={`/shop/occasion/${o.slug}`} className="group block">
              <ProductImage image={o.image} alt={o.image?.alt || o.name} ratio={4 / 3} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" />
              <div className="mt-4 flex items-baseline justify-between gap-4 border-b border-line pb-4">
                <h3 className="font-display text-2xl group-hover:text-bronze">{o.name}</h3>
                <span className="shrink-0 text-sm text-stone">{piecesLabel(o.count)}</span>
              </div>
              {o.description && <p className="mt-3 text-sm text-stone">{o.description}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CategoryIndex({ categories }) {
  const list = categories.filter((c) => c.count > 0)
  if (!list.length) return null
  return (
    <section className="bg-linen/60 py-20 lg:py-24" aria-labelledby="cats-title">
      <div className="container-x grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="cats-title" className="section-title">التصنيفات</h2>
          <p className="mt-3 max-w-[34ch] text-stone">من البدلة الكاملة إلى القطعة المفردة التي تكمل الطقم.</p>
        </div>
        <ul className="border-t border-ink/15 lg:col-span-8">
          {list.map((c) => (
            <li key={c._id} className="border-b border-ink/15">
              <Link to={`/shop/category/${c.slug}`} className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 py-5 sm:grid-cols-[14rem_1fr_auto]">
                <span className="font-display text-2xl transition-colors group-hover:text-bronze">{c.name}</span>
                <span className="hidden text-sm text-stone sm:block">{c.description}</span>
                <span className="text-sm text-stone">{piecesLabel(c.count)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function SizeBand({ settings }) {
  const rows = (settings?.sizeGuide || []).map((r) => ({ size: r.size, age: r.age, height: midHeight(r.heightCm) }))
  const wa = whatsappLink(settings?.whatsapp, 'السلام عليكم، أحتاج مساعدة في اختيار المقاس. عمر الطفل: … وطوله: … سم')
  return (
    <section className="ink-light on-ink py-20 text-ivory lg:py-24" aria-labelledby="size-title">
      <div className="container-x grid items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 id="size-title" className="section-title text-gold-light">المقاس الصحيح من أول مرة</h2>
          <ol className="mt-6 space-y-3 text-ivory/80">
            <li className="flex gap-3"><span className="num text-gold">1</span>قيسوا طول الطفل واقفاً دون حذاء.</li>
            <li className="flex gap-3"><span className="num text-gold">2</span>قارنوه بجدول المقاسات، فالطول أدقّ من العمر.</li>
            <li className="flex gap-3"><span className="num text-gold">3</span>إذا كان بين مقاسين فاختاروا الأكبر.</li>
          </ol>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/size-guide" className="btn btn-line-gold">جدول المقاسات</Link>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn text-ivory/85 underline underline-offset-8 hover:text-ivory">
                <Icon name="whatsapp" size={20} /> اسألونا عن المقاس
              </a>
            )}
          </div>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          {rows.filter((r) => Number.isFinite(r.height)).length >= 2 ? (
            <HeightScale rows={rows} />
          ) : (
            <p className="text-ivory/50">يُضاف جدول المقاسات من لوحة التاجر.</p>
          )}
        </div>
      </div>
    </section>
  )
}

function Assurances({ items }) {
  if (!items?.length) return null
  return (
    <section className="container-x py-20 lg:py-24" aria-label="طريقة الطلب">
      <ul className={`grid gap-10 sm:grid-cols-2 ${items.length >= 3 ? 'lg:grid-cols-3' : ''}`}>
        {items.map((a) => (
          <li key={a._key || a.title} className="border-t border-ink pt-5">
            <h3 className="font-display text-xl">{a.title}</h3>
            {a.text && <p className="mt-2 max-w-[40ch] text-stone">{a.text}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function HomePage() {
  const { data, loading, error, refetch } = useCatalog()
  const { data: settings } = useSettings()
  useSeo({ path: '/' })

  const products = data?.products || []
  const featured = products.filter((p) => p.isFeatured).slice(0, 4)
  const best = products.filter((p) => p.isBestSeller).slice(0, 4)
  const latest = products.slice(0, 8)

  return (
    <>
      <Hero settings={settings} ageSpan={catalogAgeSpan(products)} />
      <Intro settings={settings} />

      {error ? (
        <div className="container-x"><LoadError onRetry={refetch} /></div>
      ) : loading ? (
        <section className="container-x pb-24"><ProductGridSkeleton /></section>
      ) : products.length === 0 ? (
        <section className="container-x pb-24">
          <p className="border-y border-line py-12 text-center text-stone">تظهر القطع هنا فور نشرها من لوحة التاجر.</p>
        </section>
      ) : (
        <>
          <Occasions occasions={data.occasions} />

          {featured.length > 0 && (
            <section className="container-x pb-20 lg:pb-28" aria-labelledby="featured-title">
              <SectionHead title={<span id="featured-title">مختارات الموسم</span>} link="/shop?sort=featured" linkLabel="كل المختارات" />
              <ProductGrid products={featured} />
            </section>
          )}

          <CategoryIndex categories={data.categories} />

          <section className="py-20 lg:py-28" aria-labelledby="latest-title">
            <div className="container-x">
              <SectionHead title={<span id="latest-title">وصل حديثاً</span>} link="/shop" linkLabel="كل القطع" />
            </div>
            <ul className="rail container-x flex gap-4 overflow-x-auto sm:gap-6">
              {latest.map((p) => (
                <li key={p._id} className="w-[62%] shrink-0 sm:w-[38%] lg:w-[23%]">
                  <ProductCard product={p} sizes="(min-width: 1024px) 23vw, 60vw" />
                </li>
              ))}
            </ul>
          </section>

          <SizeBand settings={settings} />

          {best.length > 0 && (
            <section className="container-x pt-20 lg:pt-28" aria-labelledby="best-title">
              <SectionHead title={<span id="best-title">الأكثر طلباً</span>} />
              <ProductGrid products={best} />
            </section>
          )}
        </>
      )}

      <Assurances items={settings?.assurances} />
    </>
  )
}
