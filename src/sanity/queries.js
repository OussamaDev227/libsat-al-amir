// GROQ queries for the public storefront (published documents only).

const IMAGE = `{ crop, hotspot, alt, asset->{ _id, metadata { lqip, dimensions { aspectRatio, width, height } } } }`

// A product is visible when it is active, has a slug, and its category is not hidden.
const VISIBLE = `_type == "product" && isActive == true && defined(slug.current) && category->isActive != false`

const CARD = `
  _id, name, "slug": slug.current, sku, price, discountPrice, isFeatured, isBestSeller, createdAt, ageRange,
  "category": category->{ _id, name, "slug": slug.current },
  "occasions": occasions[]->{ _id, name, "slug": slug.current },
  "sizes": sizes[]{ _key, label, age, heightCm, stock },
  "colors": colors[]{ _key, name, hex },
  "mainImage": mainImage${IMAGE},
  "hoverImage": gallery[0]${IMAGE}
`

const FULL = `${CARD}, description, details, seoDescription, "images": gallery[]${IMAGE}`

const TAXON = (type) => `
  *[_type == "${type}" && isActive != false && defined(slug.current)] | order(displayOrder asc, name asc){
    _id, name, "slug": slug.current, description, "image": image${IMAGE},
    "count": count(*[${VISIBLE} && references(^._id)])
  }`

export const CATALOG_QUERY = `{
  "products": *[${VISIBLE}] | order(coalesce(createdAt, _createdAt) desc){ ${CARD} },
  "categories": ${TAXON('category')},
  "occasions": ${TAXON('occasion')}
}`

export const PRODUCT_QUERY = `*[${VISIBLE} && slug.current == $slug][0]{ ${FULL} }`

export const PRODUCTS_BY_IDS_QUERY = `*[${VISIBLE} && _id in $ids]{ ${CARD} }`

export const SETTINGS_QUERY = `*[_id == "siteSettings"][0]{
  ..., "heroImage": heroImage${IMAGE},
  "heroProduct": heroProduct->{ name, "slug": slug.current }
}`
