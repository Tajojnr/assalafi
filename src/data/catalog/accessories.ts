import type { Product } from '../../types';
import { defineProduct, imageOnly } from './build';

const LEGACY_LISTED_AT = '2026-10-01';

const photo = (file: string): string[] => [`/assets/products/${file}`];

const LAPTOP_STANDS: Product[] = [
  imageOnly('laptop-stand', 'Laptop Stand', 'Other', 'laptop_stands', 'laptop-stand.webp'),
  imageOnly('laptop-stand-360', 'Laptop Stand 360', 'Other', 'laptop_stands', 'laptop-stand-360.webp'),
  imageOnly('laptop-stand-acrylic', 'Acrylic Laptop Stand', 'Other', 'laptop_stands', 'laptop-stand-acrylic.webp'),
  imageOnly('laptop-stand-foldable', 'Foldable Laptop Stand', 'Other', 'laptop_stands', 'laptop-stand-foldable.webp'),
  imageOnly('laptop-stand-vertical', 'Vertical Laptop Stand', 'Other', 'laptop_stands', 'laptop-stand-vertical.webp'),
];

const COOLERS: Product[] = [
  imageOnly('magnetic-phone-cooler', 'Magnetic Phone Cooler', 'Other', 'coolers', 'magnetic-phone-cooler.webp'),
  imageOnly('rgb-6fan-cooling-pad', 'RGB 6-Fan Cooling Pad', 'Other', 'coolers', 'rgb-6fan-cooling-pad.webp'),
  imageOnly('stand-cooling-fan', 'Laptop Stand with Cooling Fan', 'Other', 'coolers', 'stand-cooling-fan.webp'),
  imageOnly('turbo-laptop-cooler', 'Turbo Laptop Cooler', 'Other', 'coolers', 'turbo-laptop-cooler.webp'),
  imageOnly('vacuum-laptop-cooler', 'Vacuum Laptop Cooler', 'Other', 'coolers', 'vacuum-laptop-cooler.webp'),
];

const WORKSPACE: Product[] = [
  imageOnly('dell-24-monitor', 'Dell 24 Monitor', 'Dell', 'workspace', 'dell-24-monitor.webp'),
  imageOnly('redmi-34-monitor', 'Redmi 34 Monitor', 'Redmi', 'workspace', 'redmi-34-monitor.webp'),
  imageOnly('monitor-arm-heavy', 'Heavy-Duty Monitor Arm', 'Other', 'workspace', 'monitor-arm-heavy.webp'),
  imageOnly('single-monitor-arm', 'Single Monitor Arm', 'Other', 'workspace', 'single-monitor-arm.webp'),
  imageOnly('sit-stand-desk', 'Sit-Stand Desk', 'Other', 'workspace', 'sit-stand-desk.webp'),
  imageOnly('ergo-chair', 'Ergonomic Chair', 'Other', 'workspace', 'ergo-chair.webp'),
  imageOnly('docking-station', 'Docking Station', 'Other', 'workspace', 'docking-station.webp'),
  imageOnly('havit-lamp', 'Havit Desk Lamp', 'Havit', 'workspace', 'havit-lamp.webp'),
  imageOnly('rgb-desk-mat', 'RGB Desk Mat', 'Other', 'workspace', 'rgb-desk-mat.webp'),
  imageOnly('rgb-headphone-stand', 'RGB Headphone Stand', 'Other', 'workspace', 'rgb-headphone-stand.webp'),
  imageOnly('phone-stand', 'Phone Stand', 'Other', 'workspace', 'phone-stand.webp'),
];

const POWER: Product[] = [
  defineProduct({
    id: 'starlink-standard-v4-kit',
    name: 'Starlink Standard V4 Kit',
    brand: 'Starlink',
    category: 'power',
    price: 495000,
    isRare: true,
    images: photo('starlink-kit.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'portable-power-station-600w',
    name: 'Portable Power Station 600W',
    brand: 'Other',
    category: 'power',
    price: 450000,
    isRare: true,
    specs: [
      { label: 'Output', value: '600W' },
      { label: 'Capacity', value: '512Wh' },
      { label: 'Battery type', value: 'LiFePO4' },
    ],
    images: photo('cyberpunk-power-station.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'anker-737-power-bank',
    name: 'Anker 737 Power Bank',
    brand: 'Anker',
    category: 'power',
    price: 125000,
    specs: [
      { label: 'Capacity', value: '24,000mAh' },
      { label: 'Output', value: '140W' },
    ],
    images: photo('anker-laptop-powerbank.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
  defineProduct({
    id: 'anker-prime-100w-gan-charger',
    name: 'Anker Prime 100W GaN Charger',
    brand: 'Anker',
    category: 'power',
    price: 48000,
    specs: [
      { label: 'Output', value: '100W' },
      { label: 'Ports', value: '3' },
    ],
    images: photo('100w-charger.webp'),
    imageIsPlaceholder: false,
    listedAt: LEGACY_LISTED_AT,
  }),
];

export const ACCESSORIES: Product[] = [
  ...LAPTOP_STANDS,
  ...COOLERS,
  ...WORKSPACE,
  ...POWER,
];