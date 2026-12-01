import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header.jsx'
import Footer from './Footer.jsx'
import CartDrawer from '../features/cart/CartDrawer.jsx'
import { isDemoMode } from '../sanity/client.js'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function StoreLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 bg-gold px-4 py-2 text-ink focus:not-sr-only focus:fixed focus:top-2 focus:start-2">
        انتقل إلى المحتوى
      </a>
      {isDemoMode && (
        <p className="bg-gold px-4 py-2 text-center text-[13px] text-ink">
          وضع العرض: المنتجات الظاهرة تجريبية وبدون صور. اربط مشروع Sanity لعرض منتجات المتجر الحقيقية.
        </p>
      )}
      <Header />
      <ScrollToTop />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  )
}
