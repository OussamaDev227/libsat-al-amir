import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Dev-only: serves the Vercel functions in /api from the Vite dev server so
 * `npm run dev` runs the complete flow (catalog + checkout + Telegram)
 * without the Vercel CLI. In production Vercel serves /api itself.
 */
function vercelApiInDev() {
  const routes = { '/api/orders': '/api/orders/index.js', '/api/sitemap': '/api/sitemap.js', '/sitemap.xml': '/api/sitemap.js', '/robots.txt': '/api/robots.js' }
  return {
    name: 'vercel-api-in-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url || '').split('?')[0]
        const file = routes[path]
        if (!file) return next()
        try {
          const mod = await server.ssrLoadModule(file)
          const handler = mod[req.method]
          if (!handler) {
            res.statusCode = 405
            return res.end('Method not allowed')
          }
          const chunks = []
          for await (const c of req) chunks.push(c)
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const request = new Request(`http://${req.headers.host}${req.url}`, {
            method: req.method,
            headers,
            body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
          })
          const response = await handler(request)
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (err) {
          server.ssrFixStacktrace(err)
          console.error(err)
          res.statusCode = 500
          res.end('API error')
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Expose server-side variables (TELEGRAM_*, SANITY_*) to the dev API only.
  // Vite re-runs this config in the same process when a .env file changes, so
  // keys we set on a previous load must be overwritten (otherwise edits to
  // .env.local are silently ignored). Real shell variables still win.
  const fromFiles = (globalThis.__envKeysFromFiles ??= new Set())
  const env = loadEnv(mode, process.cwd(), '')
  for (const [k, v] of Object.entries(env)) {
    if (!(k in process.env) || fromFiles.has(k)) {
      process.env[k] = v
      fromFiles.add(k)
    }
  }

  return {
    plugins: [react(), tailwindcss(), vercelApiInDev()],
    build: {
      target: 'es2022',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/@sanity')) return 'sanity'
            if (id.includes('node_modules/react')) return 'react'
          },
        },
      },
    },
  }
})
