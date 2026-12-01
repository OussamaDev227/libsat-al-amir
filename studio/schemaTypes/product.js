import { activeField, imageWithAlt, slugField } from './shared.js'

const sizeVariant = {
  name: 'sizeVariant',
  title: 'مقاس',
  type: 'object',
  fields: [
    {
      name: 'label',
      title: 'المقاس',
      description: 'كما يظهر للزبون. مثال: 6 أو 6Y',
      type: 'string',
      validation: (r) => r.required(),
    },
    { name: 'age', title: 'العمر المناسب', description: 'مثال: 6 سنوات أو 5-6 سنوات', type: 'string' },
    {
      name: 'heightCm',
      title: 'طول الطفل (سم)',
      description: 'اختياري. يساعد الأولياء على اختيار المقاس الصحيح.',
      type: 'number',
      validation: (r) => r.min(50).max(190),
    },
    {
      name: 'stock',
      title: 'الكمية المتوفرة',
      description: 'ضع 0 إذا نفد هذا المقاس. سيظهر للزبون "نفد".',
      type: 'number',
      initialValue: 0,
      validation: (r) => r.required().integer().min(0),
    },
  ],
  preview: {
    select: { label: 'label', age: 'age', stock: 'stock' },
    prepare: ({ label, age, stock }) => ({
      title: `مقاس ${label}${age ? ` (${age})` : ''}`,
      subtitle: stock > 0 ? `المتوفر: ${stock}` : 'نفد',
    }),
  },
}

const colorOption = {
  name: 'colorOption',
  title: 'لون',
  type: 'object',
  fields: [
    { name: 'name', title: 'اسم اللون', type: 'string', validation: (r) => r.required() },
    {
      name: 'hex',
      title: 'رمز اللون',
      description: 'مثال: #1F2A44 (يُستعمل لعرض دائرة اللون)',
      type: 'string',
      validation: (r) => r.regex(/^#([0-9a-fA-F]{6})$/, { name: 'hex' }).error('اكتب الرمز بالشكل #RRGGBB'),
    },
  ],
  preview: { select: { title: 'name', subtitle: 'hex' } },
}

export const product = {
  name: 'product',
  title: 'المنتجات',
  type: 'document',
  groups: [
    { name: 'main', title: 'الأساسيات', default: true },
    { name: 'media', title: 'الصور' },
    { name: 'stock', title: 'المقاسات والمخزون' },
    { name: 'display', title: 'العرض' },
  ],
  fields: [
    { name: 'name', title: 'اسم المنتج', type: 'string', group: 'main', validation: (r) => r.required().max(90) },
    { ...slugField('name'), group: 'main' },
    { name: 'sku', title: 'المرجع (SKU)', description: 'رمز داخلي للمنتج. مثال: LA-SU-101', type: 'string', group: 'main', validation: (r) => r.required().max(40) },
    {
      name: 'category',
      title: 'التصنيف',
      type: 'reference',
      to: [{ type: 'category' }],
      group: 'main',
      validation: (r) => r.required(),
    },
    {
      name: 'occasions',
      title: 'المناسبات',
      description: 'اختياري: تظهر القطعة في صفحة كل مناسبة مختارة.',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'occasion' }] }],
      group: 'main',
    },
    {
      name: 'price',
      title: 'السعر (د.ج)',
      type: 'number',
      group: 'main',
      validation: (r) => r.required().integer().positive(),
    },
    {
      name: 'discountPrice',
      title: 'السعر بعد التخفيض (د.ج)',
      description: 'اتركه فارغاً إذا لا يوجد تخفيض. يجب أن يكون أقل من السعر الأصلي.',
      type: 'number',
      group: 'main',
      validation: (r) =>
        r.integer().positive().custom((value, ctx) => {
          if (value == null) return true
          return value < (ctx.document?.price ?? 0) ? true : 'سعر التخفيض يجب أن يكون أقل من السعر الأصلي.'
        }),
    },
    {
      name: 'description',
      title: 'الوصف',
      description: 'اشرح القصّة، القماش، وما يميّز القطعة.',
      type: 'text',
      rows: 6,
      group: 'main',
      validation: (r) => r.required().min(20),
    },
    {
      name: 'details',
      title: 'تفاصيل وعناية',
      description: 'نقاط قصيرة: القماش، عدد القطع، طريقة الغسيل…',
      type: 'array',
      of: [{ type: 'string' }],
      group: 'main',
    },
    { ...imageWithAlt('mainImage', 'الصورة الرئيسية'), group: 'media', validation: (r) => r.required() },
    {
      name: 'gallery',
      title: 'صور إضافية',
      description: 'اسحب الصور لإعادة ترتيبها.',
      type: 'array',
      of: [imageWithAlt('image', 'صورة')],
      options: { layout: 'grid' },
      group: 'media',
    },
    {
      name: 'ageRange',
      title: 'الفئة العمرية',
      type: 'object',
      group: 'stock',
      options: { columns: 2 },
      fields: [
        { name: 'from', title: 'من (سنة)', type: 'number', validation: (r) => r.min(0).max(16) },
        { name: 'to', title: 'إلى (سنة)', type: 'number', validation: (r) => r.min(0).max(16) },
      ],
    },
    {
      name: 'sizes',
      title: 'المقاسات والمخزون',
      description: 'أضف كل مقاس مع الكمية المتوفرة منه. المخزون الإجمالي = مجموع كميات المقاسات.',
      type: 'array',
      of: [sizeVariant],
      group: 'stock',
      validation: (r) =>
        r.required().min(1).custom((rows) => {
          const labels = (rows || []).map((s) => (s.label || '').trim())
          return new Set(labels).size === labels.length ? true : 'يوجد مقاس مكرر.'
        }),
    },
    {
      name: 'colors',
      title: 'الألوان المتوفرة',
      description: 'اختياري. اتركه فارغاً إذا كانت القطعة بلون واحد.',
      type: 'array',
      of: [colorOption],
      group: 'stock',
    },
    { ...activeField, group: 'display' },
    { name: 'isFeatured', title: 'قطعة مميزة', description: 'تظهر في الواجهة ضمن "المختارات".', type: 'boolean', initialValue: false, group: 'display' },
    {
      name: 'isBestSeller',
      title: 'الأكثر طلباً',
      description: 'يحدده التاجر يدوياً (المتجر لا يحفظ سجل الطلبات).',
      type: 'boolean',
      initialValue: false,
      group: 'display',
    },
    {
      name: 'createdAt',
      title: 'تاريخ الإضافة',
      description: 'يُستعمل لترتيب "وصل حديثاً".',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      group: 'display',
    },
    {
      name: 'seoDescription',
      title: 'وصف لمحركات البحث',
      description: 'اختياري، 160 حرفاً كحد أقصى. إن تُرك فارغاً يُستعمل بداية الوصف.',
      type: 'text',
      rows: 2,
      group: 'display',
      validation: (r) => r.max(160),
    },
  ],
  orderings: [
    { title: 'الأحدث', name: 'createdDesc', by: [{ field: 'createdAt', direction: 'desc' }] },
    { title: 'السعر تصاعدياً', name: 'priceAsc', by: [{ field: 'price', direction: 'asc' }] },
  ],
  preview: {
    select: { title: 'name', sku: 'sku', price: 'price', media: 'mainImage', active: 'isActive', sizes: 'sizes' },
    prepare({ title, sku, price, media, active, sizes }) {
      const stock = (sizes || []).reduce((n, s) => n + (s.stock || 0), 0)
      return {
        title: `${active === false ? '⏸ ' : ''}${title || 'منتج بلا اسم'}`,
        subtitle: [sku, price ? `${price} د.ج` : null, `المخزون: ${stock}`].filter(Boolean).join(' | '),
        media,
      }
    },
  },
}
