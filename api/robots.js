// Vercel Serverless Function: GET /api/robots (served at /robots.txt via vercel.json)
// Dynamic so the Sitemap line is an absolute URL, as the robots spec requires.
import { serverEnv } from '../server/env.js'

export function GET(request) {
  const base = serverEnv().siteUrl || new URL(request.url).origin
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /order/',
    'Disallow: /api/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n')
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, s-maxage=86400' } })
}
