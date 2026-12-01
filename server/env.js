// Server-only configuration. Never import this file from src/ (browser code).

export function serverEnv() {
  const e = process.env
  return {
    sanityProjectId: e.SANITY_PROJECT_ID || e.VITE_SANITY_PROJECT_ID || '',
    sanityDataset: e.SANITY_DATASET || e.VITE_SANITY_DATASET || 'production',
    sanityApiVersion: e.SANITY_API_VERSION || e.VITE_SANITY_API_VERSION || '2025-02-19',
    // Optional: only needed if the dataset is private. Read-only "Viewer" token.
    sanityReadToken: e.SANITY_READ_TOKEN || '',
    telegramToken: e.TELEGRAM_BOT_TOKEN || '',
    telegramChatId: e.TELEGRAM_CHAT_ID || '',
    // Testing only: point at a local mock instead of the real Bot API.
    telegramApiBase: (e.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/+$/, ''),
    siteUrl: (e.SITE_URL || '').replace(/\/+$/, ''),
    allowedOrigins: (e.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean),
  }
}
