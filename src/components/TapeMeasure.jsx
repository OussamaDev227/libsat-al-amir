// The tailor's tape: the store's signature device. Used vertically beside
// the hero portrait and horizontally to map sizes to a child's height.

/** Vertical tape (cm) — decorative, animates its ticks once on load. */
export function VerticalTape({ from = 80, to = 150, className = '' }) {
  const ticks = []
  for (let cm = to; cm >= from; cm--) ticks.push(cm)
  return (
    <div className={`flex w-12 shrink-0 flex-col justify-between border-x border-gold-deep/40 bg-ink-soft py-2 ${className}`} aria-hidden="true">
      {ticks.map((cm, i) => {
        const major = cm % 10 === 0
        const mid = cm % 5 === 0
        return (
          <div key={cm} className="relative flex h-0 items-center">
            <span
              className="tape-tick block h-px bg-gold-deep"
              style={{ width: major ? 18 : mid ? 12 : 6, animationDelay: `${300 + i * 9}ms`, opacity: major ? 1 : 0.7 }}
            />
            {major && <span className="num absolute start-6 text-[10px] leading-none text-gold/90">{cm}</span>}
          </div>
        )
      })}
    </div>
  )
}

/**
 * Horizontal height scale with size markers placed at each size's height.
 * rows: [{ size, age, height }] where height is a number in cm.
 */
export function HeightScale({ rows, from, to, tone = 'ink' }) {
  const valid = rows.filter((r) => Number.isFinite(r.height))
  if (valid.length < 2) return null
  const min = from ?? Math.floor((Math.min(...valid.map((r) => r.height)) - 6) / 10) * 10
  const max = to ?? Math.ceil((Math.max(...valid.map((r) => r.height)) + 6) / 10) * 10
  const pos = (h) => ((h - min) / (max - min)) * 100
  const ticks = []
  for (let cm = min; cm <= max; cm++) ticks.push(cm)
  const onInk = tone === 'ink'

  return (
    <figure className="w-full" aria-label="مقاسات المتجر حسب طول الطفل">
      <div className="relative h-24" dir="ltr">
        {/* size markers */}
        {valid.map((r) => (
          <div key={r.size} className="absolute bottom-10 flex -translate-x-1/2 flex-col items-center" style={{ left: `${pos(r.height)}%` }}>
            <span className={`font-display text-xl leading-none ${onInk ? 'text-gold-light' : 'text-ink'}`}>{r.size}</span>
            <span className={`mt-1 h-5 w-px ${onInk ? 'bg-gold' : 'bg-bronze'}`} />
          </div>
        ))}
        {/* tape */}
        <div className={`absolute inset-x-0 bottom-0 h-10 border-y ${onInk ? 'border-gold-deep/50 bg-ink-soft' : 'border-line bg-linen'}`}>
          {ticks.map((cm) => {
            const major = cm % 10 === 0
            const mid = cm % 5 === 0
            return (
              <span
                key={cm}
                className={`absolute top-0 w-px ${onInk ? 'bg-gold-deep' : 'bg-stone/60'}`}
                style={{ left: `${pos(cm)}%`, height: major ? 16 : mid ? 10 : 5 }}
              />
            )
          })}
          {ticks
            .filter((cm) => cm % 10 === 0 && cm !== min && cm !== max)
            .map((cm) => (
              <span key={`l${cm}`} className={`num absolute bottom-1 -translate-x-1/2 text-[10px] ${onInk ? 'text-gold/80' : 'text-stone'}`} style={{ left: `${pos(cm)}%` }}>
                {cm}
              </span>
            ))}
        </div>
      </div>
      <figcaption className={`mt-2 text-xs ${onInk ? 'text-ivory/55' : 'text-stone'}`}>طول الطفل بالسنتيمتر</figcaption>
    </figure>
  )
}

/** "110-116" -> 113 ; "116" -> 116 */
export function midHeight(value) {
  const nums = String(value ?? '')
    .match(/\d+(\.\d+)?/g)
    ?.map(Number)
  if (!nums?.length) return NaN
  return nums.reduce((a, b) => a + b, 0) / nums.length
}
