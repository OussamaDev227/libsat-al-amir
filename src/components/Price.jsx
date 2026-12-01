import { effectivePrice, formatDZD, hasDiscount } from '../../shared/money.js'

export default function Price({ product, size = 'base', className = '' }) {
  const discounted = hasDiscount(product)
  const big = size === 'lg'
  return (
    <p className={`flex flex-wrap items-baseline gap-x-3 ${className}`}>
      <span className={`num font-medium ${big ? 'text-2xl' : 'text-base'} ${discounted ? 'text-bronze' : 'text-ink'}`}>
        {discounted && <span className="sr-only">السعر بعد التخفيض: </span>}
        {formatDZD(effectivePrice(product))}
      </span>
      {discounted && (
        <s className={`num text-stone ${big ? 'text-base' : 'text-sm'}`}>
          <span className="sr-only">السعر الأصلي: </span>
          {formatDZD(product.price)}
        </s>
      )}
    </p>
  )
}
