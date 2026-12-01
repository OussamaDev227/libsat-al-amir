export default function SizeGuideTable({ rows, note, highlight }) {
  if (!rows?.length) {
    return <p className="text-stone">لم يُضف جدول المقاسات بعد. تواصلوا معنا وسنساعدكم في اختيار المقاس المناسب.</p>
  }
  const has = (k) => rows.some((r) => r[k])
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] border-collapse text-start">
          <caption className="sr-only">جدول المقاسات</caption>
          <thead>
            <tr className="border-b border-ink text-sm text-stone">
              <th scope="col" className="py-3 pe-4 text-start font-medium">المقاس</th>
              {has('age') && <th scope="col" className="py-3 pe-4 text-start font-medium">العمر</th>}
              {has('heightCm') && <th scope="col" className="py-3 pe-4 text-start font-medium">الطول (سم)</th>}
              {has('chestCm') && <th scope="col" className="py-3 pe-4 text-start font-medium">الصدر (سم)</th>}
              {has('waistCm') && <th scope="col" className="py-3 text-start font-medium">الخصر (سم)</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r._key || r.size} className={`border-b border-line ${highlight === r.size ? 'bg-linen' : ''}`}>
                <th scope="row" className="py-3 pe-4 text-start font-display text-lg font-bold">{r.size}</th>
                {has('age') && <td className="py-3 pe-4">{r.age}</td>}
                {has('heightCm') && <td className="num py-3 pe-4" dir="ltr" style={{ textAlign: 'right' }}>{r.heightCm}</td>}
                {has('chestCm') && <td className="num py-3 pe-4" dir="ltr" style={{ textAlign: 'right' }}>{r.chestCm}</td>}
                {has('waistCm') && <td className="num py-3" dir="ltr" style={{ textAlign: 'right' }}>{r.waistCm}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note && <p className="mt-4 text-sm text-stone">{note}</p>}
    </div>
  )
}
