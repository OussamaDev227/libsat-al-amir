import { HeightScale, midHeight } from '../components/TapeMeasure.jsx'
import Icon from '../components/Icon.jsx'
import SizeGuideTable from '../features/products/SizeGuideTable.jsx'
import { useSettings } from '../features/products/hooks.js'
import { whatsappLink } from '../lib/contact.js'
import { useSeo } from '../hooks/useSeo.js'

export default function SizeGuidePage() {
  const { data: s } = useSettings()
  useSeo({ title: 'دليل المقاسات', description: 'كيف تختارون مقاس بدلة الطفل: جدول المقاسات حسب الطول والعمر ومحيط الصدر والخصر.', path: '/size-guide' })
  const rows = (s?.sizeGuide || []).map((r) => ({ size: r.size, age: r.age, height: midHeight(r.heightCm) }))
  const wa = whatsappLink(s?.whatsapp, 'السلام عليكم، أحتاج مساعدة في اختيار المقاس. عمر الطفل: … وطوله: … سم')

  return (
    <div className="container-x pt-10 pb-24 lg:pt-14">
      <h1 className="font-display text-3xl">دليل المقاسات</h1>
      <p className="mt-3 max-w-[60ch] text-stone">الطول أدقّ من العمر: طفلان في نفس العمر قد يلبسان مقاسين مختلفين.</p>

      <div className="mt-12 grid gap-14 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-7" aria-labelledby="table-title">
          <h2 id="table-title" className="sr-only">جدول المقاسات</h2>
          <SizeGuideTable rows={s?.sizeGuide} note={s?.sizeGuideNote} />
          {rows.filter((r) => Number.isFinite(r.height)).length >= 2 && (
            <div className="mt-12">
              <HeightScale rows={rows} tone="light" />
            </div>
          )}
        </section>

        <section className="lg:col-span-4 lg:col-start-9" aria-labelledby="how-title">
          <h2 id="how-title" className="font-display text-2xl">كيف تقيسون</h2>
          <ol className="mt-5 space-y-5">
            <li className="flex gap-4">
              <span className="num font-display text-2xl text-bronze">1</span>
              <p><strong className="font-medium">الطول:</strong> أوقفوا الطفل حافي القدمين وظهره إلى الحائط، وقيسوا من الأرض إلى أعلى الرأس.</p>
            </li>
            <li className="flex gap-4">
              <span className="num font-display text-2xl text-bronze">2</span>
              <p><strong className="font-medium">الصدر:</strong> مرّروا الشريط تحت الإبطين حول أعرض جزء من الصدر، دون شدّ.</p>
            </li>
            <li className="flex gap-4">
              <span className="num font-display text-2xl text-bronze">3</span>
              <p><strong className="font-medium">الخصر:</strong> حول السرّة مع ترك إصبع بين الشريط والجسم.</p>
            </li>
          </ol>
          <p className="mt-8 border-t border-line pt-6 text-stone">إذا كان الطفل بين مقاسين، فاختاروا الأكبر: البدلة الواسعة قليلاً تُعدَّل، والضيقة لا تُلبس.</p>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-line mt-6">
              <Icon name="whatsapp" size={20} /> أرسلوا لنا القياسات
            </a>
          )}
        </section>
      </div>
    </div>
  )
}
