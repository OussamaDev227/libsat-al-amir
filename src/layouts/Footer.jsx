import { Link } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'
import Icon from '../components/Icon.jsx'
import { useCatalog, useSettings } from '../features/products/hooks.js'
import { whatsappLink } from '../lib/contact.js'

export default function Footer() {
  const { data: catalog } = useCatalog()
  const { data: s } = useSettings()
  const categories = (catalog?.categories || []).filter((c) => c.count > 0)
  const socials = [
    ['instagram', s?.instagram, 'إنستغرام'],
    ['facebook', s?.facebook, 'فيسبوك'],
    ['tiktok', s?.tiktok, 'تيك توك'],
  ].filter(([, url]) => url)

  return (
    <footer className="ink-light on-ink text-ivory/80">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[auto_1fr_1fr_1fr] md:gap-10 lg:py-20">
        <div className="flex justify-center md:block">
          <BrandLogo size={190} />
        </div>

        <nav aria-label="التصنيفات">
          <h2 className="mb-4 font-sans text-sm font-medium text-gold">تسوّق</h2>
          <ul className="space-y-2.5">
            <li><Link to="/shop" className="hover:text-ivory">كل القطع</Link></li>
            {categories.map((c) => (
              <li key={c._id}><Link to={`/shop/category/${c.slug}`} className="hover:text-ivory">{c.name}</Link></li>
            ))}
          </ul>
        </nav>

        <nav aria-label="مساعدة">
          <h2 className="mb-4 font-sans text-sm font-medium text-gold">قبل الطلب</h2>
          <ul className="space-y-2.5">
            <li><Link to="/size-guide" className="hover:text-ivory">دليل المقاسات</Link></li>
            <li><Link to="/cart" className="hover:text-ivory">السلة</Link></li>
          </ul>
          <p className="mt-6 max-w-[32ch] text-sm leading-relaxed text-ivory/55">
            الدفع عند الاستلام. {s?.deliveryNote}
          </p>
        </nav>

        <div>
          <h2 className="mb-4 font-sans text-sm font-medium text-gold">تواصل معنا</h2>
          <ul className="space-y-2.5">
            {s?.phone && (
              <li>
                <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-2 hover:text-ivory">
                  <Icon name="phone" size={18} /> <span className="num" dir="ltr">{s.phone}</span>
                </a>
              </li>
            )}
            {s?.whatsapp && (
              <li>
                <a href={whatsappLink(s.whatsapp, 'السلام عليكم، لدي سؤال عن لبسة الأمير')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-ivory">
                  <Icon name="whatsapp" size={18} /> واتساب
                </a>
              </li>
            )}
            {s?.city && <li className="text-ivory/60">{s.city}</li>}
          </ul>
          {socials.length > 0 && (
            <ul className="mt-5 flex gap-2" aria-label="حساباتنا">
              {socials.map(([icon, url, label]) => (
                <li key={icon}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center border border-ink-line hover:border-gold-deep hover:text-gold-light" aria-label={label}>
                    <Icon name={icon} size={20} />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {!s?.phone && !s?.whatsapp && socials.length === 0 && (
            <p className="text-sm text-ivory/50">تُضاف وسائل التواصل من لوحة التاجر.</p>
          )}
        </div>
      </div>
      <div className="border-t border-ink-line/70">
        <p className="container-x py-5 text-xs text-ivory/45">© {new Date().getFullYear()} لبسة الأمير. جميع الحقوق محفوظة.</p>
      </div>
    </footer>
  )
}
