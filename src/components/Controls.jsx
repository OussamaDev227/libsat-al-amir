import Icon from './Icon.jsx'

export function QuantityStepper({ value, onChange, max = 10, min = 1, label = 'الكمية', size = 'md' }) {
  const h = size === 'sm' ? 'h-10' : 'h-12'
  return (
    <div className={`inline-flex ${h} items-stretch border border-line bg-white/60`} role="group" aria-label={label}>
      <button
        type="button"
        className="grid w-10 place-items-center text-ink hover:bg-linen disabled:opacity-30"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="زيادة الكمية"
      >
        <Icon name="plus" size={18} />
      </button>
      <output className="num grid w-10 place-items-center border-x border-line text-base" aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className="grid w-10 place-items-center text-ink hover:bg-linen disabled:opacity-30"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label="إنقاص الكمية"
      >
        <Icon name="minus" size={18} />
      </button>
    </div>
  )
}

export function ColorPicker({ colors, value, onChange, invalid = false }) {
  return (
    <fieldset>
      <legend className="sr-only">اختر اللون</legend>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => {
          const checked = value === c.name
          return (
            <label
              key={c._key || c.name}
              className={`flex min-h-11 cursor-pointer items-center gap-2.5 border px-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bronze ${
                checked ? 'border-ink bg-ink text-ivory' : invalid ? 'border-alert' : 'border-line hover:border-stone'
              }`}
            >
              <input type="radio" name="color" value={c.name} checked={checked} onChange={() => onChange(c.name)} className="sr-only" />
              {c.hex && <span className="size-4 rounded-full border border-ink/20" style={{ background: c.hex }} aria-hidden="true" />}
              {c.name}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function Notice({ tone = 'info', children, className = '' }) {
  const tones = {
    info: 'border-line bg-linen/60 text-ink',
    error: 'border-alert/40 bg-alert/5 text-alert',
    ok: 'border-ok/30 bg-ok/5 text-ok',
  }
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-3 border px-4 py-3 text-sm ${tones[tone]} ${className}`}>
      {tone === 'error' && <Icon name="alert" size={18} className="mt-0.5 shrink-0" />}
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function LoadError({ onRetry, message = 'تعذّر تحميل المنتجات. تحقّق من الاتصال ثم أعد المحاولة.' }) {
  return (
    <div className="py-16 text-center">
      <p className="text-stone">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-line mt-5" onClick={onRetry}>
          إعادة التحميل
        </button>
      )}
    </div>
  )
}
