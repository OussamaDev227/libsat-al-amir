import { useRef, useState } from 'react'
import ProductImage from '../../components/ProductImage.jsx'

/**
 * Mobile: swipeable strip (scroll-snap) with position indicator.
 * Desktop: large image + thumbnail column.
 */
export default function ProductGallery({ images, name }) {
  const [active, setActive] = useState(0)
  const strip = useRef(null)
  const list = images.length ? images : [null]

  const onScroll = () => {
    const el = strip.current
    if (!el) return
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth)
    if (i !== active) setActive(i)
  }

  return (
    <div>
      {/* Mobile / tablet */}
      <div className="lg:hidden">
        <ul ref={strip} onScroll={onScroll} className="rail -mx-4 flex overflow-x-auto sm:-mx-6" aria-label={`صور ${name}`}>
          {list.map((img, i) => (
            <li key={i} className="w-full shrink-0">
              <ProductImage image={img} alt={img?.alt || `${name}، صورة ${i + 1}`} priority={i === 0} sizes="100vw" widths={[480, 720, 960, 1200]} />
            </li>
          ))}
        </ul>
        {list.length > 1 && (
          <p className="num mt-3 text-center text-sm text-stone" aria-live="polite">
            {active + 1} / {list.length}
          </p>
        )}
      </div>

      {/* Desktop */}
      <div className={`hidden gap-4 lg:grid ${list.length > 1 ? 'lg:grid-cols-[5rem_1fr]' : ''}`}>
        {list.length > 1 ? (
          <ul className="space-y-3" aria-label="اختر صورة">
            {list.map((img, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={`عرض الصورة ${i + 1}`}
                  aria-current={active === i}
                  className={`block w-full border transition-colors ${active === i ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100'}`}
                >
                  <ProductImage image={img} alt="" sizes="80px" widths={[120, 200]} compactPlaceholder />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <ProductImage
          image={list[active]}
          alt={list[active]?.alt || name}
          priority
          sizes="(min-width: 1280px) 640px, 50vw"
          widths={[640, 960, 1280, 1600]}
        />
      </div>
    </div>
  )
}
