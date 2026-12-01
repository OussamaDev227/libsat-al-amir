import { Link } from 'react-router-dom'
import { useSeo } from '../hooks/useSeo.js'

export default function NotFoundPage({ message = 'الصفحة التي تبحثون عنها غير موجودة.' }) {
  useSeo({ title: 'صفحة غير موجودة', noindex: true })
  return (
    <div className="container-x py-28 text-center">
      <h1 className="font-display text-3xl">لم نجد هذه الصفحة</h1>
      <p className="mt-3 text-stone">{message}</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/shop" className="btn btn-ink">تصفّح القطع</Link>
        <Link to="/" className="btn btn-line">الرئيسية</Link>
      </div>
    </div>
  )
}
