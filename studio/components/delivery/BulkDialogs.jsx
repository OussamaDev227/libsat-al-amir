import { useMemo, useState } from 'react'
import { Box, Button, Card, Checkbox, Dialog, Flex, Grid, Label, Radio, Select, Stack, Text, TextInput } from '@sanity/ui'
import { WarningOutlineIcon } from '@sanity/icons/WarningOutline'
import {
  BULK_OPERATIONS,
  METHODS,
  SKIP_REASONS,
  TARGETS,
  TOGGLE_FIELDS,
  isValidPrice,
  missingWilayaRows,
  planBulkPriceChange,
  planBulkToggle,
} from '../../../shared/delivery.js'
import { formatWilayaCode } from '../../../shared/wilayas.js'
import { FIELD_LABELS, dzd, formatDate, formatFieldValue, parseAmount, undoPreview } from './helpers.js'

const Rtl = ({ children }) => <div dir="rtl">{children}</div>

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

function Field({ label, children }) {
  return (
    <Stack gap={2}>
      <Label size={1}>{label}</Label>
      {children}
    </Stack>
  )
}

function SkippedSummary({ skipped }) {
  if (!skipped.length) return null
  const groups = new Map()
  for (const s of skipped) {
    if (!groups.has(s.reason)) groups.set(s.reason, [])
    groups.get(s.reason).push(s)
  }
  return (
    <Card padding={3} radius={2} tone="transparent" border>
      <Stack gap={3}>
        <Text size={1} weight="semibold">
          لن يتغير ({skipped.length}):
        </Text>
        {[...groups].map(([reason, list]) => (
          <Text key={reason} size={1} muted>
            {SKIP_REASONS[reason] || reason}: {[...new Set(list.map((s) => s.name))].slice(0, 12).join('، ')}
            {new Set(list.map((s) => s.name)).size > 12 ? '…' : ''}
          </Text>
        ))}
      </Stack>
    </Card>
  )
}

function Errors({ errors }) {
  if (!errors.length) return null
  return (
    <Card padding={3} radius={2} tone="critical" border>
      <Stack gap={2}>
        <Flex gap={2} align="center">
          <WarningOutlineIcon />
          <Text size={1} weight="semibold">
            لا يمكن تطبيق هذا التعديل:
          </Text>
        </Flex>
        {errors.slice(0, 8).map((e, i) => (
          <Text key={i} size={1}>
            {e.message}
          </Text>
        ))}
      </Stack>
    </Card>
  )
}

function ConfirmFooter({ confirming, setConfirming, onClose, readyLabel, confirmText, warning, ok, onConfirm }) {
  if (!confirming) {
    return (
      <Flex gap={2} justify="flex-end" padding={3}>
        <Button mode="bleed" text="إلغاء" onClick={onClose} />
        <Button tone="primary" text={readyLabel} disabled={!ok} onClick={() => setConfirming(true)} />
      </Flex>
    )
  }
  return (
    <Stack gap={3} padding={3}>
      <Card padding={3} radius={2} tone="caution" border>
        <Text size={1}>{warning}</Text>
      </Card>
      <Flex gap={2} justify="flex-end">
        <Button mode="bleed" text="رجوع" onClick={() => setConfirming(false)} />
        <Button tone="positive" text={confirmText} onClick={onConfirm} />
      </Flex>
    </Stack>
  )
}

const DRAFT_NOTE = 'يُحفظ التعديل كمسودة ولا يراه الزبائن قبل الضغط على Publish (نشر). يمكنكم التراجع عنه بزر "تراجع عن آخر تعديل جماعي".'

// ── Bulk price adjustment ────────────────────────────────────────────────────

export function BulkPriceDialog({ rows, selectedCodes, onClose, onApply }) {
  const activeCodes = useMemo(() => rows.filter((r) => r.active === true).map((r) => r.wilayaCode), [rows])
  const [scope, setScope] = useState(selectedCodes.length ? 'selected' : 'active')
  const [target, setTarget] = useState('home')
  const [operation, setOperation] = useState('increase')
  const [amount, setAmount] = useState('')
  const [rounding, setRounding] = useState(10)
  const [includeDisabled, setIncludeDisabled] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const reset = (fn) => (v) => {
    setConfirming(false)
    fn(v)
  }

  const op = BULK_OPERATIONS.find((o) => o.id === operation)
  const codes = scope === 'selected' ? selectedCodes : activeCodes
  const plan = useMemo(
    () => (amount === '' ? null : planBulkPriceChange(rows, { codes, target, operation, amount: Number(amount), rounding, includeDisabled })),
    [rows, codes, target, operation, amount, rounding, includeDisabled],
  )
  const wilayaCount = plan ? new Set(plan.changes.map((c) => c.code)).size : 0

  const label = () => {
    const sign = { increase: '+', decrease: '−', percentUp: '+', percentDown: '−', set: '=' }[operation]
    const value = op.percent ? `${amount}%` : `${amount} د.ج`
    return `${sign}${value} على ${TARGETS[target].label.replace(' فقط', '')} (${plural(wilayaCount, 'ولاية', 'ولايات')})`
  }

  return (
    <Dialog id="bulk-price" header="تعديل الأسعار جماعياً" width={2} onClose={onClose} footer={
      <Rtl>
        <ConfirmFooter
          confirming={confirming}
          setConfirming={setConfirming}
          onClose={onClose}
          ok={!!plan?.ok}
          readyLabel={plan?.ok ? `متابعة: ${plural(plan.changes.length, 'سعر', 'أسعار')}` : 'متابعة'}
          warning={`سيتغير ${plural(plan?.changes.length || 0, 'سعر', 'أسعار')} في ${plural(wilayaCount, 'ولاية', 'ولايات')}. ${DRAFT_NOTE}`}
          confirmText="نعم، طبّق التعديل"
          onConfirm={() => onApply(plan, label())}
        />
      </Rtl>
    }>
      <Rtl>
        <Box padding={4}>
          <Stack gap={4}>
            <Field label="على أي ولايات؟">
              <Stack gap={2}>
                <Flex as="label" gap={2} align="center">
                  <Radio checked={scope === 'selected'} disabled={!selectedCodes.length} onChange={() => reset(setScope)('selected')} name="scope" />
                  <Text size={1}>الولايات المحددة في الجدول ({selectedCodes.length})</Text>
                </Flex>
                <Flex as="label" gap={2} align="center">
                  <Radio checked={scope === 'active'} onChange={() => reset(setScope)('active')} name="scope" />
                  <Text size={1}>كل الولايات المفعّلة ({activeCodes.length})</Text>
                </Flex>
              </Stack>
            </Field>

            <Grid columns={[1, 1, 2]} gap={3}>
              <Field label="طريقة التوصيل">
                <Select value={target} onChange={(e) => reset(setTarget)(e.currentTarget.value)}>
                  {Object.entries(TARGETS).map(([id, t]) => (
                    <option key={id} value={id}>{t.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="نوع التعديل">
                <Select value={operation} onChange={(e) => { reset(setOperation)(e.currentTarget.value); setAmount('') }}>
                  {BULK_OPERATIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label={op.percent ? 'النسبة (%)' : operation === 'set' ? 'السعر الجديد (د.ج)' : 'المبلغ (د.ج)'}>
                <TextInput
                  value={amount}
                  inputMode={op.percent ? 'decimal' : 'numeric'}
                  placeholder={op.percent ? 'مثال: 10' : 'مثال: 100'}
                  style={{ direction: 'ltr', textAlign: 'left' }}
                  onChange={(e) => reset(setAmount)(parseAmount(e.currentTarget.value, { decimals: op.percent }))}
                />
              </Field>
              {op.percent && (
                <Field label="تقريب النتيجة">
                  <Select value={String(rounding)} onChange={(e) => reset(setRounding)(Number(e.currentTarget.value))}>
                    <option value="10">إلى أقرب 10 د.ج</option>
                    <option value="50">إلى أقرب 50 د.ج</option>
                    <option value="1">بدون تقريب (1 د.ج)</option>
                  </Select>
                </Field>
              )}
            </Grid>

            <Flex as="label" gap={2} align="flex-start">
              <Checkbox checked={includeDisabled} onChange={() => reset(setIncludeDisabled)(!includeDisabled)} />
              <Stack gap={2}>
                <Text size={1}>تعديل الطرق المعطّلة والولايات غير المفعّلة أيضاً</Text>
                <Text size={0} muted>
                  بدون هذا الخيار تبقى أسعارها كما هي. التعديل لا يفعّل أي طريقة توصيل.
                </Text>
              </Stack>
            </Flex>

            {plan && <Errors errors={plan.errors} />}

            {plan?.changes.length > 0 && (
              <Stack gap={2}>
                <Text size={1} weight="semibold">
                  معاينة ({plural(plan.changes.length, 'سعر', 'أسعار')}):
                </Text>
                <Card radius={2} border style={{ maxHeight: 280, overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr>
                        {['الولاية', 'الطريقة', 'السعر الحالي', 'السعر الجديد'].map((h) => (
                          <th key={h} style={{ textAlign: 'right', padding: '8px 10px', borderBottom: '1px solid var(--card-border-color)', position: 'sticky', top: 0, background: 'var(--card-bg-color)' }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {plan.changes.map((c) => (
                        <tr key={`${c.code}-${c.field}`}>
                          <td style={{ padding: '6px 10px' }}>{formatWilayaCode(c.code)} {c.name}</td>
                          <td style={{ padding: '6px 10px' }}>{METHODS[c.method].short}</td>
                          <td style={{ padding: '6px 10px', fontVariantNumeric: 'tabular-nums' }}>{dzd(c.before)}</td>
                          <td style={{ padding: '6px 10px', fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{dzd(c.after)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              </Stack>
            )}

            {plan && plan.changes.length === 0 && plan.errors.length === 0 && (
              <Card padding={3} radius={2} tone="caution" border>
                <Text size={1}>لا يوجد أي سعر سيتغير بهذه الاختيارات.</Text>
              </Card>
            )}
            {plan && <SkippedSummary skipped={plan.skipped} />}
          </Stack>
        </Box>
      </Rtl>
    </Dialog>
  )
}

// ── Bulk enable / disable ────────────────────────────────────────────────────

export function BulkToggleDialog({ rows, selectedCodes, onClose, onApply }) {
  const [field, setField] = useState('active')
  const [value, setValue] = useState(true)
  const [confirming, setConfirming] = useState(false)
  const plan = useMemo(() => planBulkToggle(rows, { codes: selectedCodes, field, value }), [rows, selectedCodes, field, value])
  const verb = value ? 'تفعيل' : 'تعطيل'
  return (
    <Dialog id="bulk-toggle" header="تفعيل أو تعطيل جماعي" width={1} onClose={onClose} footer={
      <Rtl>
        <ConfirmFooter
          confirming={confirming}
          setConfirming={setConfirming}
          onClose={onClose}
          ok={plan.ok}
          readyLabel={`متابعة: ${plural(plan.changes.length, 'ولاية', 'ولايات')}`}
          warning={`${verb} ${TOGGLE_FIELDS[field]} في ${plural(plan.changes.length, 'ولاية', 'ولايات')}. ${DRAFT_NOTE}`}
          confirmText={`نعم، ${verb}`}
          onConfirm={() => onApply(plan, `${verb} ${TOGGLE_FIELDS[field]} (${plural(plan.changes.length, 'ولاية', 'ولايات')})`)}
        />
      </Rtl>
    }>
      <Rtl>
        <Box padding={4}>
          <Stack gap={4}>
            <Text size={1} muted>
              على الولايات المحددة ({selectedCodes.length}).
            </Text>
            <Grid columns={[1, 2]} gap={3}>
              <Field label="الإجراء">
                <Select value={value ? 'on' : 'off'} onChange={(e) => { setConfirming(false); setValue(e.currentTarget.value === 'on') }}>
                  <option value="on">تفعيل</option>
                  <option value="off">تعطيل</option>
                </Select>
              </Field>
              <Field label="ما الذي يتغير">
                <Select value={field} onChange={(e) => { setConfirming(false); setField(e.currentTarget.value) }}>
                  {Object.entries(TOGGLE_FIELDS).map(([id, l]) => (
                    <option key={id} value={id}>{l}</option>
                  ))}
                </Select>
              </Field>
            </Grid>
            {plan.changes.length > 0 && (
              <Text size={1}>
                سيتغير: {plan.changes.map((c) => c.name).join('، ')}
              </Text>
            )}
            {plan.changes.length === 0 && (
              <Card padding={3} radius={2} tone="caution" border>
                <Text size={1}>لا توجد ولاية ستتغير بهذا الاختيار.</Text>
              </Card>
            )}
            <SkippedSummary skipped={plan.skipped} />
          </Stack>
        </Box>
      </Rtl>
    </Dialog>
  )
}

// ── Undo the latest bulk change ──────────────────────────────────────────────

export function UndoDialog({ rows, lastBulk, onClose, onConfirm }) {
  const preview = useMemo(() => undoPreview(rows, lastBulk), [rows, lastBulk])
  return (
    <Dialog id="bulk-undo" header="التراجع عن آخر تعديل جماعي" width={1} onClose={onClose} footer={
      <Rtl>
        <Flex gap={2} justify="flex-end" padding={3}>
          <Button mode="bleed" text="إلغاء" onClick={onClose} />
          <Button tone="caution" text={preview.length ? `استرجاع ${plural(preview.length, 'ولاية', 'ولايات')}` : 'إزالة من السجل'} onClick={onConfirm} />
        </Flex>
      </Rtl>
    }>
      <Rtl>
        <Box padding={4}>
          <Stack gap={4}>
            <Text size={1}>
              {lastBulk.label} ({formatDate(lastBulk.at)})
            </Text>
            {preview.length === 0 ? (
              <Text size={1} muted>القيم الحالية مطابقة لما كانت عليه قبل هذا التعديل. لا يوجد ما يُسترجع.</Text>
            ) : (
              <Stack gap={3}>
                <Text size={1} muted>
                  ستعود هذه القيم إلى ما كانت عليه قبل التعديل. أي تعديل يدوي لاحق على نفس الخانات سيُستبدل.
                </Text>
                <Card radius={2} border padding={3} style={{ maxHeight: 280, overflowY: 'auto' }}>
                  <Stack gap={3}>
                    {preview.map((p) => (
                      <Text key={p.code} size={1}>
                        <strong>{formatWilayaCode(p.code)} {p.name}:</strong>{' '}
                        {p.fields.map((f) => `${FIELD_LABELS[f.field]} ${formatFieldValue(f.field, f.now)} ← ${formatFieldValue(f.field, f.restored)}`).join('، ')}
                      </Text>
                    ))}
                  </Stack>
                </Card>
              </Stack>
            )}
            <Text size={0} muted>{DRAFT_NOTE.split('. ')[0]}.</Text>
          </Stack>
        </Box>
      </Rtl>
    </Dialog>
  )
}

// ── Add official wilayas missing from the table ──────────────────────────────

export function AddMissingDialog({ rows, defaults, onClose, onConfirm }) {
  const newRows = useMemo(() => missingWilayaRows(rows, defaults || {}), [rows, defaults])
  const priced = newRows.filter((r) => r.active)
  const hasDefaults = isValidPrice(defaults?.homePrice) || isValidPrice(defaults?.deskPrice)
  return (
    <Dialog id="add-missing" header="إضافة الولايات الناقصة" width={1} onClose={onClose} footer={
      <Rtl>
        <Flex gap={2} justify="flex-end" padding={3}>
          <Button mode="bleed" text="إلغاء" onClick={onClose} />
          <Button tone="primary" text={`إضافة ${plural(newRows.length, 'ولاية', 'ولايات')}`} disabled={!newRows.length} onClick={() => onConfirm(newRows)} />
        </Flex>
      </Rtl>
    }>
      <Rtl>
        <Box padding={4}>
          <Stack gap={4}>
            <Text size={1}>{newRows.map((r) => `${formatWilayaCode(r.wilayaCode)} ${r.wilayaName}`).join('، ')}</Text>
            <Card padding={3} radius={2} tone={priced.length ? 'caution' : 'transparent'} border>
              <Text size={1}>
                {hasDefaults
                  ? `ستُضاف بالإعدادات الافتراضية: منزل ${dzd(defaults.homePrice)}${defaults.homeEnabled ? '' : ' (معطّل)'}، مكتب ${dzd(defaults.deskPrice)}${defaults.deskEnabled ? '' : ' (معطّل)'}${priced.length ? '، والتوصيل إليها مفعّل.' : '، والتوصيل إليها معطّل حتى تفعّلوه.'}`
                  : 'لا توجد إعدادات افتراضية: ستُضاف هذه الولايات بدون أسعار وغير متاحة للزبائن حتى تحددوا أسعارها وتفعّلوها.'}
              </Text>
            </Card>
            <Text size={0} muted>الولايات الموجودة في الجدول لن تتغير.</Text>
          </Stack>
        </Box>
      </Rtl>
    </Dialog>
  )
}
