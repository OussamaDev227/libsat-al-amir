import { Link } from 'react-router-dom'
import Sheet from '../../components/Sheet.jsx'
import { formatDZD } from '../../../shared/money.js'
import { useCart } from './CartContext.jsx'
import CartLines from './CartLines.jsx'

export default function CartDrawer() {
  const { items, subtotal, count, drawerOpen, closeDrawer } = useCart()
  return (
    <Sheet
      open={drawerOpen}
      onClose={closeDrawer}
      title={count ? `السلة (${count})` : 'السلة'}
      side="end"
      wide
      footer={
        items.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span>المجموع</span>
              <span className="num text-xl font-medium">{formatDZD(subtotal)}</span>
            </div>
            <p className="text-xs text-stone">الدفع عند الاستلام. سعر التوصيل يظهر عند اختيار الولاية في صفحة إتمام الطلب.</p>
            <Link to="/checkout" onClick={closeDrawer} className="btn btn-ink w-full">
              إتمام الطلب
            </Link>
            <Link to="/cart" onClick={closeDrawer} className="btn w-full min-h-10 text-sm text-stone underline underline-offset-4">
              عرض السلة كاملة
            </Link>
          </div>
        )
      }
    >
      {items.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <p className="text-stone">سلتك فارغة.</p>
          <Link to="/shop" onClick={closeDrawer} className="btn btn-line mt-6">
            تصفّح القطع
          </Link>
        </div>
      ) : (
        <div className="px-5">
          <CartLines compact onNavigate={closeDrawer} />
        </div>
      )}
    </Sheet>
  )
}
