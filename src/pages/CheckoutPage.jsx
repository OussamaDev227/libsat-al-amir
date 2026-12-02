import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Notice } from '../components/Controls.jsx'
import SearchSelect from '../components/SearchSelect.jsx'
import Sheet from '../components/Sheet.jsx'
import CartLines from '../features/cart/CartLines.jsx'
import { useCart } from '../features/cart/CartContext.jsx'
import { useCartValidation } from '../features/cart/useCartValidation.js'
import DeliveryOptions from '../features/checkout/DeliveryOptions.jsx'
import { newSubmissionId, submitOrder } from '../features/checkout/submit-order.js'
import { useDeliveryConfig } from '../features/delivery/delivery-api.js'
import { useSettings } from '../features/products/hooks.js'
import { formatDZD } from '../../shared/money.js'
import { LIMITS } from '../../shared/order-rules.js'
import { validateCustomer } from '../../shared/customer-rules.js'
import { communesOf, searchCommunes } from '../../shared/communes.js'
import { destination as destinationOf, METHODS } from '../../shared/delivery.js'
import { WILAYAS, findWilaya, searchWilayas, wilayaLabel } from '../../shared/wilayas.js'
import { useSeo } from '../hooks/useSeo.js'

const FIELDS = ['fullName', 'phone', 'wilaya', 'commune', 'address', 'delivery']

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

const filterWilayas = (options, query) => {
  const byValue = new Map(options.map((o) => [o.value, o]))
  return searchWilayas(query).map((w) => byValue.get(String(w.code))).filter(Boolean)
}

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart()
  const { issues, ok: cartOk, checking, error: cartError, recheck } = useCartValidation()
  const { data: settings } = useSettings()
  const delivery = useDeliveryConfig()
  const navigate = useNavigate()
  useSeo({ title: 'إتمام الطلب', noindex: true })

  const [values, setValues] = useState({ fullName: '', phone: '', wilaya: '', commune: '', address: '', notes: '' })
  const [method, setMethod] = useState('')
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [priceChange, setPriceChange] = useState(null)
  const [website, setWebsite] = useState('') // honeypot
  const startedAt = useRef(Date.now())
  const submissionId = useRef(newSubmissionId())
  const formRef = useRef(null)

  // Fresh stock, prices and delivery settings every time checkout opens.
  useEffect(() => {
    recheck?.()
    delivery.refetch()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const wilaya = findWilaya(values.wilaya)
  const config = delivery.data
  const destination = useMemo(() => (config && wilaya ? destinationOf(config, wilaya.code) : null), [config, wilaya])
  const chosen = destination?.methods.find((m) => m.method === method) || null
  const fee = chosen ? chosen.price : null
  const total = fee === null ? null : subtotal + fee
  const unavailable = !!(wilaya && destination && !destination.available)

  // If fresh settings no longer offer the chosen method, the customer must choose again.
  useEffect(() => {
    if (method && destination && !chosen) setMethod('')
  }, [method, destination, chosen])

  const wilayaOptions = useMemo(
    () =>
      WILAYAS.map((w) => ({
        value: String(w.code),
        label: wilayaLabel(w),
        hint: config && !destinationOf(config, w.code).available ? 'التوصيل غير متاح' : null,
      })),
    [config],
  )
  const communeList = useMemo(() => (wilaya ? communesOf(wilaya.code) : []), [wilaya])
  const communeOptions = useMemo(() => communeList.map((c) => ({ value: String(c.id), label: c.name })), [communeList])
  const filterCommunes = useCallback(
    (options, query) => {
      const hits = new Set(searchCommunes(communeList, query).map((c) => String(c.id)))
      return options.filter((o) => hits.has(o.value))
    },
    [communeList],
  )

  if (items.length === 0 && !submitting) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="font-display text-3xl">لا توجد قطع في السلة</h1>
        <p className="mt-3 text-stone">أضيفوا قطعة واحدة على الأقل لإتمام الطلب.</p>
        <Link to="/shop" className="btn btn-ink mt-8">تصفّح القطع</Link>
      </div>
    )
  }

  const clearErrors = (...keys) => setErrors((er) => (keys.some((k) => er[k]) ? { ...er, ...Object.fromEntries(keys.map((k) => [k, undefined])) } : er))

  const update = (key) => (e) => {
    const v = e.target.value
    setValues((s) => ({ ...s, [key]: v }))
    clearErrors(key)
  }

  // Changing the wilaya resets the commune and the delivery method.
  const chooseWilaya = (code) => {
    if (code === values.wilaya) return
    setValues((s) => ({ ...s, wilaya: code, commune: '' }))
    setMethod('')
    setServerError(null)
    clearErrors('wilaya', 'commune', 'delivery')
  }

  const validateField = (key) => () => {
    if (!values[key]) return
    const { errors: all } = validateCustomer(values)
    setErrors((er) => ({ ...er, [key]: all[key] }))
  }

  const deliveryError = () => {
    if (!wilaya) return undefined
    if (unavailable) return `التوصيل غير متاح حالياً إلى ولاية ${wilaya.name}.`
    if (!destination) return 'انتظروا تحميل أسعار التوصيل.'
    if (!chosen) return 'اختاروا طريقة التوصيل.'
    return undefined
  }

  const focusFirstError = (errs) => {
    const first = FIELDS.find((f) => errs[f])
    if (first) formRef.current?.querySelector(`[name="${first}"]`)?.focus()
  }

  const send = async ({ deliveryFee, expectedSubtotal }) => {
    setSubmitting(true)
    setServerError(null)
    const check = validateCustomer(values)
    const result = await submitOrder({
      customer: values,
      delivery: { method, fee: deliveryFee },
      expectedSubtotal,
      items,
      submissionId: submissionId.current,
      startedAt: startedAt.current,
      website,
    })
    if (result.ok) {
      const summary = {
        orderNumber: result.orderNumber,
        subtotal: result.subtotal,
        deliveryFee: result.deliveryFee,
        total: result.total,
        delivery: result.delivery,
        destination: result.destination,
        phone: check.value.phone,
        name: check.value.fullName,
        lines: result.lines,
      }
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
    if (result.code === 'price_changed' && result.quote) {
      // Never charge a different total silently: show both and ask again.
      setPriceChange({ quote: result.quote, shown: result.shown, message: result.error })
      delivery.refetch()
      recheck?.()
      return
    }
    if (result.code === 'delivery_unavailable') delivery.refetch()
    if (result.code === 'cart_changed') recheck?.()
    if (result.fields) {
      setErrors(result.fields)
      focusFirstError(result.fields)
    }
    setServerError(result.error)
  }

  const onSubmit = (e) => {
    e.preventDefault()
    if (submitting) return
    setServerError(null)
    const check = validateCustomer(values)
    const errs = { ...check.errors, delivery: deliveryError() }
    if (!wilaya) errs.delivery = undefined
    if (Object.values(errs).some(Boolean)) {
      setErrors(errs)
      focusFirstError(errs)
      return
    }
    if (!cartOk) {
      setServerError('عدّل القطع المشار إليها في ملخص الطلب قبل الإرسال.')
      return
    }
    send({ deliveryFee: fee, expectedSubtotal: subtotal })
  }

  const describedBy = (id, hint) => (errors[id] ? `${id}-error` : hint ? `${id}-hint` : undefined)

  return (
    <div className="container-x pt-10 pb-24 lg:pt-14">
      <nav aria-label="مسار التصفح" className="mb-4 text-sm text-stone">
        <Link to="/cart" className="hover:text-ink">السلة</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span>إتمام الطلب</span>
      </nav>
      <h1 className="font-display text-3xl">إتمام الطلب</h1>
      <p className="mt-2 max-w-[60ch] text-stone">الدفع نقداً عند الاستلام. بعد الإرسال نتصل بكم لتأكيد المقاس والعنوان.</p>

      <div className="mt-10 grid gap-12 lg:grid-cols-12">
        <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-10 lg:col-span-7" aria-busy={submitting}>
          <fieldset className="space-y-6" disabled={submitting}>
            <legend className="mb-2 font-display text-2xl">من يستلم الطلب</legend>
            <Field id="fullName" label="الاسم الكامل" error={errors.fullName}>
              <input id="fullName" name="fullName" autoComplete="name" className="field" value={values.fullName} onChange={update('fullName')} onBlur={validateField('fullName')} aria-invalid={!!errors.fullName} aria-describedby={describedBy('fullName')} maxLength={LIMITS.name[1]} required />
            </Field>
            <Field id="phone" label="رقم الهاتف" error={errors.phone} hint="سنتصل بكم على هذا الرقم لتأكيد الطلب.">
              <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="0555 12 34 56" className="field text-right" value={values.phone} onChange={update('phone')} onBlur={validateField('phone')} aria-invalid={!!errors.phone} aria-describedby={describedBy('phone', true)} maxLength={20} required />
            </Field>
          </fieldset>

          <fieldset className="space-y-6" disabled={submitting}>
            <legend className="mb-2 font-display text-2xl">عنوان التوصيل</legend>
            <div className="grid gap-6 sm:grid-cols-2">
              <Field id="wilaya" label="الولاية" error={errors.wilaya} hint="ابحثوا بالاسم أو بالرمز، مثلاً: وهران أو 31">
                <SearchSelect
                  id="wilaya"
                  name="wilaya"
                  options={wilayaOptions}
                  value={values.wilaya}
                  onChange={chooseWilaya}
                  filter={filterWilayas}
                  placeholder="اختر الولاية"
                  invalid={!!errors.wilaya}
                  describedBy={describedBy('wilaya', true)}
                  emptyText="لا توجد ولاية بهذا الاسم أو الرمز."
                />
              </Field>
              <Field id="commune" label="البلدية" error={errors.commune}>
                <SearchSelect
                  key={values.wilaya /* fresh list for each wilaya */}
                  id="commune"
                  name="commune"
                  options={communeOptions}
                  value={values.commune}
                  onChange={(v) => {
                    setValues((s) => ({ ...s, commune: v }))
                    clearErrors('commune')
                  }}
                  filter={filterCommunes}
                  placeholder={wilaya ? `ابحث في بلديات ${wilaya.name}` : 'اختر الولاية أولاً'}
                  disabled={!wilaya}
                  invalid={!!errors.commune}
                  describedBy={describedBy('commune')}
                  emptyText="لا توجد بلدية بهذا الاسم في هذه الولاية."
                />
              </Field>
            </div>
            <Field id="address" label="العنوان الكامل" error={errors.address} hint="الحي، الشارع، رقم العمارة أو المنزل، وأي علامة تسهّل الوصول.">
              <textarea id="address" name="address" rows={3} autoComplete="street-address" className="field" value={values.address} onChange={update('address')} onBlur={validateField('address')} aria-invalid={!!errors.address} aria-describedby={describedBy('address', true)} maxLength={LIMITS.address[1]} required />
            </Field>
          </fieldset>

          <fieldset disabled={submitting}>
            <legend id="delivery-legend" className="mb-4 font-display text-2xl">طريقة التوصيل</legend>
            <DeliveryOptions
              wilaya={wilaya}
              destination={destination}
              loading={delivery.loading}
              error={delivery.error && !config}
              onRetry={delivery.refetch}
              value={method}
              onChange={(m) => {
                setMethod(m)
                clearErrors('delivery')
                setServerError(null)
              }}
              fieldError={errors.delivery}
              phone={settings?.phone}
            />
          </fieldset>

          <fieldset disabled={submitting}>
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
            {/* On small screens the summary sits below the form: repeat the breakdown here. */}
            {total !== null && (
              <dl className="mb-5 space-y-1.5 text-sm lg:hidden" aria-hidden="true">
                <div className="flex justify-between"><dt className="text-stone">مجموع القطع</dt><dd className="num">{formatDZD(subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-stone">التوصيل ({METHODS[method].short})</dt><dd className="num">{fee === 0 ? 'مجاني' : formatDZD(fee)}</dd></div>
                <div className="flex justify-between text-base font-medium"><dt>المجموع النهائي</dt><dd className="num">{formatDZD(total)}</dd></div>
              </dl>
            )}
            <button type="submit" className="btn btn-ink w-full sm:w-auto sm:min-w-72" disabled={submitting || checking || !cartOk || unavailable}>
              {submitting ? 'جارٍ إرسال الطلب…' : total !== null ? `تأكيد الطلب: ${formatDZD(total)}` : 'تأكيد الطلب'}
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
            <dl className="mt-4 space-y-3 border-t border-line pt-4" aria-live="polite">
              <div className="flex justify-between gap-6">
                <dt>مجموع القطع</dt>
                <dd className="num">{formatDZD(subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-6">
                <dt className="shrink-0">
                  التوصيل
                  {chosen && (
                    <span className="block text-sm text-stone">
                      {METHODS[method].short}، {wilaya.name}
                    </span>
                  )}
                </dt>
                <dd className={chosen ? 'num' : 'text-end text-sm text-stone'}>
                  {chosen ? (fee === 0 ? 'مجاني' : formatDZD(fee)) : unavailable ? 'غير متاح لهذه الولاية' : 'يظهر بعد اختيار الولاية وطريقة التوصيل'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-line pt-3 text-lg font-medium">
                <dt>{total !== null ? 'المجموع النهائي' : 'المجموع قبل التوصيل'}</dt>
                <dd key={total ?? subtotal} className="num value-flash">{formatDZD(total ?? subtotal)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-sm text-stone">الدفع نقداً عند الاستلام. التوصيل يُحسب مرة واحدة للطلب كله.</p>
            <Link to="/cart" className="mt-4 inline-block text-sm text-stone underline underline-offset-4">تعديل السلة</Link>
          </div>
        </aside>
      </div>

      <Sheet
        open={!!priceChange}
        onClose={() => setPriceChange(null)}
        title="راجعوا المجموع الجديد"
        side="center"
        footer={
          priceChange && (
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                className="btn btn-ink"
                onClick={() => {
                  const q = priceChange.quote
                  setPriceChange(null)
                  send({ deliveryFee: q.deliveryFee, expectedSubtotal: q.subtotal })
                }}
              >
                تأكيد الطلب: {formatDZD(priceChange.quote.total)}
              </button>
              <button type="button" className="btn btn-line" onClick={() => setPriceChange(null)}>
                رجوع إلى الطلب
              </button>
            </div>
          )
        }
      >
        {priceChange && (
          <div className="space-y-5 px-5 py-6">
            <p>{priceChange.message}</p>
            <dl className="space-y-3">
              {[
                ['مجموع القطع', priceChange.shown?.subtotal, priceChange.quote.subtotal],
                ['التوصيل', priceChange.shown?.deliveryFee, priceChange.quote.deliveryFee],
                ['المجموع النهائي', priceChange.shown?.total, priceChange.quote.total],
              ].map(([label, before, after]) => (
                <div key={label} className={`flex items-baseline justify-between gap-6 ${label === 'المجموع النهائي' ? 'border-t border-line pt-3 text-lg font-medium' : ''}`}>
                  <dt>{label}</dt>
                  <dd className="flex items-baseline gap-3">
                    {before !== after && before != null && (
                      <s className="num text-sm text-stone">
                        <span className="sr-only">السابق: </span>
                        {formatDZD(before)}
                      </s>
                    )}
                    <span className="num">{formatDZD(after)}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-stone">لن يُرسل الطلب إلا بعد تأكيدكم للمجموع الجديد.</p>
          </div>
        )}
      </Sheet>
    </div>
  )
}
