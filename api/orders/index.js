// Vercel Serverless Function: POST /api/orders
// Secrets (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID) are read from the
// server environment only and never reach the browser bundle.
import { handleOrder } from '../../server/handle-order.js'

export function POST(request) {
  return handleOrder(request)
}

export function GET() {
  return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), {
    status: 405,
    headers: { 'content-type': 'application/json', allow: 'POST' },
  })
}
