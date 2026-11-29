import type { Product } from '../../types';
import { defineProduct, imageOnly } from './build';

const LEGACY_LISTED_AT = '2026-10-01';

const photo = (file: string): string[] => [`/assets/products/${file}`];

const MICE: Product[] = [
  defineProduct({
    id: 'logitech-mx-master-3s',
    name: 'Logitech MX Master 3S',
    brand: 'Logitech',
    category: 'mice',
    price: 95000,
    images: photo('logitech-mx-master-3s.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  imageOnly('logitech-g502-mouse', 'Logitech G502 Mouse', 'Logitech', 'mice', 'logitech-g502-mouse.webp'),
  imageOnly('razer-gaming-mouse', 'Razer Gaming Mouse', 'Razer', 'mice', 'razer-gaming-mouse.webp'),
  imageOnly('havit-mouse', 'Havit Mouse', 'Havit', 'mice', 'havit-mouse.webp'),
  imageOnly('ultralight-honeycomb-mouse', 'Ultralight Honeycomb Mouse', 'Other', 'mice', 'ultralight-honeycomb-mouse.webp'),
];

const HEADSETS: Product[] = [
  defineProduct({
    id: 'sony-wh-1000xm5',
    name: 'Sony WH-1000XM5',
    brand: 'Sony',
    category: 'headsets',
    price: 365000,
    images: photo('sony-wh1000xm5.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'apple-airpods-max',
    name: 'Apple AirPods Max',
    brand: 'Apple',
    category: 'headsets',
    price: 590000,
    specs: [{ label: 'Colour', value: 'Space Gray' }],
    images: photo('airpods-max.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  imageOnly('hyperx-cloud-headset', 'HyperX Cloud Headset', 'HyperX', 'headsets', 'hyperx-cloud-headset.webp'),
  imageOnly('razer-blackshark-v2', 'Razer BlackShark V2', 'Razer', 'headsets', 'razer-blackshark-v2.webp'),
  imageOnly('havit-headphones', 'Havit Headphones', 'Havit', 'headsets', 'havit-headphones.webp'),
];

const EARBUDS: Product[] = [
  defineProduct({
    id: 'apple-airpods-pro-2',
    name: 'Apple AirPods Pro 2nd Generation',
    brand: 'Apple',
    category: 'earbuds',
    price: 245000,
    specs: [{ label: 'Connector', value: 'USB-C' }],
    images: photo('airpods-pro-2.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  imageOnly('samsung-galaxy-buds-pro', 'Samsung Galaxy Buds Pro', 'Samsung', 'earbuds', 'galaxy-buds-pro.webp'),
  imageOnly('sony-xm5-earbuds', 'Sony XM5 Earbuds', 'Sony', 'earbuds', 'sony-xm5-earbuds.webp'),
  imageOnly('oraimo-freepods', 'Oraimo FreePods', 'Oraimo', 'earbuds', 'oraimo-freepods.webp'),
  imageOnly('rog-gaming-earbuds', 'ROG Gaming Earbuds', 'ASUS', 'earbuds', 'rog-gaming-earbuds.webp'),
];

export const AUDIO: Product[] = [...MICE, ...HEADSETS, ...EARBUDS];