// The original logo file, displayed as-is. It is never redrawn, recolored or
// stretched: always square, with only its dark backdrop feathered at the edge
// so it sits on ink surfaces without a visible box.
export default function BrandLogo({ size = 72, className = '', eager = false }) {
  return (
    <img
      src="/brand/logo.jpg"
      alt="لبسة الأمير"
      width={size}
      height={size}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`logo-feather aspect-square shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
