// Best-effort abuse protection for serverless functions.
//
// IMPORTANT: this state lives in the memory of one function instance. Vercel
// may run several instances and recycle them, so these limits slow down
// casual abuse and double-clicks but are not a hard guarantee. For strict,
// global limits, back them with a shared store (e.g. Upstash Redis).

const WINDOW_MS = 10 * 60 * 1000

export class RateLimiter {
  constructor({ limit, windowMs = WINDOW_MS, now = () => Date.now() } = {}) {
    this.limit = limit
    this.windowMs = windowMs
    this.now = now
    this.hits = new Map()
  }

  /** Records a hit; returns { allowed, retryAfterSec }. */
  hit(key) {
    const t = this.now()
    const recent = (this.hits.get(key) || []).filter((x) => t - x < this.windowMs)
    if (recent.length >= this.limit) {
      this.hits.set(key, recent)
      return { allowed: false, retryAfterSec: Math.ceil((this.windowMs - (t - recent[0])) / 1000) }
    }
    recent.push(t)
    this.hits.set(key, recent)
    if (this.hits.size > 5000) this.#sweep(t)
    return { allowed: true, retryAfterSec: 0 }
  }

  #sweep(t) {
    for (const [k, v] of this.hits) if (!v.some((x) => t - x < this.windowMs)) this.hits.delete(k)
  }
}

/**
 * Remembers recent submission ids so a double-click, a network retry or a
 * page refresh does not send the same order twice to Telegram.
 */
export class IdempotencyStore {
  constructor({ ttlMs = 30 * 60 * 1000, now = () => Date.now() } = {}) {
    this.ttlMs = ttlMs
    this.now = now
    this.entries = new Map()
  }

  get(key) {
    const e = this.entries.get(key)
    if (!e) return null
    if (this.now() - e.at > this.ttlMs) {
      this.entries.delete(key)
      return null
    }
    return e
  }

  begin(key) {
    this.entries.set(key, { state: 'pending', at: this.now() })
  }

  complete(key, result) {
    this.entries.set(key, { state: 'done', result, at: this.now() })
  }

  fail(key) {
    this.entries.delete(key)
  }
}

export function clientIp(request) {
  const fwd = request.headers.get('x-forwarded-for')
  return (fwd ? fwd.split(',')[0] : request.headers.get('x-real-ip') || 'unknown').trim()
}

/** Rejects cross-site form posts. Same-origin requests and configured origins pass. */
export function isAllowedOrigin(request, allowedOrigins = []) {
  const origin = request.headers.get('origin')
  if (!origin) return true // same-origin fetches from some browsers / server tools
  try {
    const o = new URL(origin)
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host')
    if (host && o.host === host) return true
    return allowedOrigins.includes(o.origin)
  } catch {
    return false
  }
}

export const SUBMISSION_ID = /^[A-Za-z0-9-]{16,64}$/
