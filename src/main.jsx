import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { CartProvider } from './features/cart/CartContext.jsx'
import App from './App.jsx'
import './styles/index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <CartProvider>
        <App />
      </CartProvider>
    </BrowserRouter>
  </StrictMode>,
)

// Fade out the brand loader from index.html once the app has painted.
requestAnimationFrame(() => {
  const loader = document.getElementById('brand-loader')
  if (!loader) return
  loader.classList.add('is-done')
  setTimeout(() => loader.remove(), 600)
})
