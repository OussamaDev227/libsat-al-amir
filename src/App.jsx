import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import StoreLayout from './layouts/StoreLayout.jsx'
import HomePage from './pages/HomePage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

// Route-level code splitting: the homepage ships first, the rest on demand.
const CatalogPage = lazy(() => import('./pages/CatalogPage.jsx'))
const ProductPage = lazy(() => import('./pages/ProductPage.jsx'))
const CartPage = lazy(() => import('./pages/CartPage.jsx'))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage.jsx'))
const OrderSuccessPage = lazy(() => import('./pages/OrderSuccessPage.jsx'))
const SizeGuidePage = lazy(() => import('./pages/SizeGuidePage.jsx'))

const page = (el) => <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>{el}</Suspense>

export default function App() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<HomePage />} />
        <Route path="shop" element={page(<CatalogPage />)} />
        <Route path="shop/category/:slug" element={page(<CatalogPage />)} />
        <Route path="shop/occasion/:slug" element={page(<CatalogPage />)} />
        <Route path="product/:slug" element={page(<ProductPage />)} />
        <Route path="cart" element={page(<CartPage />)} />
        <Route path="checkout" element={page(<CheckoutPage />)} />
        <Route path="order/:number" element={page(<OrderSuccessPage />)} />
        <Route path="size-guide" element={page(<SizeGuidePage />)} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
