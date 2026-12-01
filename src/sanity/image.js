import imageUrlBuilder from '@sanity/image-url'
import { sanityConfig, isDemoMode } from './client.js'

const builder = isDemoMode ? null : imageUrlBuilder(sanityConfig)

export function hasImage(image) {
  return Boolean(builder && image?.asset)
}

/**
 * Responsive image attributes for a Sanity image (respects the merchant's
 * crop and hotspot). Served as WebP/AVIF automatically by the Sanity CDN.
 */
export function imageProps(image, { widths = [320, 480, 640, 960, 1280], ratio = 5 / 4, quality = 78 } = {}) {
  if (!hasImage(image)) return null
  const url = (w) => builder.image(image).width(w).height(Math.round(w * ratio)).fit('crop').auto('format').quality(quality).url()
  const dims = image.asset?.metadata?.dimensions
  return {
    src: url(widths[Math.min(2, widths.length - 1)]),
    srcSet: widths.map((w) => `${url(w)} ${w}w`).join(', '),
    width: widths[widths.length - 1],
    height: Math.round(widths[widths.length - 1] * ratio),
    lqip: image.asset?.metadata?.lqip || null,
    alt: image.alt || '',
    aspect: dims?.aspectRatio || 1 / ratio,
  }
}

/** Single absolute URL, e.g. for Open Graph (1200x630). */
export function imageUrl(image, w = 1200, h = 630) {
  if (!hasImage(image)) return null
  return builder.image(image).width(w).height(h).fit('crop').auto('format').url()
}
