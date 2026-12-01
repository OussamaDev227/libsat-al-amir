import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'
import Icon from '../components/Icon.jsx'
import Sheet from '../components/Sheet.jsx'
import { useCart } from '../features/cart/CartContext.jsx'
import { useCatalog } from '../features/products/hooks.js'

const navClass = ({ isActive }) =>
  `relative py-2 text-[15px] transition-colors ${isActive ? 'text-gold-light' : 'text-ivory/80 hover:text-ivory'}`

export default function Header() {
  const { count, openDrawer } = useCart()
  const { data } = useCatalog()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const navigate = useNavigate()
  const categories = (data?.categories || []).filter((c) => c.count > 0)
  const occasions = (data?.occasions || []).filter((o) => o.count > 0)

  const onSearch = (e) => {
    e.preventDefault()
    const q = new FormData(e.currentTarget).get('q')?.toString().trim()
    setSearchOpen(false)
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop')
  }

  return (
    <header className="ink-light on-ink sticky top-0 z-40 border-b border-ink-line/70 text-ivory">
      <div className="container-x grid h-[76px] grid-cols-[1fr_auto_1fr] items-center lg:flex lg:h-[92px] lg:gap-4">
        <div className="flex lg:hidden">
          <button type="button" className="-ms-2 grid size-11 place-items-center" onClick={() => setMenuOpen(true)} aria-label="القائمة">
            <Icon name="menu" />
          </button>
        </div>

        <Link to="/" className="flex items-center" aria-label="لبسة الأمير، الصفحة الرئيسية">
          <BrandLogo size={84} eager className="max-lg:!size-[68px]" />
        </Link>

        <nav aria-label="التصفح الرئيسي" className="ms-6 hidden items-center gap-7 lg:flex">
          <NavLink to="/shop" end className={navClass}>
            كل القطع
          </NavLink>
          {categories.slice(0, 4).map((c) => (
            <NavLink key={c._id} to={`/shop/category/${c.slug}`} className={navClass}>
              {c.name}
            </NavLink>
          ))}
          <NavLink to="/size-guide" className={navClass}>
            دليل المقاسات
          </NavLink>
        </nav>

        <div className="flex items-center justify-end gap-1 lg:ms-auto">
          <button type="button" className="grid size-11 place-items-center text-ivory/85 hover:text-ivory" onClick={() => setSearchOpen((v) => !v)} aria-expanded={searchOpen} aria-controls="site-search" aria-label="بحث">
            <Icon name="search" />
          </button>
          <button type="button" className="relative -me-2 grid size-11 place-items-center text-ivory/85 hover:text-ivory" onClick={openDrawer} aria-label={`السلة، ${count} قطعة`}>
            <Icon name="bag" />
            {count > 0 && (
              <span className="num absolute top-1 end-0.5 grid min-w-5 place-items-center bg-gold px-1 text-[11px] leading-5 font-semibold text-ink">{count}</span>
            )}
          </button>
        </div>
      </div>

      {searchOpen && (
        <form id="site-search" role="search" onSubmit={onSearch} className="border-t border-ink-line/70">
          <div className="container-x flex items-center gap-3 py-3">
            <label htmlFor="q-header" className="sr-only">ابحث في المتجر</label>
            <input
              id="q-header"
              name="q"
              type="search"
              autoFocus
              placeholder="ابحث عن بدلة، صدرية، لون، مرجع…"
              className="min-h-11 flex-1 border-b border-gold-deep/60 bg-transparent px-1 text-ivory placeholder:text-ivory/40 focus:border-gold-light focus:outline-none"
            />
            <button type="submit" className="btn btn-line-gold min-h-11 px-5">بحث</button>
          </div>
        </form>
      )}

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title="القائمة" side="start" tone="ink">
        <nav aria-label="القائمة" className="px-5 py-4" onClick={(e) => e.target.closest('a') && setMenuOpen(false)}>
          <ul className="space-y-1 text-lg">
            <li><Link className="block py-2.5" to="/shop">كل القطع</Link></li>
            {categories.map((c) => (
              <li key={c._id}><Link className="block py-2.5" to={`/shop/category/${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
          {occasions.length > 0 && (
            <>
              <p className="mt-6 mb-1 text-sm text-gold">حسب المناسبة</p>
              <ul className="space-y-1 text-lg">
                {occasions.map((o) => (
                  <li key={o._id}><Link className="block py-2.5" to={`/shop/occasion/${o.slug}`}>{o.name}</Link></li>
                ))}
              </ul>
            </>
          )}
          <ul className="mt-6 space-y-1 border-t border-ink-line pt-4 text-ivory/80">
            <li><Link className="block py-2.5" to="/size-guide">دليل المقاسات</Link></li>
            <li><Link className="block py-2.5" to="/cart">السلة</Link></li>
          </ul>
        </nav>
      </Sheet>
    </header>
  )
}
