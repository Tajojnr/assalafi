import { CATEGORY_LABELS } from './categories';
import { CONDITION_LABELS, formatNaira } from './format';
import { SHOP } from './policy';
import { productPath, type Route } from './routes';
import type { Product } from '../types';

export interface PageMeta {
  title: string;
  description: string;
  /** Absolute canonical URL. */
  canonical: string;
  /** Keeps the page out of search results. */
  noindex: boolean;
  /** Absolute URL of the share image, when the page has a real one. */
  image?: string;
}

const SITE_TITLE = `${SHOP.name}, Kaduna`;
const DEFAULT_IMAGE = `${SHOP.url}/icons/og-image.png`;
const MAX_DESCRIPTION = 160;

const absolute = (path: string): string => `${SHOP.url}${path}`;

function clip(text: string): string {
  if (text.length <= MAX_DESCRIPTION) return text;
  return `${text.slice(0, MAX_DESCRIPTION - 3).trimEnd()}...`;
}

function productDescription(product: Product): string {
  const parts: string[] = [];
  if (product.condition !== 'ungraded') parts.push(CONDITION_LABELS[product.condition]);
  parts.push(CATEGORY_LABELS[product.category]);
  if (product.price !== null) parts.push(formatNaira(product.price));
  const lead = `${product.name}: ${parts.join(', ')}.`;
  const tail = product.price === null
    ? ' Message the shop on WhatsApp for the price.'
    : ` Available from ${SHOP.name}, ${SHOP.address}.`;
  return clip(`${lead}${tail}`);
}

function productImage(product: Product): string | undefined {
  const first = product.images[0];
  if (!first || product.imageIsPlaceholder) return undefined;
  return first.startsWith('http') ? first : absolute(first);
}

/** Decides the title, description and indexing for a route. Pure, so the prerender script can reuse it. */
export function getPageMeta(route: Route, products: readonly Product[]): PageMeta {
  const meta = getRouteMeta(route, products);
  return { ...meta, image: meta.image ?? DEFAULT_IMAGE };
}

function getRouteMeta(route: Route, products: readonly Product[]): PageMeta {
  switch (route.name) {
    case 'home':
      return {
        title: `Used gaming laptops and gadgets in Kaduna | ${SHOP.name}`,
        description: clip(
          `Used and foreign-used gaming laptops, phones and accessories with condition notes on every listing. ${SHOP.name}, ${SHOP.address}.`,
        ),
        canonical: absolute('/'),
        noindex: false,
      };

    case 'product': {
      const product = products.find((item) => item.id === route.id);
      if (!product) {
        return {
          title: `Listing not found | ${SITE_TITLE}`,
          description: clip(`This listing is no longer available at ${SHOP.name}.`),
          canonical: absolute('/'),
          noindex: true,
        };
      }
      return {
        title: `${product.name} | ${SITE_TITLE}`,
        description: productDescription(product),
        canonical: absolute(productPath(product.id)),
        noindex: false,
        image: productImage(product),
      };
    }

    case 'policy':
      return {
        title: `Warranty, returns and policies | ${SITE_TITLE}`,
        description: clip(
          `Warranty, returns, pre-order and swap terms, and notes on used items, from ${SHOP.name}.`,
        ),
        canonical: absolute('/policy'),
        noindex: false,
      };

    case 'faq':
      return {
        title: `Frequently asked questions | ${SITE_TITLE}`,
        description: clip(
          `Answers about warranty, returns, used laptops, batteries and swaps at ${SHOP.name}.`,
        ),
        canonical: absolute('/faq'),
        noindex: false,
      };

    case 'admin':
      return {
        title: `Admin | ${SITE_TITLE}`,
        description: 'Private area.',
        canonical: absolute('/'),
        noindex: true,
      };

    case 'not_found':
      return {
        title: `Page not found | ${SITE_TITLE}`,
        description: 'This page does not exist.',
        canonical: absolute('/'),
        noindex: true,
      };
  }
}