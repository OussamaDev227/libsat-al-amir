// Vercel Serverless Function: GET /api/sitemap (served at /sitemap.xml via vercel.json)
// Built live from Sanity, so new products appear without a redeploy.
import { fetchSitemapEntries } from '../server/catalog.js'
import { serverEnv } from '../server/env.js'

const xmlEscape = (s) =>
  String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c])

export async function GET(request) {
  const env = serverEnv()
  const base = env.siteUrl || new URL(request.url).origin
  const urls = [
    { loc: '/', priority: '1.0' },
    { loc: '/shop', priority: '0.9' },
    { loc: '/size-guide', priority: '0.5' },
  ]
  try {
    const { products, categories, occasions } = await fetchSitemapEntries(env)
    for (const c of categories) urls.push({ loc: `/shop/category/${encodeURIComponent(c.slug)}`, lastmod: c.updated, priority: '0.8' })
    for (const o of occasions) urls.push({ loc: `/shop/occasion/${encodeURIComponent(o.slug)}`, lastmod: o.updated, priority: '0.7' })
    for (const p of products) urls.push({ loc: `/product/${encodeURIComponent(p.slug)}`, lastmod: p.updated, priority: '0.8' })
  } catch (err) {
    console.error('[sitemap] catalog read failed:', err?.message)
  }
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls
      .map(
        (u) =>
          `  <url><loc>${xmlEscape(base + u.loc)}</loc>${u.lastmod ? `<lastmod>${xmlEscape(u.lastmod.slice(0, 10))}</lastmod>` : ''}<priority>${u.priority}</priority></url>`,
      )
      .join('\n') +
    '\n</urlset>\n'
  return new Response(body, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
  })
}
