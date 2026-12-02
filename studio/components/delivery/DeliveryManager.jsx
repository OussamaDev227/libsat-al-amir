// إدارة التوصيل — custom document input for the "deliverySettings" singleton.
// Every edit is a normal Sanity patch on the DRAFT: nothing reaches customers
// until the merchant presses Publish. Bulk changes are previewed, confirmed,
// applied in one transaction and can be undone.
import { useCallback, useMemo, useState } from 'react'
import { Box, Button, Card, Flex, Select, Stack, Text, TextInput } from '@sanity/ui'
import { useToast } from '@sanity/ui/toast'
import { AddIcon } from '@sanity/icons/Add'
import { EditIcon } from '@sanity/icons/Edit'
import { PublishIcon } from '@sanity/icons/Publish'
import { SearchIcon } from '@sanity/icons/Search'
import { ToggleArrowRightIcon } from '@sanity/icons/ToggleArrowRight'
import { UndoIcon } from '@sanity/icons/Undo'
import { insert, setIfMissing, useEditState } from 'sanity'
import { diffRates, rateProblems, snapshotRows } from '../../../shared/delivery.js'
import { WILAYAS, formatWilayaCode, searchWilayas } from '../../../shared/wilayas.js'
import { AddMissingDialog, BulkPriceDialog, BulkToggleDialog, UndoDialog } from './BulkDialogs.jsx'
import { DOC_TYPE, bulkPatches, fieldPatches, formatDate, rowState, undoPatches } from './helpers.js'
import { RateTable } from './RateTable.jsx'

const FILTERS = [
  { id: 'all', label: 'كل الولايات', test: () => true },
  { id: 'active', label: 'المفعّلة', test: (r) => r.active === true },
  { id: 'inactive', label: 'غير المفعّلة', test: (r) => r.active !== true },
  { id: 'home', label: 'التوصيل إلى المنزل مفعّل', test: (r) => r.homeEnabled === true },
  { id: 'desk', label: 'التوصيل إلى المكتب مفعّل', test: (r) => r.deskEnabled === true },
  { id: 'attention', label: 'تحتاج مراجعة', test: (r, problems) => problems.has(r._key) || (r.active === true && !rowState(r).available) },
]

function PublishStatus({ documentId }) {
  const { draft, published, ready } = useEditState(documentId, DOC_TYPE)
  if (!ready) return null
  if (!draft) {
    return published ? (
      <Card padding={3} radius={2} tone="positive" border>
        <Text size={1}>كل الأسعار منشورة وظاهرة للزبائن.</Text>
      </Card>
    ) : null
  }
  const changes = diffRates(draft.rates, published?.rates)
  return (
    <Card padding={3} radius={2} tone="caution" border>
      <Flex gap={3} align="flex-start">
        <Text size={2}>
          <PublishIcon />
        </Text>
        <Stack gap={2}>
          <Text size={1} weight="semibold">
            {published ? 'تعديلات غير منشورة' : 'لم تُنشر إعدادات التوصيل بعد'}
            {changes.length ? `: ${changes.length} ${changes.length === 1 ? 'ولاية' : 'ولايات'}` : ''}
          </Text>
          {changes.length > 0 && (
            <Text size={1} muted>
              {changes.slice(0, 10).map((c) => c.name).join('، ')}
              {changes.length > 10 ? '…' : ''}
            </Text>
          )}
          <Text size={1}>
            الزبائن يرون الأسعار المنشورة فقط. اضغط زر <strong>Publish</strong> (نشر) أسفل الصفحة لتطبيق التعديلات على المتجر.
          </Text>
        </Stack>
      </Flex>
    </Card>
  )
}

export function DeliveryManager(props) {
  const { value, onChange, readOnly, renderDefault } = props
  const toast = useToast()
  const documentId = String(value?._id || 'deliverySettings').replace(/^drafts\./, '')

  const rows = useMemo(() => [...(value?.rates || [])].sort((a, b) => a.wilayaCode - b.wilayaCode), [value?.rates])
  const problems = useMemo(() => rateProblems(rows), [rows])
  const problemsByKey = useMemo(() => {
    const m = new Map()
    for (const p of problems) {
      const key = p.path?.[0]?._key
      if (!m.has(key)) m.set(key, [])
      m.get(key).push(p)
    }
    return m
  }, [problems])

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(() => new Set())
  const [dialog, setDialog] = useState(null)

  const visible = useMemo(() => {
    const codes = query.trim() ? new Set(searchWilayas(query).map((w) => w.code)) : null
    const f = FILTERS.find((x) => x.id === filter)
    return rows.filter((r) => (!codes || codes.has(r.wilayaCode)) && f.test(r, problemsByKey))
  }, [rows, query, filter, problemsByKey])

  const missingCount = WILAYAS.filter((w) => !rows.some((r) => r.wilayaCode === w.code)).length
  const available = rows.filter((r) => rowState(r).available).length
  const selectedCodes = useMemo(() => rows.filter((r) => selected.has(r.wilayaCode)).map((r) => r.wilayaCode), [rows, selected])

  const toggleOne = useCallback((code) => {
    setSelected((s) => {
      const n = new Set(s)
      n.has(code) ? n.delete(code) : n.add(code)
      return n
    })
  }, [])

  const patchRow = useCallback((row, field, v) => onChange(fieldPatches(row, field, v)), [onChange])

  const applyBulk = (plan, label) => {
    const codes = [...new Set(plan.changes.map((c) => c.code))]
    onChange(bulkPatches(rows, plan, label, snapshotRows(rows, codes)))
    setDialog(null)
    toast.push({ status: 'success', title: 'تم تطبيق التعديل كمسودة', description: `${label}. اضغط Publish لنشره في المتجر.`, duration: 8000 })
  }

  const undo = () => {
    onChange(undoPatches(rows, value.lastBulk))
    setDialog(null)
    toast.push({ status: 'success', title: 'تم التراجع عن آخر تعديل جماعي', description: 'اضغط Publish لنشر القيم المسترجعة.', duration: 8000 })
  }

  const addMissing = (newRows) => {
    onChange([setIfMissing([], ['rates']), insert(newRows, 'after', ['rates', -1])])
    setDialog(null)
    toast.push({ status: 'success', title: `تمت إضافة ${newRows.length} ولاية`, description: 'حدّدوا الأسعار ثم اضغطوا Publish.' })
  }

  if (!value?.rates?.length) {
    return (
      <div dir="rtl">
        <Stack gap={4}>
          <Card padding={5} radius={3} border tone="transparent">
            <Stack gap={4}>
              <Text size={3} weight="bold">ابدأ بإضافة ولايات التوصيل</Text>
              <Text size={1} muted>
                سيُنشأ جدول بالولايات الـ{WILAYAS.length} حسب التقسيم الإداري الرسمي. تبقى كل ولاية غير متاحة للزبائن حتى تُدخلوا سعرها وتفعّلوها.
              </Text>
              <Box>
                <Button icon={AddIcon} tone="primary" text={`إضافة الولايات الـ${WILAYAS.length}`} disabled={readOnly} onClick={() => setDialog('add')} />
              </Box>
            </Stack>
          </Card>
          {dialog === 'add' && <AddMissingDialog rows={rows} defaults={value?.defaults} onClose={() => setDialog(null)} onConfirm={addMissing} />}
          {renderDefault(props)}
        </Stack>
      </div>
    )
  }

  return (
    <Stack gap={5}>
      <div dir="rtl">
        <Stack gap={4}>
          <Stack gap={3}>
            <Text size={1} muted>
              {rows.length} ولاية في الجدول: {available} متاحة للزبائن، {rows.length - available} غير متاحة. الأسعار بالدينار الجزائري.
            </Text>
            <PublishStatus documentId={documentId} />
            {missingCount > 0 && (
              <Card padding={3} radius={2} tone="caution" border>
                <Flex gap={3} align="center" wrap="wrap" justify="space-between">
                  <Text size={1}>{missingCount} ولاية من التقسيم الرسمي غير موجودة في الجدول، فهي غير متاحة للزبائن.</Text>
                  <Button icon={AddIcon} mode="ghost" text="إضافة الولايات الناقصة" disabled={readOnly} onClick={() => setDialog('add')} />
                </Flex>
              </Card>
            )}
            {problems.length > 0 && (
              <Card padding={3} radius={2} tone="critical" border>
                <Text size={1}>
                  {problems.length} {problems.length === 1 ? 'مشكلة تمنع' : 'مشاكل تمنع'} النشر. اختر "تحتاج مراجعة" في التصفية لعرضها.
                </Text>
              </Card>
            )}
          </Stack>

          {/* Toolbar */}
          <Flex gap={2} wrap="wrap" align="center">
            <Box flex={1} style={{ minWidth: 200 }}>
              <TextInput icon={SearchIcon} placeholder="ابحث باسم الولاية أو رمزها" value={query} onChange={(e) => setQuery(e.currentTarget.value)} clearButton={!!query} onClear={() => setQuery('')} aria-label="بحث عن ولاية" />
            </Box>
            <Box style={{ minWidth: 180 }}>
              <Select value={filter} onChange={(e) => setFilter(e.currentTarget.value)} aria-label="تصفية الولايات">
                {FILTERS.map((f) => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </Select>
            </Box>
          </Flex>

          <Card padding={2} radius={2} tone={selected.size ? 'primary' : 'transparent'} border>
            <Flex gap={2} wrap="wrap" align="center">
              <Text size={1} weight="semibold" style={{ paddingInline: 6 }}>
                {selected.size ? `${selected.size} محددة` : 'التحديد:'}
              </Text>
              <Button mode="bleed" fontSize={1} padding={2} text={`تحديد المعروض (${visible.length})`} onClick={() => setSelected(new Set([...selected, ...visible.map((r) => r.wilayaCode)]))} />
              <Button mode="bleed" fontSize={1} padding={2} text="تحديد كل المفعّلة" onClick={() => setSelected(new Set(rows.filter((r) => r.active === true).map((r) => r.wilayaCode)))} />
              {selected.size > 0 && <Button mode="bleed" fontSize={1} padding={2} text="إلغاء التحديد" onClick={() => setSelected(new Set())} />}
              <Box flex={1} />
              <Button icon={EditIcon} tone="primary" fontSize={1} padding={2} text="تعديل الأسعار جماعياً" disabled={readOnly} onClick={() => setDialog('price')} />
              <Button icon={ToggleArrowRightIcon} mode="ghost" fontSize={1} padding={2} text="تفعيل / تعطيل" disabled={readOnly || !selected.size} onClick={() => setDialog('toggle')} />
            </Flex>
          </Card>

          {value?.lastBulk?.label && (
            <Flex gap={2} align="center" wrap="wrap">
              <Text size={1} muted>
                آخر تعديل جماعي: {value.lastBulk.label}، {formatDate(value.lastBulk.at)}
              </Text>
              <Button icon={UndoIcon} mode="bleed" tone="caution" fontSize={1} padding={2} text="تراجع عن آخر تعديل جماعي" disabled={readOnly} onClick={() => setDialog('undo')} />
            </Flex>
          )}

          {visible.length === 0 ? (
            <Card padding={5} radius={2} border tone="transparent">
              <Stack gap={3}>
                <Text size={1} align="center">لا توجد ولاية تطابق البحث أو التصفية.</Text>
                <Flex justify="center">
                  <Button mode="ghost" text="عرض كل الولايات" onClick={() => { setQuery(''); setFilter('all') }} />
                </Flex>
              </Stack>
            </Card>
          ) : (
            <RateTable rows={visible} selected={selected} onSelect={toggleOne} onPatch={patchRow} problemsByKey={problemsByKey} readOnly={readOnly} />
          )}

          <Text size={0} muted>
            السعر 0 يعني توصيلاً مجانياً. السعر الفارغ يعني أن الطريقة غير متاحة. ولاية رمزها {formatWilayaCode(59)} وما بعده: ولايات قانون 26-06 لسنة 2026.
          </Text>
        </Stack>

        {dialog === 'price' && <BulkPriceDialog rows={rows} selectedCodes={selectedCodes} onClose={() => setDialog(null)} onApply={applyBulk} />}
        {dialog === 'toggle' && <BulkToggleDialog rows={rows} selectedCodes={selectedCodes} onClose={() => setDialog(null)} onApply={applyBulk} />}
        {dialog === 'undo' && value?.lastBulk && <UndoDialog rows={rows} lastBulk={value.lastBulk} onClose={() => setDialog(null)} onConfirm={undo} />}
        {dialog === 'add' && <AddMissingDialog rows={rows} defaults={value?.defaults} onClose={() => setDialog(null)} onConfirm={addMissing} />}
      </div>
      {renderDefault(props)}
    </Stack>
  )
}

