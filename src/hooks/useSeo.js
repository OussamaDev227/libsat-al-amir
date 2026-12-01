import { useEffect } from 'react'

const SITE = 'لبسة الأمير'
const SITE_URL = (import.meta.env.VITE_SITE_URL || '').replace(/\/+$/, '')
const DEFAULT_DESC =
  'بدلات وأطقم رسمية فاخرة للأولاد للأعراس والعيد والمناسبات. الدفع عند الاستلام في الجزائر.'

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!content) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.rel = rel
    document.head.appendChild(el)
  }
  el.href = href
}

/**
 * Per-page metadata for the SPA (title, description, canonical, Open Graph,
 * JSON-LD). Google renders JavaScript and reads these. Social crawlers that
 * don't run JS see the defaults from index.html — see README "SEO".
 */
export function useSeo({ title, description, image, path, type = 'website', jsonLd, noindex = false } = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE}` : `${SITE} | بدلات وأطقم رسمية للأولاد في الجزائر`
    const desc = (description || DEFAULT_DESC).slice(0, 160)
    const origin = SITE_URL || window.location.origin
    const url = origin + (path ?? window.location.pathname)
    const img = image || `${origin}/og-image.jpg`

    document.title = fullTitle
    setMeta('name', 'description', desc)
    setMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow')
    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', desc)
    setMeta('property', 'og:type', type)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', img)
    setMeta('name', 'twitter:title', fullTitle)
    setMeta('name', 'twitter:description', desc)
    setMeta('name', 'twitter:image', img)
    setLink('canonical', url)

    let script = null
    if (jsonLd) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.dataset.seo = 'page'
      script.textContent = JSON.stringify(jsonLd).replace(/</g, '\\u003c')
      document.head.appendChild(script)
    }
    return () => script?.remove()
  }, [title, description, image, path, type, noindex, jsonLd])
}

export { SITE_URL }
