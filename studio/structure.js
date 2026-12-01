// Merchant-friendly desk layout: settings as a single document, products
// split into useful views (all / hidden / out of stock).

export const SINGLETONS = ['siteSettings']

export const structure = (S) =>
  S.list()
    .title('لبسة الأمير')
    .items([
      S.listItem()
        .title('إعدادات المتجر')
        .id('siteSettings')
        .child(S.document().schemaType('siteSettings').documentId('siteSettings').title('إعدادات المتجر')),
      S.divider(),
      S.listItem()
        .title('المنتجات')
        .schemaType('product')
        .child(
          S.list()
            .title('المنتجات')
            .items([
              S.listItem().title('كل المنتجات').child(S.documentTypeList('product').title('كل المنتجات')),
              S.listItem()
                .title('المخفية من المتجر')
                .child(S.documentList().title('المخفية').schemaType('product').filter('_type == "product" && isActive == false')),
              S.listItem()
                .title('نفد مخزونها')
                .child(
                  S.documentList()
                    .title('نفد مخزونها')
                    .schemaType('product')
                    .filter('_type == "product" && count(sizes[stock > 0]) == 0'),
                ),
              S.listItem()
                .title('مقاس واحد على الأقل نفد')
                .child(
                  S.documentList()
                    .title('مقاسات ناقصة')
                    .schemaType('product')
                    .filter('_type == "product" && count(sizes[stock == 0]) > 0'),
                ),
            ]),
        ),
      S.documentTypeListItem('category').title('التصنيفات'),
      S.documentTypeListItem('occasion').title('المناسبات'),
    ])
