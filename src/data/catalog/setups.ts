import type { Product } from '../../types';
import { defineProduct } from './build';

const IMAGE_ONLY_LISTED_AT = '2026-09-15';

const photo = (file: string): string[] => [`/assets/products/${file}`];

export const SETUPS: Product[] = [
  defineProduct({
    id: 'starter-setup',
    name: 'Starter Setup',
    brand: 'Other',
    category: 'setups',
    price: null,
    images: photo('starter-setup.webp'),
    imageIsPlaceholder: false,
    listedAt: IMAGE_ONLY_LISTED_AT,
  }),
  defineProduct({
    id: 'creator-pro-setup',
    name: 'Creator Pro Setup',
    brand: 'Other',
    category: 'setups',
    price: null,
    images: photo('creator-pro-setup.webp'),
    imageIsPlaceholder: false,
    listedAt: IMAGE_ONLY_LISTED_AT,
  }),
  defineProduct({
    id: 'ultimate-setup',
    name: 'Ultimate Setup',
    brand: 'Other',
    category: 'setups',
    price: null,
    images: photo('ultimate-setup.webp'),
    imageIsPlaceholder: false,
    listedAt: IMAGE_ONLY_LISTED_AT,
  }),
];