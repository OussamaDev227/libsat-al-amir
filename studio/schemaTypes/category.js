import { activeField, imageWithAlt, orderField, slugField } from './shared.js'

export const category = {
  name: 'category',
  title: 'التصنيفات',
  type: 'document',
  fields: [
    { name: 'name', title: 'اسم التصنيف', description: 'مثال: بدلات رسمية', type: 'string', validation: (r) => r.required().max(40) },
    slugField('name'),
    { name: 'description', title: 'وصف قصير', type: 'text', rows: 3, validation: (r) => r.max(220) },
    imageWithAlt('image', 'صورة التصنيف'),
    orderField,
    activeField,
  ],
  orderings: [{ title: 'ترتيب العرض', name: 'displayOrder', by: [{ field: 'displayOrder', direction: 'asc' }] }],
  preview: {
    select: { title: 'name', media: 'image', active: 'isActive', order: 'displayOrder' },
    prepare: ({ title, media, active, order }) => ({
      title: `${active === false ? '⏸ ' : ''}${title}`,
      subtitle: `الترتيب: ${order ?? '-'}`,
      media,
    }),
  },
}

export const occasion = {
  name: 'occasion',
  title: 'المناسبات',
  type: 'document',
  description: 'مجموعات تسوّق حسب المناسبة: الأعراس، العيد، الحفلات…',
  fields: [
    { name: 'name', title: 'اسم المناسبة', type: 'string', validation: (r) => r.required().max(40) },
    slugField('name'),
    { name: 'description', title: 'جملة تعريفية', type: 'text', rows: 2, validation: (r) => r.max(160) },
    imageWithAlt('image', 'صورة المناسبة', { description: 'صورة عمودية لولد يرتدي طقماً لهذه المناسبة.' }),
    orderField,
    activeField,
  ],
  orderings: [{ title: 'ترتيب العرض', name: 'displayOrder', by: [{ field: 'displayOrder', direction: 'asc' }] }],
  preview: { select: { title: 'name', media: 'image' } },
}
