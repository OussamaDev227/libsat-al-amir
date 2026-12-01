import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Notice } from '../components/Controls.jsx'
import CartLines from '../features/cart/CartLines.jsx'
import { useCart } from '../features/cart/CartContext.jsx'
import { useCartValidation } from '../features/cart/useCartValidation.js'
import { newSubmissionId, submitOrder } from '../features/checkout/submit-order.js'
import { useSettings } from '../features/products/hooks.js'
import { formatDZD } from '../../shared/money.js'
import { LIMITS, validateCustomer } from '../../shared/order-rules.js'
import { WILAYAS, wilayaLabel } from '../../shared/wilayas.js'
import { useSeo } from '../hooks/useSeo.js'

const FIELDS = ['fullName', 'phone', 'wilaya', 'commune', 'address']

function Field({ id, label, error, hint, optional, children }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
        {optional && <span className="ms-1 font-normal text-stone">(اختياري)</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-sm text-stone">{hint}</p>}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  )
}

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart()
  const { issues, ok: cartOk, checking, error: cartError, recheck } = useCartValidation()
  const { data: settings } = useSettings()
  const navigate = useNavigate()
  useSeo({ title: 'إتمام الطلب', noindex: true })

  const [values, setValues] = useState({ fullName: '', phone: '', wilaya: '', commune: '', address: '', notes: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [website, setWebsite] = useState('') // honeypot
  const startedAt = useRef(Date.now())
  const submissionId = useRef(newSubmissionId())
  const formRef = useRef(null)

  // Fresh stock & prices when arriving at checkout.
  useEffect(() => {
    recheck?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (items.length === 0 && !submitting) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="font-display text-3xl">لا توجد قطع في السلة</h1>
        <p className="mt-3 text-stone">أضيفوا قطعة واحدة على الأقل لإتمام الطلب.</p>
        <Link to="/shop" className="btn btn-ink mt-8">تصفّح القطع</Link>
      </div>
    )
  }

  const update = (key) => (e) => {
    const v = e.target.value
    setValues((s) => ({ ...s, [key]: v }))
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }))
  }

  const validateField = (key) => () => {
    if (!values[key]) return
    const { errors: all } = validateCustomer(values)
    setErrors((er) => ({ ...er, [key]: all[key] }))
  }

  const focusFirstError = (errs) => {
    const first = FIELDS.find((f) => errs[f])
    if (first) formRef.current?.querySelector(`[name="${first}"]`)?.focus()
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setServerError(null)
    const check = validateCustomer(values)
    if (!check.ok) {
      setErrors(check.errors)
      focusFirstError(check.errors)
      return
    }
    if (!cartOk) {
      setServerError('عدّل القطع المشار إليها في ملخص الطلب قبل الإرسال.')
      return
    }
    setSubmitting(true)
    const result = await submitOrder({
      customer: values,
      items,
      submissionId: submissionId.current,
      startedAt: startedAt.current,
      website,
    })
    if (result.ok) {
      const summary = { orderNumber: result.orderNumber, total: result.total, phone: check.value.phone, name: check.value.fullName, lines: result.lines }
      try {
        sessionStorage.setItem('libsat-al-amir:last-order', JSON.stringify(summary))
      } catch {
        /* not essential */
      }
      navigate(`/order/${result.orderNumber}`, { replace: true, state: summary })
      clear()
      return
    }
    setSubmitting(false)
    if (result.fields) {
      setErrors(result.fields)
      focusFirstError(result.fields)
    }
    if (result.code === 'cart_changed') recheck?.()
    setServerError(result.error)
  }

  const describedBy = (id) => (errors[id] ? `${id}-error` : undefined)

  return (
    <div className="container-x pt-10 pb-24 lg:pt-14">
      <nav aria-label="مسار التصفح" className="mb-4 text-sm text-stone">
        <Link to="/cart" className="hover:text-ink">السلة</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span>إتمام الطلب</span>
      </nav>
      <h1 className="font-display text-3xl">إتمام الطلب</h1>
      <p className="mt-2 max-w-[60ch] text-stone">الدفع نقداً عند الاستلام. بعد الإرسال نتصل بكم لتأكيد المقاس والعنوان وتكلفة التوصيل.</p>

      <div className="mt-10 grid gap-12 lg:grid-cols-12">
        <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6 lg:col-span-7" aria-busy={submitting}>
          <fieldset className="space-y-6" disabled={submitting}>
            <legend className="mb-2 font-display text-2xl">معلومات التوصيل</legend>

            <Field id="fullName" label="الاسم الكامل" error={errors.fullName}>
              <input id="fullName" name="fullName" autoComplete="name" className="field" value={values.fullName} onChange={update('fullName')} onBlur={validateField('fullName')} aria-invalid={!!errors.fullName} aria-describedby={describedBy('fullName')} maxLength={LIMITS.name[1]} required />
            </Field>

            <Field id="phone" label="رقم الهاتف" error={errors.phone} hint="سنتصل بكم على هذا الرقم لتأكيد الطلب.">
              <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="0555 12 34 56" className="field text-right" value={values.phone} onChange={update('phone')} onBlur={validateField('phone')} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'phone-error' : 'phone-hint'} maxLength={20} required />
            </Field>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field id="wilaya" label="الولاية" error={errors.wilaya}>
                <select id="wilaya" name="wilaya" className="field" value={values.wilaya} onChange={update('wilaya')} aria-invalid={!!errors.wilaya} aria-describedby={describedBy('wilaya')} required>
                  <option value="">اختر الولاية</option>
                  {WILAYAS.map((w) => (
                    <option key={w.code} value={w.code}>{wilayaLabel(w)}</option>
                  ))}
                </select>
              </Field>
              <Field id="commune" label="البلدية" error={errors.commune}>
                <input id="commune" name="commune" autoComplete="address-level2" className="field" value={values.commune} onChange={update('commune')} onBlur={validateField('commune')} aria-invalid={!!errors.commune} aria-describedby={describedBy('commune')} maxLength={LIMITS.commune[1]} required />
              </Field>
            </div>

            <Field id="address" label="العنوان الكامل" error={errors.address} hint="الحي، الشارع، رقم العمارة أو المنزل، وأي علامة تسهّل الوصول.">
              <textarea id="address" name="address" rows={3} autoComplete="street-address" className="field" value={values.address} onChange={update('address')} onBlur={validateField('address')} aria-invalid={!!errors.address} aria-describedby={errors.address ? 'address-error' : 'address-hint'} maxLength={LIMITS.address[1]} required />
            </Field>

            <Field id="notes" label="ملاحظات" optional hint="مثلاً: طول الطفل، موعد المناسبة، أو وقت مناسب للاتصال.">
              <textarea id="notes" name="notes" rows={3} className="field" value={values.notes} onChange={update('notes')} aria-describedby="notes-hint" maxLength={LIMITS.notes} />
            </Field>

            {/* Honeypot: hidden from people, tempting for bots. */}
            <div aria-hidden="true" className="absolute -start-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="website">Website</label>
              <input id="website" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
          </fieldset>

          {serverError && <Notice tone="error">{serverError}</Notice>}

          <div className="border-t border-line pt-6">
            <button type="submit" className="btn btn-ink w-full sm:w-auto sm:min-w-72" disabled={submitting || checking || !cartOk}>
              {submitting ? 'جارٍ إرسال الطلب…' : `تأكيد الطلب: ${formatDZD(subtotal)}`}
            </button>
            <p className="mt-3 text-sm text-stone">
              بالضغط على "تأكيد الطلب" يصل طلبكم مباشرة إلى المتجر. لا يتم حجز القطع إلا بعد اتصالنا بكم وتأكيد الطلب.
            </p>
          </div>
        </form>

        <aside className="lg:col-span-5" aria-label="ملخص الطلب">
          <div className="border border-line bg-white/50 p-6 lg:sticky lg:top-28">
            <h2 className="font-display text-2xl">ملخص الطلب</h2>
            {cartError && <Notice tone="error" className="mt-4">تعذّر التحقق من توفر القطع. أعد تحميل الصفحة.</Notice>}
            <div className="mt-2">
              <CartLines issues={issues} editable={false} compact />
            </div>
            {!cartOk && !checking && !cartError && (
              <p className="mt-2 text-sm text-alert">
                بعض القطع تحتاج تعديلاً. <Link to="/cart" className="underline">عدّل السلة</Link>
              </p>
            )}
            <dl className="mt-4 space-y-3 border-t border-line pt-4">
              <div className="flex justify-between"><dt>مجموع القطع</dt><dd className="num">{formatDZD(subtotal)}</dd></div>
              <div className="flex justify-between gap-6 text-sm text-stone"><dt className="shrink-0">التوصيل</dt><dd className="text-end">{settings?.deliveryNote}</dd></div>
              <div className="flex items-baseline justify-between border-t border-line pt-3 text-lg font-medium">
                <dt>المجموع</dt>
                <dd className="num">{formatDZD(subtotal)}</dd>
              </div>
            </dl>
            <Link to="/cart" className="mt-4 inline-block text-sm text-stone underline underline-offset-4">تعديل السلة</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
