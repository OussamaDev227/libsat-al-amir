import { set, unset } from 'sanity'
import { SNAPSHOT_FIELDS, isValidPrice, methodStatus } from '../../../shared/delivery.js'
import { formatAmount } from '../../../shared/money.js'
import { toLatinDigits } from '../../../shared/text.js'

export const DOC_TYPE = 'deliverySettings'

export const dzd = (n) => (isValidPrice(n) ? `${formatAmount(n)} د.ج` : '—')

export const rowPath = (row, field) => ['rates', { _key: row._key }, ...(field ? [field] : [])]

/** set/unset a field of one row and stamp its "last updated" time. */
export function fieldPatches(row, field, value, now = new Date().toISOString()) {
  return [value === null || value === undefined ? unset(rowPath(row, field)) : set(value, rowPath(row, field)), set(now, rowPath(row, 'updatedAt'))]
}

/** Patches for a planned bulk change + the snapshot that allows undo. */
export function bulkPatches(rows, plan, label, snapshot) {
  const now = new Date().toISOString()
  const byCode = new Map(rows.map((r) => [Number(r.wilayaCode), r]))
  const patches = []
  const touched = new Set()
  for (const c of plan.changes) {
    const row = byCode.get(c.code)
    patches.push(set(c.after, rowPath(row, c.field)))
    if (!touched.has(c.code)) {
      patches.push(set(now, rowPath(row, 'updatedAt')))
      touched.add(c.code)
    }
  }
  const before = snapshot.map(({ _key, ...s }) => ({
    _key,
    _type: 'wilayaRateSnapshot',
    ...Object.fromEntries(Object.entries(s).filter(([, v]) => v !== null)),
  }))
  patches.push(set({ at: now, label, before }, ['lastBulk']))
  return patches
}

/** Restores the rows saved before the latest bulk change, then forgets it. */
export function undoPatches(rows, lastBulk) {
  const now = new Date().toISOString()
  const byCode = new Map(rows.map((r) => [Number(r.wilayaCode), r]))
  const patches = []
  for (const snap of lastBulk?.before || []) {
    const row = byCode.get(Number(snap.wilayaCode))
    if (!row) continue
    for (const f of SNAPSHOT_FIELDS) {
      const v = snap[f] ?? null
      patches.push(v === null ? unset(rowPath(row, f)) : set(v, rowPath(row, f)))
    }
    patches.push(set(now, rowPath(row, 'updatedAt')))
  }
  patches.push(unset(['lastBulk']))
  return patches
}

/** Rows the undo would actually change, for its preview. */
export function undoPreview(rows, lastBulk) {
  const byCode = new Map(rows.map((r) => [Number(r.wilayaCode), r]))
  return (lastBulk?.before || [])
    .map((snap) => {
      const row = byCode.get(Number(snap.wilayaCode))
      if (!row) return null
      const fields = SNAPSHOT_FIELDS.filter((f) => (row[f] ?? null) !== (snap[f] ?? null)).map((f) => ({ field: f, now: row[f] ?? null, restored: snap[f] ?? null }))
      return fields.length ? { code: Number(snap.wilayaCode), name: row.wilayaName, fields } : null
    })
    .filter(Boolean)
}

/** Overall state of a row, for the status badge. */
export function rowState(row) {
  const home = methodStatus(row, 'home') === 'available'
  const desk = methodStatus(row, 'desk') === 'available'
  if (home || desk) return { available: true, label: home && desk ? 'منزل ومكتب' : home ? 'منزل فقط' : 'مكتب فقط' }
  if (row.active !== true) return { available: false, label: 'معطّلة' }
  return { available: false, label: 'بلا سعر مفعّل' }
}

export const parseAmount = (text, { decimals = false } = {}) => {
  const t = toLatinDigits(text).replace(decimals ? /[^\d.]/g : /[^\d]/g, '')
  return decimals ? t.replace(/(\..*)\./g, '$1') : t
}

export const FIELD_LABELS = {
  active: 'الولاية',
  homeEnabled: 'المنزل (تفعيل)',
  homePrice: 'سعر المنزل',
  deskEnabled: 'المكتب (تفعيل)',
  deskPrice: 'سعر المكتب',
}

export function formatFieldValue(field, v) {
  if (field.endsWith('Price')) return dzd(v)
  return v ? 'مفعّل' : 'معطّل'
}

const dateFmt = new Intl.DateTimeFormat('ar-DZ-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })
export const formatDate = (iso) => {
  try {
    return iso ? dateFmt.format(new Date(iso)) : ''
  } catch {
    return ''
  }
}
