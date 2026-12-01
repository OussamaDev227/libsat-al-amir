import { useState } from 'react'
import { imageProps } from '../sanity/image.js'

/**
 * Lapel drawing shown wherever the merchant has not uploaded a photo yet.
 * Deliberately abstract (a jacket front, not a person) so it never stands
 * in for real product photography.
 */
export function LapelPlaceholder({ label = 'الصورة قيد الإضافة', compact = false }) {
  return (
    <div className="ink-light absolute inset-0 flex flex-col items-center justify-center gap-4 text-gold-deep">
      <svg viewBox="0 0 120 150" className={compact ? 'w-1/3' : 'w-2/5 max-w-40'} fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
        <path d="M20 20 45 10h30l25 10 6 120H14L20 20Z" opacity=".55" />
        <path d="M45 10 60 62 75 10" />
        <path d="M45 10 36 40l14 6-10 8 20 30M75 10l9 30-14 6 10 8-20 30" />
        <path d="M60 62v78" opacity=".4" />
        <circle cx="60" cy="96" r="2.2" />
        <circle cx="60" cy="112" r="2.2" />
        <path d="M28 70h14" opacity=".5" />
      </svg>
      {!compact && <span className="text-xs text-gold-deep/80">{label}</span>}
    </div>
  )
}

/**
 * Responsive, lazy product image with the Sanity LQIP blur as backdrop.
 * `ratio` is height / width.
 */
export default function ProductImage({ image, alt, ratio = 5 / 4, sizes = '(min-width: 1024px) 25vw, 50vw', priority = false, className = '', compactPlaceholder = false, widths }) {
  const props = imageProps(image, { ratio, widths })
  const [loaded, setLoaded] = useState(false)

  return (
    <div className={`relative overflow-hidden bg-linen ${className}`} style={{ aspectRatio: `${1} / ${ratio}` }}>
      {props ? (
        <>
          {props.lqip && !loaded && (
            <img src={props.lqip} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-105 object-cover blur-md" />
          )}
          <img
            src={props.src}
            srcSet={props.srcSet}
            sizes={sizes}
            width={props.width}
            height={props.height}
            alt={alt ?? props.alt}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            onLoad={() => setLoaded(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          />
        </>
      ) : (
        <LapelPlaceholder compact={compactPlaceholder} />
      )}
    </div>
  )
}
