// إدارة التوصيل: one singleton document holding a row per wilaya.
//
// Why ONE document with an array (and not 69 documents):
//  - a bulk change is a single atomic transaction and a single "Publish", so
//    customers never see half of a price update;
//  - drafts work natively: edits stay in the draft until the merchant publishes;
//  - 69 rows is far below Sanity's array/document size limits;
//  - uniqueness of wilaya codes is checked in one place.
//
// The merchant never sees this raw structure: DeliveryManager (custom input)
// renders a searchable table with inline editing and bulk tools.
import { MAX_DELIVERY_PRICE, rateProblems } from '../../shared/delivery.js'
import { WILAYAS } from '../../shared/wilayas.js'
import { DeliveryManager } from '../components/delivery/DeliveryManager.jsx'

const price = (name, title) => ({
  name,
  title,
  type: 'number',
  validation: (r) => r.integer().min(0).max(MAX_DELIVERY_PRICE).error(`السعر عدد صحيح بالدينار بين 0 و ${MAX_DELIVERY_PRICE}.`),
})

const wilayaRate = {
  name: 'wilayaRate',
  title: 'ولاية',
  type: 'object',
  fields: [
    {
      name: 'wilayaCode',
      title: 'رمز الولاية',
      type: 'number',
      readOnly: true,
      validation: (r) => r.required().integer().min(1).max(WILAYAS.length),
    },
    { name: 'wilayaName', title: 'الولاية', type: 'string', readOnly: true },
    { name: 'active', title: 'التوصيل إلى الولاية', type: 'boolean', initialValue: false },
    { name: 'homeEnabled', title: 'التوصيل إلى المنزل مفعّل', type: 'boolean', initialValue: false },
    price('homePrice', 'سعر التوصيل إلى المنزل (د.ج)'),
    { name: 'deskEnabled', title: 'التوصيل إلى المكتب مفعّل', type: 'boolean', initialValue: false },
    price('deskPrice', 'سعر التوصيل إلى المكتب (د.ج)'),
    {
      name: 'notes',
      title: 'ملاحظة التوصيل',
      description: 'تظهر للزبون عند اختيار هذه الولاية. مثال: التوصيل يستغرق 3 إلى 5 أيام.',
      type: 'text',
      rows: 2,
      validation: (r) => r.max(200),
    },
    { name: 'updatedAt', title: 'آخر تعديل', type: 'datetime', readOnly: true },
  ],
  preview: {
    select: { code: 'wilayaCode', name: 'wilayaName', home: 'homePrice', desk: 'deskPrice' },
    prepare: ({ code, name, home, desk }) => ({ title: `${String(code).padStart(2, '0')} ${name}`, subtitle: `منزل: ${home ?? '—'} | مكتب: ${desk ?? '—'}` }),
  },
}

const snapshotRow = {
  name: 'wilayaRateSnapshot',
  type: 'object',
  fields: [
    { name: 'wilayaCode', type: 'number' },
    { name: 'active', type: 'boolean' },
    { name: 'homeEnabled', type: 'boolean' },
    { name: 'homePrice', type: 'number' },
    { name: 'deskEnabled', type: 'boolean' },
    { name: 'deskPrice', type: 'number' },
  ],
}

export const deliverySettings = {
  name: 'deliverySettings',
  title: 'إدارة التوصيل',
  type: 'document',
  components: { input: DeliveryManager },
  // Publishing is blocked while a row is inconsistent (duplicate wilaya,
  // negative price, method enabled without a price…).
  validation: (rule) =>
    rule.custom((doc) => {
      const problems = rateProblems(doc?.rates || [])
      return problems.length ? problems.map((p) => ({ message: p.message, path: ['rates', ...p.path] })) : true
    }),
  fields: [
    { name: 'title', title: 'العنوان', type: 'string', initialValue: 'إدارة التوصيل', hidden: true },
    {
      name: 'rates',
      title: 'أسعار التوصيل حسب الولاية',
      type: 'array',
      of: [wilayaRate],
      hidden: true, // edited through the DeliveryManager table
    },
    {
      name: 'defaults',
      title: 'الإعدادات الافتراضية للولايات الجديدة',
      description:
        'تُستعمل فقط عند إضافة ولاية غير موجودة في الجدول (مثلاً بعد تقسيم إداري جديد). لا تغيّر أبداً أسعار الولايات الموجودة. إذا تُرك السعر فارغاً تبقى الولاية الجديدة غير متاحة حتى تحددوا سعرها.',
      type: 'object',
      options: { collapsible: true, collapsed: true },
      fields: [
        price('homePrice', 'سعر التوصيل إلى المنزل (د.ج)'),
        price('deskPrice', 'سعر التوصيل إلى المكتب (د.ج)'),
        { name: 'homeEnabled', title: 'تفعيل التوصيل إلى المنزل', type: 'boolean', initialValue: false },
        { name: 'deskEnabled', title: 'تفعيل التوصيل إلى المكتب', type: 'boolean', initialValue: false },
        { name: 'active', title: 'تفعيل التوصيل إلى الولاية الجديدة مباشرة', type: 'boolean', initialValue: false },
      ],
    },
    {
      // Written by the bulk tools so the latest bulk change can be undone.
      name: 'lastBulk',
      title: 'آخر تعديل جماعي',
      type: 'object',
      hidden: true,
      fields: [
        { name: 'at', type: 'datetime' },
        { name: 'label', type: 'string' },
        { name: 'before', type: 'array', of: [snapshotRow] },
      ],
    },
  ],
  preview: { prepare: () => ({ title: 'إدارة التوصيل' }) },
}
