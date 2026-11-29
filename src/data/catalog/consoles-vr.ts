import type { Product } from '../../types';
import { defineProduct } from './build';

const LEGACY_LISTED_AT = '2026-10-01';

const photo = (file: string): string[] => [`/assets/products/${file}`];

export const CONSOLES_VR: Product[] = [
  defineProduct({
    id: 'valve-steam-deck-oled',
    name: 'Valve Steam Deck OLED',
    brand: 'Valve',
    category: 'consoles_vr',
    price: 680000,
    isRare: true,
    specs: [{ label: 'Storage', value: '512GB' }],
    images: photo('steam-deck-oled.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'meta-quest-3',
    name: 'Meta Quest 3',
    brand: 'Meta',
    category: 'consoles_vr',
    price: 650000,
    isRare: true,
    specs: [{ label: 'Storage', value: '512GB' }],
    images: photo('meta-quest-3.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
];