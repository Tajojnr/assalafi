import type { Product } from '../../types';
import { ACCESSORIES } from './accessories';
import { AUDIO } from './audio';
import { CONSOLES_VR } from './consoles-vr';
import { GAMING_LAPTOPS } from './gaming-laptops';
import { LAPTOPS } from './laptops';
import { PHONES } from './phones';
import { SETUPS } from './setups';

/** The shipped catalogue. Admin edits are layered on top as overrides. */
export const CATALOG: Product[] = [
  ...GAMING_LAPTOPS,
  ...LAPTOPS,
  ...PHONES,
  ...CONSOLES_VR,
  ...AUDIO,
  ...ACCESSORIES,
  ...SETUPS,
];