import { Link } from 'react-router-dom'
import ProductImage from '../../components/ProductImage.jsx'
import Price from '../../components/Price.jsx'
import { hasDiscount } from '../../../shared/money.js'
import { ageLabel, isInStock } from './product-utils.js'
import { imageProps } from '../../sanity/image.js'

export default function ProductCard({ product, priority = false, sizes }) {
  const soldOut = !isInStock(product)
  const hover = imageProps(product.hoverImage)
  return (
    <article className="group relative">
      <Link to={`/product/${product.slug}`} className="block focus-visible:outline-offset-4">
        <div className="relative">
          <ProductImage image={product.mainImage} alt={product.mainImage?.alt || product.name} priority={priority} sizes={sizes} />
          {hover && (
            <img
              src={hover.src}
              srcSet={hover.srcSet}
              sizes={sizes || '(min-width: 1024px) 25vw, 50vw'}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}
          {soldOut ? (
            <span className="absolute inset-x-0 bottom-0 bg-ink/85 py-2 text-center text-sm text-ivory">نفدت كل المقاسات</span>
          ) : (
            hasDiscount(product) && (
              <span className="absolute top-3 start-3 bg-ivory px-2.5 py-1 text-xs font-medium text-bronze">تخفيض</span>
            )
          )}
        </div>
        <div className="mt-3 space-y-1 pe-1">
          {product.category?.name && <p className="text-xs text-stone">{product.category.name}</p>}
          <h3 className="font-sans text-base leading-snug font-medium text-ink decoration-bronze/50 underline-offset-4 group-hover:underline">
            {product.name}
          </h3>
          <Price product={product} />
          {product.ageRange && <p className="text-xs text-stone">{ageLabel(product.ageRange)}</p>}
        </div>
      </Link>
    </article>
  )
}

export function ProductGrid({ products, priorityCount = 0 }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
      {products.map((p, i) => (
        <li key={p._id}>
          <ProductCard product={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  )
}

export function ProductGridSkeleton({ count = 4 }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="animate-pulse">
          <div className="aspect-[4/5] bg-linen" />
          <div className="mt-3 h-3 w-1/3 bg-linen" />
          <div className="mt-2 h-4 w-3/4 bg-linen" />
          <div className="mt-2 h-4 w-1/4 bg-linen" />
        </li>
      ))}
    </ul>
  )
}
