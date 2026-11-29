import { CATEGORY_LABELS } from './categories';
import { FAQ_ITEMS } from './faq';
import { SHOP } from './policy';
import { productPath, type Route } from './routes';
import type { Product, ProductCondition } from '../types';

export type JsonLd = Record<string, unknown>;

const absolute = (path: string): string => `${SHOP.url}${path}`;

/** Only graded conditions map to a schema.org value. 'ungraded' is omitted. */
const CONDITION_SCHEMA: Record<Exclude<ProductCondition, 'ungraded'>, string> = {
  new: 'https://schema.org/NewCondition',
  open_box: 'https://schema.org/RefurbishedCondition',
  used_excellent: 'https://schema.org/UsedCondition',
  used_good: 'https://schema.org/UsedCondition',
  used_fair: 'https://schema.org/UsedCondition',
};

function storeSchema(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    '@id': absolute('/#store'),
    name: SHOP.name,
    url: SHOP.url,
    telephone: `+${SHOP.whatsappNumber}`,
    email: SHOP.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Opposite Kaduna Golf Club',
      addressRegion: 'Kaduna State',
      addressCountry: 'NG',
    },
  };
}

function productSchema(product: Product): JsonLd {
  const url = absolute(productPath(product.id));
  const data: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    brand: { '@type': 'Brand', name: product.brand },
    category: CATEGORY_LABELS[product.category],
    url,
  };

  const image = product.imageIsPlaceholder ? undefined : product.images[0];
  if (image) data.image = image.startsWith('http') ? image : absolute(image);
  if (product.description) data.description = product.description;

  if (product.price !== null) {
    const offer: JsonLd = {
      '@type': 'Offer',
      url,
      priceCurrency: 'NGN',
      price: product.price,
      seller: { '@id': absolute('/#store') },
    };
    if (product.condition !== 'ungraded') {
      offer.itemCondition = CONDITION_SCHEMA[product.condition];
    }
    if (product.stockCount !== null) {
      offer.availability =
        product.stockCount === 0
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock';
    }
    data.offers = offer;
  }

  return data;
}

function breadcrumbSchema(product: Product): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absolute('/') },
      {
        '@type': 'ListItem',
        position: 2,
        name: product.name,
        item: absolute(productPath(product.id)),
      },
    ],
  };
}

function faqSchema(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

/**
 * JSON-LD blocks for a route. No ratings or reviews, an Offer only when a price
 * is set, availability only when stock is tracked, condition only when graded.
 */
export function getStructuredData(route: Route, products: readonly Product[]): JsonLd[] {
  switch (route.name) {
    case 'home':
      return [storeSchema()];
    case 'product': {
      const product = products.find((item) => item.id === route.id);
      return product ? [productSchema(product), breadcrumbSchema(product)] : [];
    }
    case 'faq':
      return [storeSchema(), faqSchema()];
    case 'policy':
      return [storeSchema()];
    case 'admin':
    case 'not_found':
      return [];
  }
}