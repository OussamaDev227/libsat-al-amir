import { Link } from 'react-router-dom'
import ProductImage from '../../components/ProductImage.jsx'
import Icon from '../../components/Icon.jsx'
import { QuantityStepper } from '../../components/Controls.jsx'
import { formatDZD } from '../../../shared/money.js'
import { LIMITS } from '../../../shared/order-rules.js'
import { useCart } from './CartContext.jsx'

/** Cart line list shared by the drawer, the cart page and checkout summary. */
export default function CartLines({ issues = new Map(), editable = true, compact = false, onNavigate }) {
  const { items, setQuantity, remove } = useCart()
  return (
    <ul className="divide-y divide-line">
      {items.map((line) => {
        const issue = issues.get(line.key)
        const max = Math.min(LIMITS.maxQtyPerLine, line.stock > 0 ? line.stock : LIMITS.maxQtyPerLine)
        return (
          <li key={line.key} className={`flex gap-4 ${compact ? 'py-4' : 'py-5'}`}>
            <Link to={`/product/${line.slug}`} onClick={onNavigate} className={`shrink-0 ${compact ? 'w-16' : 'w-24'}`} tabIndex={-1} aria-hidden="true">
              <ProductImage image={line.image} alt="" sizes="96px" widths={[160, 240]} compactPlaceholder />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <Link to={`/product/${line.slug}`} onClick={onNavigate} className="font-medium leading-snug hover:underline">
                  {line.name}
                </Link>
                <p className="num shrink-0 text-sm font-medium">{formatDZD(line.unitPrice * line.quantity)}</p>
              </div>
              <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-stone">
                <div className="flex gap-1"><dt>المقاس:</dt><dd className="text-ink">{line.size}{line.age ? ` (${line.age})` : ''}</dd></div>
                {line.color && (
                  <div className="flex items-center gap-1">
                    <dt>اللون:</dt>
                    <dd className="flex items-center gap-1.5 text-ink">
                      {line.colorHex && <span className="size-3 rounded-full border border-ink/20" style={{ background: line.colorHex }} aria-hidden="true" />}
                      {line.color}
                    </dd>
                  </div>
                )}
                {!editable && <div className="flex gap-1"><dt>الكمية:</dt><dd className="num text-ink">{line.quantity}</dd></div>}
              </dl>
              {issue && (
                <p className={`mt-2 text-sm ${issue.level === 'block' ? 'text-alert' : 'text-bronze'}`} role={issue.level === 'block' ? 'alert' : undefined}>
                  {issue.message}
                </p>
              )}
              {editable && (
                <div className="mt-3 flex items-center justify-between">
                  <QuantityStepper size="sm" value={line.quantity} max={max} onChange={(q) => setQuantity(line.key, q)} label={`كمية ${line.name}`} />
                  <button type="button" onClick={() => remove(line.key)} className="inline-flex min-h-10 items-center gap-1.5 text-sm text-stone hover:text-alert">
                    <Icon name="trash" size={18} /> حذف
                  </button>
                </div>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
