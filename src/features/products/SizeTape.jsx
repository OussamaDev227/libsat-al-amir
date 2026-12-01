import { sizeInStock } from './product-utils.js'

/**
 * Size selector drawn as a length of tailor's tape: each size is a segment
 * with ticks along its bottom edge. Native radio inputs underneath, so
 * keyboard (arrow keys) and screen readers work as expected.
 */
export default function SizeTape({ sizes, value, onChange, name = 'size', invalid = false }) {
  return (
    <fieldset>
      <legend className="sr-only">اختر المقاس</legend>
      <div
        className={`flex flex-wrap border-y border-s bg-linen ${invalid ? 'border-alert' : 'border-line'}`}
        role="presentation"
      >
        {sizes.map((s) => {
          const out = !sizeInStock(s)
          const checked = value === s.label
          const low = !out && s.stock <= 2
          return (
            <label
              key={s._key || s.label}
              className={`relative flex min-h-[4.75rem] min-w-[3.5rem] flex-1 cursor-pointer flex-col items-center justify-start border-e pt-2.5 pb-5 text-center transition-colors ${
                invalid ? 'border-alert/40' : 'border-line'
              } ${checked ? 'bg-ink text-ivory' : out ? 'cursor-not-allowed text-stone/60' : 'text-ink hover:bg-ivory'} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bronze`}
            >
              <input
                type="radio"
                name={name}
                value={s.label}
                checked={checked}
                disabled={out}
                onChange={() => onChange(s.label)}
                className="sr-only"
                aria-describedby={`${name}-${s.label}-meta`}
              />
              <span className={`font-display text-xl leading-tight ${out ? 'line-through decoration-1' : ''}`}>{s.label}</span>
              <span id={`${name}-${s.label}-meta`} className={`text-[11px] leading-tight ${checked ? 'text-gold-light' : 'text-stone'}`}>
                {out ? 'نفد' : s.age || (low ? `بقي ${s.stock}` : '')}
              </span>
              {/* tape ticks */}
              <span className="pointer-events-none absolute inset-x-0 bottom-0 flex h-2.5 items-end justify-between px-1" aria-hidden="true">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className={`w-px ${checked ? 'bg-gold' : 'bg-stone/40'}`} style={{ height: i === 4 ? 10 : i % 2 ? 4 : 6 }} />
                ))}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
