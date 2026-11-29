import type { Product, ProductSpec } from '../../types';
import { defineProduct, imageOnly } from './build';

const LEGACY_LISTED_AT = '2026-10-01';

const photo = (file: string): string[] => [`/assets/products/${file}`];

function phoneSpecs(storage: string, memory?: string): ProductSpec[] {
  const rows: ProductSpec[] = [];
  if (memory) rows.push({ label: 'Memory', value: memory });
  rows.push({ label: 'Storage', value: storage });
  return rows;
}

export const IPHONES: Product[] = [
  defineProduct({
    id: 'apple-iphone-15-pro-max',
    name: 'Apple iPhone 15 Pro Max',
    brand: 'Apple',
    category: 'iphones',
    price: 1450000,
    specs: phoneSpecs('256GB'),
    images: photo('iphone-15-promax.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'apple-iphone-14-pro-max',
    name: 'Apple iPhone 14 Pro Max',
    brand: 'Apple',
    category: 'iphones',
    price: 1050000,
    specs: phoneSpecs('128GB'),
    images: photo('iphone-14-promax.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'apple-iphone-13-pro-max',
    name: 'Apple iPhone 13 Pro Max',
    brand: 'Apple',
    category: 'iphones',
    price: 790000,
    specs: phoneSpecs('128GB'),
    images: photo('iphone-13-promax.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'apple-iphone-12-pro-max',
    name: 'Apple iPhone 12 Pro Max',
    brand: 'Apple',
    category: 'iphones',
    price: 580000,
    specs: phoneSpecs('128GB'),
    images: photo('iphone-12-promax.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'apple-iphone-11-pro-max',
    name: 'Apple iPhone 11 Pro Max',
    brand: 'Apple',
    category: 'iphones',
    price: 390000,
    specs: phoneSpecs('64GB'),
    images: photo('iphone-11-promax.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  imageOnly('apple-iphone-15-pro', 'Apple iPhone 15 Pro', 'Apple', 'iphones', 'iphone-15-pro.webp'),
  imageOnly('apple-iphone-14-pro', 'Apple iPhone 14 Pro', 'Apple', 'iphones', 'iphone-14-pro.webp'),
  imageOnly('apple-iphone-13-pro', 'Apple iPhone 13 Pro', 'Apple', 'iphones', 'iphone-13-pro.webp'),
  imageOnly('apple-iphone-12-pro', 'Apple iPhone 12 Pro', 'Apple', 'iphones', 'iphone-12-pro.webp'),
  imageOnly('apple-iphone-11', 'Apple iPhone 11', 'Apple', 'iphones', 'iphone-11.webp'),
];

export const SAMSUNG: Product[] = [
  defineProduct({
    id: 'samsung-galaxy-s24-ultra',
    name: 'Samsung Galaxy S24 Ultra',
    brand: 'Samsung',
    category: 'samsung',
    price: 1380000,
    specs: phoneSpecs('256GB', '12GB'),
    images: photo('s24-ultra.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'samsung-galaxy-s23-ultra',
    name: 'Samsung Galaxy S23 Ultra',
    brand: 'Samsung',
    category: 'samsung',
    price: 890000,
    specs: phoneSpecs('256GB', '8GB'),
    images: photo('s23-ultra.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'samsung-galaxy-z-fold-5',
    name: 'Samsung Galaxy Z Fold 5',
    brand: 'Samsung',
    category: 'samsung',
    price: 1250000,
    isRare: true,
    specs: phoneSpecs('512GB'),
    images: photo('z-fold-5.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  imageOnly('samsung-galaxy-s22-ultra', 'Samsung Galaxy S22 Ultra', 'Samsung', 'samsung', 's22-ultra.webp'),
  imageOnly('samsung-galaxy-s21-ultra', 'Samsung Galaxy S21 Ultra', 'Samsung', 'samsung', 's21-ultra.webp'),
  imageOnly('samsung-galaxy-z-flip-5', 'Samsung Galaxy Z Flip 5', 'Samsung', 'samsung', 'z-flip-5.webp'),
];

export const GAMING_PHONES: Product[] = [
  defineProduct({
    id: 'nubia-redmagic-10-pro-plus',
    name: 'Nubia REDMAGIC 10 Pro+',
    brand: 'Nubia',
    category: 'gaming_phones',
    price: 1150000,
    isRare: true,
    specs: phoneSpecs('1TB', '24GB'),
    images: photo('redmagic-10.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'asus-rog-phone-9-pro',
    name: 'ASUS ROG Phone 9 Pro',
    brand: 'ASUS',
    category: 'gaming_phones',
    price: 1350000,
    isRare: true,
    specs: phoneSpecs('512GB', '16GB'),
    images: photo('rog-phone-9.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'infinix-gt-20-pro',
    name: 'Infinix GT 20 Pro',
    brand: 'Infinix',
    category: 'gaming_phones',
    price: 365000,
    specs: phoneSpecs('256GB', '12GB'),
    images: photo('infinix-gt-20-pro.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'tecno-pova-7-ultra',
    name: 'Tecno Pova 7 Ultra',
    brand: 'Tecno',
    category: 'gaming_phones',
    price: 310000,
    specs: phoneSpecs('256GB', '12GB'),
    images: photo('tecno-pova-7.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  imageOnly('nubia-redmagic-11', 'Nubia REDMAGIC 11', 'Nubia', 'gaming_phones', 'redmagic-11.webp'),
  imageOnly('iqoo-neo-10', 'iQOO Neo 10', 'iQOO', 'gaming_phones', 'iqoo-neo-10.webp'),
  imageOnly('poco-f6', 'Poco F6', 'Poco', 'gaming_phones', 'poco-f6.webp'),
  imageOnly('poco-x8-pro', 'Poco X8 Pro', 'Poco', 'gaming_phones', 'poco-x8-pro.webp'),
  imageOnly('poco-7', 'Poco 7', 'Poco', 'gaming_phones', 'poco-7.webp'),
  imageOnly('tecno-pova-6', 'Tecno Pova 6', 'Tecno', 'gaming_phones', 'tecno-pova-6.webp'),
];

export const PHONES: Product[] = [...IPHONES, ...SAMSUNG, ...GAMING_PHONES];