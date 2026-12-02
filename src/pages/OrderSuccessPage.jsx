import { Link, useLocation, useParams } from 'react-router-dom'
import { formatDZD } from '../../shared/money.js'
import { formatAlgerianPhone } from '../../shared/phone.js'
import { useSeo } from '../hooks/useSeo.js'

function readStored(number) {
  try {
    const s = JSON.parse(sessionStorage.getItem('libsat-al-amir:last-order') || 'null')
    return s?.orderNumber === number ? s : null
  } catch {
    return null
  }
}

export default function OrderSuccessPage() {
  const { number } = useParams()
  const { state } = useLocation()
  const order = state?.orderNumber === number ? state : readStored(number)
  useSeo({ title: 'تم استلام طلبك', noindex: true })

  return (
    <section className="ink-light on-ink text-ivory">
      <div className="container-x max-w-3xl py-20 lg:py-28">
        <p className="text-gold">تم إرسال طلبك إلى المتجر</p>
        <h1 className="mt-3 font-display text-3xl text-gold-light">شكراً لثقتكم{order?.name ? `، ${order.name.split(' ')[0]}` : ''}</h1>
        <p className="mt-8 text-sm text-ivory/60">رقم الطلب</p>
        <p className="num mt-1 text-2xl tracking-wide" dir="ltr" style={{ textAlign: 'right' }}>#{number}</p>

        <div className="mt-10 max-w-[52ch] space-y-4 text-lg text-ivory/80">
          <p>
            سنتصل بكم{order?.phone ? <> على الرقم <span className="num" dir="ltr">{formatAlgerianPhone(order.phone)}</span></> : ''} لتأكيد المقاس والعنوان.
            يُعتبر الطلب مؤكداً بعد هذا الاتصال.
          </p>
          <p className="text-base text-ivory/60">احتفظوا برقم الطلب إذا أردتم التواصل معنا بخصوصه.</p>
        </div>

        {order?.lines?.length > 0 && (
          <div className="mt-10 border-t border-ink-line pt-6">
            <ul className="space-y-2 text-sm text-ivory/75">
              {order.lines.map((l, i) => (
                <li key={i} className="flex justify-between gap-6">
                  <span>{l.name}، مقاس {l.size}{l.color ? `، ${l.color}` : ''} × <span className="num">{l.quantity}</span></span>
                  <span className="num shrink-0">{formatDZD(l.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-ink-line pt-4 text-sm text-ivory/75">
              <div className="flex justify-between gap-6">
                <dt>مجموع القطع</dt>
                <dd className="num">{formatDZD(order.subtotal ?? order.total)}</dd>
              </div>
              {order.delivery && (
                <div className="flex justify-between gap-6">
                  <dt>
                    {order.delivery.label}
                    {order.destination && <span className="block text-ivory/55">{order.destination.commune}، {order.destination.wilaya}</span>}
                  </dt>
                  <dd className="num">{order.deliveryFee === 0 ? 'مجاني' : formatDZD(order.deliveryFee)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-6 border-t border-ink-line pt-3 text-lg text-ivory">
                <dt>{order.delivery ? 'المجموع النهائي' : 'المجموع'}</dt>
                <dd className="num">{formatDZD(order.total)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm text-ivory/55">الدفع نقداً عند الاستلام.</p>
          </div>
        )}

        <Link to="/shop" className="btn btn-line-gold mt-12">العودة إلى المتجر</Link>
      </div>
    </section>
  )
}
