// DEMO CATALOG — used ONLY while no Sanity project is configured
// (VITE_SANITY_PROJECT_ID / SANITY_PROJECT_ID empty). It lets you click
// through the full shopping flow locally. The storefront shows a visible
// "demo mode" banner whenever this data is in use. Products have no photos
// on purpose: real product photography must come from the merchant.

const sizes = (rows) =>
  rows.map(([label, age, heightCm, stock], i) => ({ _key: `s${i}`, label, age, heightCm, stock }))

export const DEMO_CATEGORIES = [
  { _id: 'demo-cat-suits', name: 'بدلات رسمية', slug: 'suits', description: 'بدلات بقطعتين وثلاث قطع، بقصّات مضبوطة على مقاس الصغار.', displayOrder: 1 },
  { _id: 'demo-cat-sets', name: 'أطقم المناسبات', slug: 'occasion-sets', description: 'أطقم كاملة متناسقة جاهزة للعرس والعيد.', displayOrder: 2 },
  { _id: 'demo-cat-blazers', name: 'سترات وجاكيتات', slug: 'blazers', description: 'سترات رسمية تُلبس مع القميص أو فوق الصدرية.', displayOrder: 3 },
  { _id: 'demo-cat-waistcoats', name: 'صدريات', slug: 'waistcoats', description: 'صدريات مفردة أو مع ربطة عنق مطابقة.', displayOrder: 4 },
  { _id: 'demo-cat-shirts', name: 'قمصان رسمية', slug: 'shirts', description: 'قمصان قطنية بياقة كلاسيكية أو ياقة فراشة.', displayOrder: 5 },
  { _id: 'demo-cat-trousers', name: 'سراويل رسمية', slug: 'trousers', description: 'سراويل بكسرة أمامية وخصر قابل للتعديل.', displayOrder: 6 },
].map((c) => ({ ...c, _type: 'category', image: null }))

export const DEMO_OCCASIONS = [
  { _id: 'demo-occ-wedding', name: 'الأعراس', slug: 'weddings', description: 'لحضور يليق بليلة العائلة الكبرى.', displayOrder: 1 },
  { _id: 'demo-occ-eid', name: 'العيد', slug: 'eid', description: 'إطلالة الصباح الأول من العيد.', displayOrder: 2 },
  { _id: 'demo-occ-ceremony', name: 'الحفلات والتكريم', slug: 'ceremonies', description: 'حفلات نهاية السنة، الختان، والتكريمات.', displayOrder: 3 },
].map((o) => ({ ...o, _type: 'occasion', image: null }))

const cat = (slug) => {
  const c = DEMO_CATEGORIES.find((x) => x.slug === slug)
  return { _id: c._id, name: c.name, slug: c.slug }
}
const occ = (...slugs) =>
  slugs.map((s) => {
    const o = DEMO_OCCASIONS.find((x) => x.slug === s)
    return { _id: o._id, name: o.name, slug: o.slug }
  })

export const DEMO_PRODUCTS = [
  {
    _id: 'demo-p1', name: 'بدلة ثلاثية كحلية بصدرية', slug: 'navy-three-piece', sku: 'LA-SU-101',
    price: 14500, discountPrice: null, category: cat('suits'), occasions: occ('weddings', 'eid'),
    ageRange: { from: 2, to: 12 }, isFeatured: true, isBestSeller: true, createdAt: '2026-11-20T10:00:00Z',
    colors: [{ _key: 'c1', name: 'كحلي', hex: '#1F2A44' }, { _key: 'c2', name: 'رمادي فحمي', hex: '#3A3B40' }],
    sizes: sizes([['2', 'سنتان', 92, 3], ['4', '4 سنوات', 104, 5], ['6', '6 سنوات', 116, 2], ['8', '8 سنوات', 128, 0], ['10', '10 سنوات', 140, 4], ['12', '12 سنة', 152, 1]]),
    description: 'سترة بزرّين وصدرية مطابقة وسروال بكسرة أمامية. القماش مزيج صوف خفيف لا يتجعّد بسهولة، مع بطانة ناعمة تريح الطفل طوال السهرة.',
    details: ['مزيج صوف وبوليستر', 'بطانة داخلية ناعمة', 'خصر السروال قابل للتعديل من الداخل', 'غسيل جاف أو يدوي بماء بارد'],
  },
  {
    _id: 'demo-p2', name: 'طقم العرس العاجي مع ببيون', slug: 'ivory-wedding-set', sku: 'LA-OC-204',
    price: 18900, discountPrice: 16500, category: cat('occasion-sets'), occasions: occ('weddings', 'ceremonies'),
    ageRange: { from: 3, to: 10 }, isFeatured: true, isBestSeller: true, createdAt: '2026-11-25T10:00:00Z',
    colors: [{ _key: 'c1', name: 'عاجي', hex: '#EFE6D2' }],
    sizes: sizes([['3', '3 سنوات', 98, 2], ['4', '4 سنوات', 104, 4], ['6', '6 سنوات', 116, 3], ['8', '8 سنوات', 128, 2], ['10', '10 سنوات', 140, 1]]),
    description: 'طقم كامل من سترة عاجية وقميص أبيض وسروال وببيون ذهبي مطفأ. صُمّم لحفلات الأعراس حيث يكون الصغير في الصورة إلى جانب العريس.',
    details: ['أربع قطع: سترة، قميص، سروال، ببيون', 'أزرار مغلّفة بنفس القماش', 'يُنصح بالكيّ على حرارة متوسطة'],
  },
  {
    _id: 'demo-p3', name: 'سترة مخملية بلون العنّاب', slug: 'burgundy-velvet-blazer', sku: 'LA-BL-310',
    price: 9800, discountPrice: null, category: cat('blazers'), occasions: occ('weddings', 'eid'),
    ageRange: { from: 4, to: 12 }, isFeatured: false, isBestSeller: true, createdAt: '2026-11-10T10:00:00Z',
    colors: [{ _key: 'c1', name: 'عنّابي', hex: '#5A1F2B' }, { _key: 'c2', name: 'أسود', hex: '#141414' }],
    sizes: sizes([['4', '4 سنوات', 104, 2], ['6', '6 سنوات', 116, 2], ['8', '8 سنوات', 128, 3], ['10', '10 سنوات', 140, 0], ['12', '12 سنة', 152, 2]]),
    description: 'سترة من المخمل الناعم بياقة شال مستديرة، تُلبس مع قميص أبيض وسروال أسود لإطلالة سهرة كلاسيكية.',
    details: ['مخمل قطني', 'ياقة شال', 'جيبان أماميان مع غطاء', 'تنظيف جاف فقط'],
  },
  {
    _id: 'demo-p4', name: 'صدرية رمادية مع ربطة عنق', slug: 'grey-waistcoat-tie', sku: 'LA-WC-118',
    price: 5200, discountPrice: 4600, category: cat('waistcoats'), occasions: occ('eid', 'ceremonies'),
    ageRange: { from: 2, to: 12 }, isFeatured: true, isBestSeller: false, createdAt: '2026-11-28T10:00:00Z',
    colors: [{ _key: 'c1', name: 'رمادي فاتح', hex: '#9A9893' }, { _key: 'c2', name: 'بيج', hex: '#C9B99A' }],
    sizes: sizes([['2', 'سنتان', 92, 5], ['4', '4 سنوات', 104, 6], ['6', '6 سنوات', 116, 4], ['8', '8 سنوات', 128, 3], ['12', '12 سنة', 152, 2]]),
    description: 'صدرية بخمسة أزرار وظهر ساتان قابل للشدّ، تأتي مع ربطة عنق من نفس اللون. خيار أنيق لمن يريد إطلالة رسمية دون سترة.',
    details: ['ظهر ساتان مع حزام ضبط', 'ربطة عنق بمطاط خفي', 'غسيل يدوي'],
  },
  {
    _id: 'demo-p5', name: 'قميص أبيض بياقة فراشة', slug: 'white-wingtip-shirt', sku: 'LA-SH-052',
    price: 3400, discountPrice: null, category: cat('shirts'), occasions: occ('weddings', 'ceremonies'),
    ageRange: { from: 2, to: 12 }, isFeatured: false, isBestSeller: true, createdAt: '2026-10-30T10:00:00Z',
    colors: [{ _key: 'c1', name: 'أبيض', hex: '#FAFAF7' }],
    sizes: sizes([['2', 'سنتان', 92, 8], ['4', '4 سنوات', 104, 8], ['6', '6 سنوات', 116, 6], ['8', '8 سنوات', 128, 5], ['10', '10 سنوات', 140, 4], ['12', '12 سنة', 152, 3]]),
    description: 'قميص قطني بياقة فراشة صُمّم ليُلبس مع الببيون، بأزرار أكمام عادية ونسيج يتنفّس.',
    details: ['قطن 100%', 'ياقة فراشة', 'غسيل آلي 30°'],
  },
  {
    _id: 'demo-p6', name: 'سروال رسمي أسود بكسرة', slug: 'black-pleated-trousers', sku: 'LA-TR-077',
    price: 3900, discountPrice: null, category: cat('trousers'), occasions: occ('eid', 'ceremonies'),
    ageRange: { from: 2, to: 12 }, isFeatured: false, isBestSeller: false, createdAt: '2026-11-05T10:00:00Z',
    colors: [{ _key: 'c1', name: 'أسود', hex: '#141414' }, { _key: 'c2', name: 'كحلي', hex: '#1F2A44' }],
    sizes: sizes([['2', 'سنتان', 92, 0], ['4', '4 سنوات', 104, 0], ['6', '6 سنوات', 116, 0], ['8', '8 سنوات', 128, 0]]),
    description: 'سروال بكسرة أمامية وخصر داخلي قابل للتعديل، يرافق الطفل من سنة إلى أخرى.',
    details: ['خصر قابل للتعديل', 'جيوب جانبية', 'غسيل آلي 30°'],
  },
  {
    _id: 'demo-p7', name: 'بدلة العيد البيج بقطعتين', slug: 'beige-eid-suit', sku: 'LA-SU-133',
    price: 12900, discountPrice: 11400, category: cat('suits'), occasions: occ('eid'),
    ageRange: { from: 2, to: 10 }, isFeatured: true, isBestSeller: false, createdAt: '2026-11-29T10:00:00Z',
    colors: [{ _key: 'c1', name: 'بيج رملي', hex: '#C8B48F' }],
    sizes: sizes([['2', 'سنتان', 92, 2], ['4', '4 سنوات', 104, 3], ['6', '6 سنوات', 116, 3], ['8', '8 سنوات', 128, 2], ['10', '10 سنوات', 140, 1]]),
    description: 'سترة وسروال بلون رملي دافئ من قماش خفيف يناسب صباح العيد، تُلبس مع قميص أبيض أو بولو داكن.',
    details: ['قماش كتان مخلوط', 'سترة بزر واحد', 'سروال بخصر مطاطي خلفي'],
  },
  {
    _id: 'demo-p8', name: 'طقم سهرة أسود بياقة ساتان', slug: 'black-tuxedo-set', sku: 'LA-OC-250',
    price: 21500, discountPrice: null, category: cat('occasion-sets'), occasions: occ('weddings'),
    ageRange: { from: 4, to: 12 }, isFeatured: false, isBestSeller: true, createdAt: '2026-11-15T10:00:00Z',
    colors: [{ _key: 'c1', name: 'أسود', hex: '#141414' }],
    sizes: sizes([['4', '4 سنوات', 104, 1], ['6', '6 سنوات', 116, 2], ['8', '8 سنوات', 128, 2], ['10', '10 سنوات', 140, 2], ['12', '12 سنة', 152, 1]]),
    description: 'طقم سهرة على طريقة التوكسيدو: سترة بياقة ساتان، سروال بشريط جانبي، قميص وببيون أسود.',
    details: ['أربع قطع', 'ياقة وشريط ساتان', 'تنظيف جاف'],
  },
].map((p) => ({ ...p, _type: 'product', mainImage: null, images: [] }))

export const DEMO_SETTINGS = {
  heroImage: null,
  heroCaption: 'بدلة ثلاثية كحلية، مقاس 6 سنوات',
  introTitle: 'خيّاط صغير في كل قطعة',
  introText:
    'نختار لأولادكم قصّات تُحترم فيها التفاصيل كما في بدلات الكبار: كتف مضبوط، كمّ بطول صحيح، وقماش يتحمّل سهرة كاملة. كل قطعة تصلكم بمقاسها، ونتصل بكم قبل الشحن لتأكيد الطلب والمقاس.',
  assurances: [
    { _key: 'a1', title: 'الدفع عند الاستلام', text: 'لا تدفعون شيئاً قبل أن تصلكم القطعة.' },
    { _key: 'a2', title: 'تأكيد هاتفي', text: 'نتصل بكم بعد كل طلب لتأكيد المقاس والعنوان.' },
    { _key: 'a3', title: 'مساعدة في اختيار المقاس', text: 'أرسلوا لنا طول الطفل وعمره ونقترح المقاس الأنسب.' },
  ],
  deliveryNote: 'تُحسب حسب الولاية وطريقة التوصيل (المنزل أو المكتب) عند إتمام الطلب.',
  phone: '',
  whatsapp: '',
  instagram: '',
  facebook: '',
  tiktok: '',
  sizeGuide: [
    { _key: 'g1', size: '2', age: 'سنتان', heightCm: '86-92', chestCm: '53', waistCm: '51' },
    { _key: 'g2', size: '4', age: '4 سنوات', heightCm: '98-104', chestCm: '56', waistCm: '53' },
    { _key: 'g3', size: '6', age: '6 سنوات', heightCm: '110-116', chestCm: '60', waistCm: '55' },
    { _key: 'g4', size: '8', age: '8 سنوات', heightCm: '122-128', chestCm: '64', waistCm: '58' },
    { _key: 'g5', size: '10', age: '10 سنوات', heightCm: '134-140', chestCm: '69', waistCm: '61' },
    { _key: 'g6', size: '12', age: '12 سنة', heightCm: '146-152', chestCm: '74', waistCm: '64' },
  ],
  sizeGuideNote: 'هذا الجدول تقريبي (قيم مرجعية للعرض فقط). إذا كان الطفل بين مقاسين فاختاروا الأكبر.',
}
