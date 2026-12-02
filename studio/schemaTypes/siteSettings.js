import { imageWithAlt } from './shared.js'

export const siteSettings = {
  name: 'siteSettings',
  title: 'إعدادات المتجر',
  type: 'document',
  groups: [
    { name: 'home', title: 'الواجهة', default: true },
    { name: 'contact', title: 'التواصل' },
    { name: 'sizes', title: 'دليل المقاسات' },
  ],
  fields: [
    {
      ...imageWithAlt('heroImage', 'صورة الواجهة الرئيسية', {
        description: 'صورة عمودية عالية الجودة لولد يرتدي إحدى قطع المتجر (يُفضّل 1600×2000 بكسل على الأقل).',
      }),
      group: 'home',
    },
    { name: 'heroCaption', title: 'تعليق الصورة', description: 'مثال: بدلة ثلاثية كحلية، مقاس 6 سنوات', type: 'string', group: 'home' },
    { name: 'heroProduct', title: 'المنتج الظاهر في الصورة', description: 'اختياري: يربط التعليق بصفحة المنتج.', type: 'reference', to: [{ type: 'product' }], group: 'home' },
    { name: 'introTitle', title: 'عنوان التعريف بالمتجر', type: 'string', group: 'home' },
    { name: 'introText', title: 'نص التعريف بالمتجر', type: 'text', rows: 4, group: 'home' },
    {
      name: 'assurances',
      title: 'وعود المتجر',
      description: 'ثلاث نقاط قصيرة عن الدفع والتوصيل والخدمة. اكتب فقط ما تلتزمون به فعلاً.',
      type: 'array',
      group: 'home',
      validation: (r) => r.max(4),
      of: [
        {
          type: 'object',
          name: 'assurance',
          fields: [
            { name: 'title', title: 'العنوان', type: 'string', validation: (r) => r.required() },
            { name: 'text', title: 'الشرح', type: 'string' },
          ],
        },
      ],
    },
    {
      name: 'deliveryNote',
      title: 'ملاحظة التوصيل',
      description: 'نص قصير يظهر في السلة وصفحة المنتج. الأسعار نفسها تُدار في "إدارة التوصيل". مثال: تُحسب حسب الولاية وطريقة التوصيل عند إتمام الطلب.',
      type: 'string',
      group: 'home',
    },
    { name: 'phone', title: 'رقم الهاتف', type: 'string', group: 'contact' },
    { name: 'whatsapp', title: 'رقم واتساب', description: 'بالصيغة الدولية بدون + مثال: 213555123456', type: 'string', group: 'contact', validation: (r) => r.regex(/^\d{8,15}$/).error('أرقام فقط، بالصيغة الدولية بدون +') },
    { name: 'instagram', title: 'رابط إنستغرام', type: 'url', group: 'contact' },
    { name: 'facebook', title: 'رابط فيسبوك', type: 'url', group: 'contact' },
    { name: 'tiktok', title: 'رابط تيك توك', type: 'url', group: 'contact' },
    { name: 'city', title: 'المدينة / عنوان المحل', type: 'string', group: 'contact' },
    {
      name: 'sizeGuide',
      title: 'جدول المقاسات',
      description: 'القياسات الفعلية لقطعكم. يظهر في صفحة دليل المقاسات وفي كل منتج.',
      type: 'array',
      group: 'sizes',
      of: [
        {
          type: 'object',
          name: 'sizeRow',
          fields: [
            { name: 'size', title: 'المقاس', type: 'string', validation: (r) => r.required() },
            { name: 'age', title: 'العمر', type: 'string' },
            { name: 'heightCm', title: 'الطول (سم)', description: 'مثال: 110-116', type: 'string' },
            { name: 'chestCm', title: 'محيط الصدر (سم)', type: 'string' },
            { name: 'waistCm', title: 'محيط الخصر (سم)', type: 'string' },
          ],
          preview: { select: { title: 'size', subtitle: 'age' }, prepare: ({ title, subtitle }) => ({ title: `مقاس ${title}`, subtitle }) },
        },
      ],
    },
    { name: 'sizeGuideNote', title: 'نصيحة المقاسات', type: 'text', rows: 2, group: 'sizes' },
  ],
  preview: { prepare: () => ({ title: 'إعدادات المتجر' }) },
}
