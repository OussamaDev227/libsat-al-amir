import { Link } from 'react-router-dom'
import { Notice } from '../components/Controls.jsx'
import CartLines from '../features/cart/CartLines.jsx'
import { useCart } from '../features/cart/CartContext.jsx'
import { useCartValidation } from '../features/cart/useCartValidation.js'
import { useSettings } from '../features/products/hooks.js'
import { formatDZD } from '../../shared/money.js'
import { piecesLabel } from '../lib/arabic.js'
import { useSeo } from '../hooks/useSeo.js'

export default function CartPage() {
  const { items, subtotal, count } = useCart()
  const { issues, ok, checking, error } = useCartValidation()
  const { data: settings } = useSettings()
  useSeo({ title: 'السلة', noindex: true })

  if (items.length === 0) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="font-display text-3xl">سلتك فارغة</h1>
        <p className="mt-3 text-stone">أضيفوا القطع التي تعجبكم، وستجدونها هنا حتى لو أغلقتم المتصفح.</p>
        <Link to="/shop" className="btn btn-ink mt-8">تصفّح القطع</Link>
      </div>
    )
  }

  return (
    <div className="container-x pt-10 pb-24 lg:pt-14">
      <h1 className="font-display text-3xl">السلة</h1>
      <p className="mt-1 text-stone">{piecesLabel(count)}</p>

      <div className="mt-8 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="border-t border-line">
            <CartLines issues={issues} />
          </div>
        </div>

        <aside className="lg:col-span-5" aria-label="ملخص السلة">
          <div className="border border-line bg-white/50 p-6 lg:sticky lg:top-28">
            <dl className="space-y-3">
              <div className="flex justify-between"><dt>مجموع القطع</dt><dd className="num font-medium">{formatDZD(subtotal)}</dd></div>
              <div className="flex justify-between gap-6 text-sm text-stone"><dt className="shrink-0">التوصيل</dt><dd className="text-end">{settings?.deliveryNote}</dd></div>
            </dl>
            <p className="mt-5 border-t border-line pt-5 text-sm text-stone">الدفع نقداً عند استلام الطلب.</p>
            {error && <Notice tone="error" className="mt-5">تعذّر التحقق من توفر القطع الآن. أعد تحميل الصفحة.</Notice>}
            {!ok && !checking && !error && <Notice tone="error" className="mt-5">عدّل القطع المشار إليها قبل إتمام الطلب.</Notice>}
            {ok ? (
              <Link to="/checkout" className="btn btn-ink mt-5 w-full">إتمام الطلب</Link>
            ) : (
              <button type="button" disabled className="btn btn-ink mt-5 w-full">{checking ? 'جارٍ التحقق من التوفر…' : 'إتمام الطلب'}</button>
            )}
            <Link to="/shop" className="mt-3 block py-2 text-center text-sm text-stone underline underline-offset-4">متابعة التسوّق</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
