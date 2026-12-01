// Field helpers reused across the schemas.

/** Keeps Arabic letters, Latin letters and digits so slugs work in both scripts. */
export function slugify(input) {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[ً-ٟـ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96)
}

export const slugField = (source = 'name') => ({
  name: 'slug',
  title: 'رابط الصفحة (Slug)',
  description: 'يُولَّد تلقائياً من الاسم. يُفضّل الأحرف اللاتينية مثل: navy-suit',
  type: 'slug',
  options: { source, slugify, maxLength: 96 },
  validation: (r) => r.required().error('اضغط "Generate" لتوليد الرابط.'),
})

export const imageWithAlt = (name, title, extra = {}) => ({
  name,
  title,
  type: 'image',
  options: { hotspot: true },
  fields: [
    {
      name: 'alt',
      title: 'وصف الصورة',
      description: 'جملة قصيرة تصف الصورة لمحركات البحث وقارئات الشاشة. مثال: طفل يرتدي بدلة كحلية ثلاثية',
      type: 'string',
    },
  ],
  ...extra,
})

export const activeField = {
  name: 'isActive',
  title: 'ظاهر في المتجر',
  description: 'أطفئه لإخفاء العنصر من المتجر دون حذفه.',
  type: 'boolean',
  initialValue: true,
}

export const orderField = {
  name: 'displayOrder',
  title: 'ترتيب العرض',
  description: 'الرقم الأصغر يظهر أولاً.',
  type: 'number',
  initialValue: 10,
  validation: (r) => r.integer().min(0),
}
