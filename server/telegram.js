// Minimal Telegram Bot API client. Messages are sent as PLAIN TEXT (no
// parse_mode), so customer input can never inject formatting or links.

const MAX_LEN = 4000 // Telegram hard limit is 4096 characters per message

export class TelegramError extends Error {
  constructor(message, { status, retryable = false } = {}) {
    super(message)
    this.name = 'TelegramError'
    this.status = status
    this.retryable = retryable
  }
}

/** Splits long text on line boundaries into chunks Telegram accepts. */
export function splitMessage(text, max = MAX_LEN) {
  if (text.length <= max) return [text]
  const chunks = []
  let current = ''
  for (const line of text.split('\n')) {
    const piece = line.length > max ? line.slice(0, max) : line
    if ((current + '\n' + piece).length > max && current) {
      chunks.push(current)
      current = piece
    } else {
      current = current ? `${current}\n${piece}` : piece
    }
  }
  if (current) chunks.push(current)
  return chunks
}

async function callSendMessage({ token, chatId, text, fetchImpl, timeoutMs, apiBase }) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetchImpl(`${apiBase}/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: controller.signal,
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok && data.ok) return { ok: true }
    return { ok: false, status: res.status, retryAfter: data?.parameters?.retry_after, description: data?.description }
  } catch (err) {
    return { ok: false, status: 0, description: err?.name === 'AbortError' ? 'timeout' : 'network error' }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Sends the order. Resolves only when Telegram confirmed EVERY chunk;
 * otherwise throws TelegramError. One short retry on rate limiting / 5xx.
 */
export async function sendTelegramMessage({ token, chatId, text, fetchImpl = fetch, timeoutMs = 8000, apiBase = 'https://api.telegram.org' }) {
  if (!token || !chatId) throw new TelegramError('Telegram is not configured', { status: 503 })
  for (const chunk of splitMessage(text)) {
    let result = await callSendMessage({ token, chatId, text: chunk, fetchImpl, timeoutMs, apiBase })
    const transient = result.status === 429 || result.status >= 500 || result.status === 0
    if (!result.ok && transient && (result.retryAfter ?? 1) <= 3) {
      await new Promise((r) => setTimeout(r, (result.retryAfter ?? 1) * 1000))
      result = await callSendMessage({ token, chatId, text: chunk, fetchImpl, timeoutMs, apiBase })
    }
    if (!result.ok) {
      // Never include the token in errors or logs.
      throw new TelegramError(`Telegram sendMessage failed (${result.status}): ${result.description || 'unknown'}`, {
        status: result.status,
        retryable: result.status === 429 || result.status >= 500 || result.status === 0,
      })
    }
  }
  return true
}
