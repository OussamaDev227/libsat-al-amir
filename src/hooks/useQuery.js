import { useCallback, useEffect, useState } from 'react'

// Tiny cached fetch hook. Each key is fetched once per TTL and shared by
// every component that asks for it; no data library needed for this size.
const cache = new Map()
const TTL = 60_000

function load(key, fetcher, force = false) {
  const hit = cache.get(key)
  if (!force && hit && (hit.promise || (!hit.error && Date.now() - hit.at < TTL))) return hit
  const entry = { at: Date.now(), data: hit?.data, error: null, promise: null }
  entry.promise = fetcher()
    .then((data) => {
      entry.data = data
      entry.error = null
    })
    .catch((error) => {
      entry.error = error
    })
    .finally(() => {
      entry.promise = null
      entry.at = Date.now()
    })
  cache.set(key, entry)
  return entry
}

export function useQuery(key, fetcher, { enabled = true } = {}) {
  const [, setTick] = useState(0)
  const rerender = useCallback(() => setTick((n) => n + 1), [])

  useEffect(() => {
    if (!enabled || !key) return
    let alive = true
    const entry = load(key, fetcher)
    if (entry.promise) entry.promise.then(() => alive && rerender())
    else rerender()
    return () => {
      alive = false
    }
    // fetcher is intentionally excluded: the key identifies the data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled])

  const entry = key ? cache.get(key) : null
  const refetch = useCallback(() => {
    const e = load(key, fetcher, true)
    rerender()
    return e.promise?.then(rerender)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return {
    data: entry?.data,
    error: entry?.error || null,
    loading: enabled && (!entry || (entry.promise && entry.data === undefined)),
    refetch,
  }
}
