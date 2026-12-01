import { useMemo, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Sheet from '../components/Sheet.jsx'
import { LoadError } from '../components/Controls.jsx'
import { ProductGrid, ProductGridSkeleton } from '../features/products/ProductCard.jsx'
import { useCatalog } from '../features/products/hooks.js'
import { SORTS, allSizeLabels, filterProducts, priceBounds } from '../features/products/product-utils.js'
import { formatAmount } from '../../shared/money.js'
import { piecesLabel } from '../lib/arabic.js'
import { useSeo } from '../hooks/useSeo.js'
import NotFoundPage from './NotFoundPage.jsx'

function Filters({ data, base, params, setParam, sizes, bounds, activeSlug }) {
  return (
    <div className="space-y-9">
      <nav aria-label="التصنيفات">
        <h3 className="mb-3 font-sans text-sm font-medium text-stone">التصنيف</h3>
        <ul className="space-y-1">
          <li>
            <Link to={{ pathname: '/shop', search: params.toString() }} className={`block py-1.5 ${!activeSlug ? 'font-medium text-bronze' : 'hover:text-bronze'}`}>
              كل القطع
            </Link>
          </li>
          {data.categories.filter((c) => c.count > 0).map((c) => (
            <li key={c._id}>
              <Link
                to={{ pathname: `/shop/category/${c.slug}`, search: params.toString() }}
                className={`flex justify-between py-1.5 ${base === 'category' && activeSlug === c.slug ? 'font-medium text-bronze' : 'hover:text-bronze'}`}
                aria-current={base === 'category' && activeSlug === c.slug ? 'page' : undefined}
              >
                {c.name} <span className="num text-sm text-stone">{c.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {data.occasions.some((o) => o.count > 0) && (
        <nav aria-label="المناسبات">
          <h3 className="mb-3 font-sans text-sm font-medium text-stone">المناسبة</h3>
          <ul className="space-y-1">
            {data.occasions.filter((o) => o.count > 0).map((o) => (
              <li key={o._id}>
                <Link
                  to={{ pathname: `/shop/occasion/${o.slug}`, search: params.toString() }}
                  className={`flex justify-between py-1.5 ${base === 'occasion' && activeSlug === o.slug ? 'font-medium text-bronze' : 'hover:text-bronze'}`}
                >
                  {o.name} <span className="num text-sm text-stone">{o.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {sizes.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-sm font-medium text-stone">المقاس المتوفر</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => {
              const on = params.get('size') === s
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setParam('size', on ? '' : s)}
                  className={`num min-h-10 min-w-11 border px-2 text-sm ${on ? 'border-ink bg-ink text-ivory' : 'border-line hover:border-stone'}`}
                >
                  {s}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-3 text-sm font-medium text-stone">السعر (د.ج)</legend>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="price-min">من</label>
          <input
            id="price-min"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={`من ${formatAmount(bounds.min)}`}
            key={`min-${params.get('min') || ''}`}
            defaultValue={params.get('min') || ''}
            onBlur={(e) => setParam('min', e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setParam('min', e.currentTarget.value)}
            className="field min-h-11 px-3 text-sm"
          />
          <span className="text-stone" aria-hidden="true">–</span>
          <label className="sr-only" htmlFor="price-max">إلى</label>
          <input
            id="price-max"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={`إلى ${formatAmount(bounds.max)}`}
            key={`max-${params.get('max') || ''}`}
            defaultValue={params.get('max') || ''}
            onBlur={(e) => setParam('max', e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setParam('max', e.currentTarget.value)}
            className="field min-h-11 px-3 text-sm"
          />
        </div>
      </fieldset>

      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" checked={params.get('stock') === '1'} onChange={(e) => setParam('stock', e.target.checked ? '1' : '')} className="size-5 accent-[var(--color-ink)]" />
        المتوفر فقط
      </label>
    </div>
  )
}

export default function CatalogPage() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const base = pathname.includes('/occasion/') ? 'occasion' : slug ? 'category' : null
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const { data, loading, error, refetch } = useCatalog()

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const taxon = useMemo(() => {
    if (!data || !base) return null
    return (base === 'category' ? data.categories : data.occasions).find((t) => t.slug === slug) || null
  }, [data, base, slug])

  const results = useMemo(() => {
    if (!data) return []
    return filterProducts(data.products, {
      q: params.get('q'),
      category: base === 'category' ? slug : null,
      occasion: base === 'occasion' ? slug : null,
      min: params.get('min'),
      max: params.get('max'),
      size: params.get('size'),
      inStock: params.get('stock') === '1',
      sort: params.get('sort') || 'new',
    })
  }, [data, params, base, slug])

  const title = taxon?.name || (params.get('q') ? `نتائج البحث عن "${params.get('q')}"` : 'كل القطع')
  useSeo({
    title: taxon?.name || 'كل القطع',
    description: taxon?.description || 'تصفّحوا بدلات وأطقم الأولاد الرسمية: بدلات، صدريات، سترات وقمصان للمناسبات.',
    path: pathname,
  })

  if (data && base && !taxon) return <NotFoundPage />

  const sizes = data ? allSizeLabels(data.products) : []
  const bounds = data ? priceBounds(data.products) : { min: 0, max: 0 }
  const activeFilters = ['q', 'size', 'min', 'max', 'stock'].filter((k) => params.get(k)).length
  const filterProps = { data, base, params, setParam, sizes, bounds, activeSlug: slug }

  return (
    <div className="container-x pt-10 pb-24 lg:pt-14">
      <header className="mb-8 border-b border-line pb-8 lg:mb-10">
        <nav aria-label="مسار التصفح" className="mb-4 text-sm text-stone">
          <Link to="/" className="hover:text-ink">الرئيسية</Link>
          <span className="mx-2" aria-hidden="true">/</span>
          {base ? <Link to="/shop" className="hover:text-ink">المتجر</Link> : <span>المتجر</span>}
        </nav>
        <h1 className="font-display text-3xl">{title}</h1>
        {taxon?.description && <p className="mt-3 max-w-[60ch] text-stone">{taxon.description}</p>}
      </header>

      <div className="grid gap-10 lg:grid-cols-[15rem_1fr] lg:gap-14">
        <aside className="hidden lg:block" aria-label="تصفية النتائج">
          {data && <Filters {...filterProps} />}
        </aside>

        <div>
          <div className="mb-8 flex flex-wrap items-center gap-3">
            <form
              role="search"
              className="relative min-w-0 flex-1 basis-56"
              onSubmit={(e) => {
                e.preventDefault()
                setParam('q', new FormData(e.currentTarget).get('q')?.toString().trim())
              }}
            >
              <label htmlFor="q-shop" className="sr-only">ابحث</label>
              <input id="q-shop" name="q" type="search" key={params.get('q') || ''} defaultValue={params.get('q') || ''} placeholder="ابحث بالاسم، اللون أو المرجع" className="field pe-11" />
              <button type="submit" className="absolute inset-y-0 end-0 grid w-11 place-items-center text-stone" aria-label="بحث">
                <Icon name="search" size={20} />
              </button>
            </form>
            <label htmlFor="sort" className="sr-only">الترتيب</label>
            <select id="sort" value={params.get('sort') || 'new'} onChange={(e) => setParam('sort', e.target.value === 'new' ? '' : e.target.value)} className="field w-auto min-w-44">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <button type="button" onClick={() => setFiltersOpen(true)} className="btn btn-line min-h-12 lg:hidden">
              <Icon name="filter" size={20} /> تصفية{activeFilters ? ` (${activeFilters})` : ''}
            </button>
          </div>

          {error ? (
            <LoadError onRetry={refetch} />
          ) : loading || !data ? (
            <ProductGridSkeleton count={8} />
          ) : results.length === 0 ? (
            <div className="border-y border-line py-16 text-center">
              <p className="text-lg">لا توجد قطع تطابق اختياركم.</p>
              <p className="mt-2 text-stone">جرّبوا مقاساً آخر أو وسّعوا نطاق السعر.</p>
              {activeFilters > 0 && (
                <button type="button" className="btn btn-line mt-6" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
                  إزالة كل الفلاتر
                </button>
              )}
            </div>
          ) : (
            <>
              <p className="mb-6 text-sm text-stone" aria-live="polite">{piecesLabel(results.length)}</p>
              <ProductGrid products={results} priorityCount={4} />
            </>
          )}
        </div>
      </div>

      <Sheet open={filtersOpen} onClose={() => setFiltersOpen(false)} title="تصفية" side="start" footer={
        <button type="button" className="btn btn-ink w-full" onClick={() => setFiltersOpen(false)}>
          عرض {piecesLabel(results.length)}
        </button>
      }>
        <div className="px-5 py-6">{data && <Filters {...filterProps} />}</div>
      </Sheet>
    </div>
  )
}
