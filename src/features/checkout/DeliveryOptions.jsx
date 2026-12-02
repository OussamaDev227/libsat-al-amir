import { Notice } from '../../components/Controls.jsx'
import { formatDZD } from '../../../shared/money.js'

/**
 * Delivery method choice for the selected wilaya. Shows only the methods the
 * merchant enabled AND priced for that wilaya; if none, explains that delivery
 * is unavailable (and the form refuses to submit).
 */
export default function DeliveryOptions({ wilaya, destination, loading, error, onRetry, value, onChange, fieldError, phone }) {
  if (!wilaya) {
    return <p className="text-sm text-stone">اختاروا الولاية لعرض طرق التوصيل المتاحة وأسعارها.</p>
  }
  if (error) {
    return (
      <Notice tone="error">
        تعذّر تحميل أسعار التوصيل.{' '}
        <button type="button" className="underline underline-offset-4" onClick={onRetry}>
          أعد المحاولة
        </button>
      </Notice>
    )
  }
  if (loading || !destination) {
    return <p className="text-sm text-stone" aria-live="polite">جارٍ تحميل أسعار التوصيل إلى {wilaya.name}…</p>
  }
  if (!destination.available) {
    return (
      <Notice tone="error">
        <p className="font-medium">التوصيل غير متاح حالياً إلى ولاية {wilaya.name}.</p>
        <p className="mt-1">
          لا يمكن إرسال الطلب إلى هذه الولاية الآن.
          {phone ? (
            <>
              {' '}للاستفسار اتصلوا بنا على <a href={`tel:${phone}`} className="num underline" dir="ltr">{phone}</a>.
            </>
          ) : null}
        </p>
      </Notice>
    )
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-labelledby="delivery-legend" aria-describedby={fieldError ? 'delivery-error' : undefined}>
        {destination.methods.map((m) => {
          const checked = value === m.method
          return (
            <label
              key={m.method}
              className={`flex cursor-pointer flex-col justify-between gap-4 border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bronze ${
                checked ? 'border-ink bg-ink text-ivory' : fieldError ? 'border-alert' : 'border-line bg-white/50 hover:border-stone'
              }`}
            >
              <input type="radio" name="delivery" value={m.method} checked={checked} onChange={() => onChange(m.method)} className="sr-only" />
              <span>
                <span className="block font-medium">{m.label}</span>
                <span className={`mt-1 block text-sm ${checked ? 'text-ivory/70' : 'text-stone'}`}>{m.hint}</span>
              </span>
              <span className="num text-2xl">{m.price === 0 ? 'مجاني' : formatDZD(m.price)}</span>
            </label>
          )
        })}
      </div>
      {destination.notes && <p className="mt-3 text-sm text-stone">{destination.notes}</p>}
      {fieldError && (
        <p id="delivery-error" className="field-error">
          {fieldError}
        </p>
      )}
    </div>
  )
}
