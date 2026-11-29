import { CATALOG } from '../data/catalog';
import type { Product } from '../types';
import {
  addProduct,
  deleteProduct,
  getCloudProducts,
  setCloudProducts,
  setProductOverride
} from './storage';
import { deleteProductFromDB, insertProductToDB, isSupabaseConfigured } from './supabase';

export type SaveResult = { ok: true } | { ok: false; message: string };

const SHIPPED_IDS: ReadonlySet<string> = new Set(CATALOG.map((product) => product.id));

/** A fresh id for an admin-added product. */
export function newProductId(): string {
  return `custom-${crypto.randomUUID()}`;
}

function saveLocally(product: Product): void {
  if (SHIPPED_IDS.has(product.id)) {
    const { id, ...override } = product;
    setProductOverride(id, override);
  } else {
    addProduct(product);
  }
}

/**
 * Saves a complete product, cloud first. A cloud row wins over the shipped
 * catalogue for its own id, so saving one product never hides the others.
 */
export async function saveProduct(product: Product): Promise<SaveResult> {
  if (!isSupabaseConfigured) {
    saveLocally(product);
    return { ok: true };
  }

  const saved = await insertProductToDB(product);
  if (!saved) {
    return { ok: false, message: 'Could not save the product. Check your connection and try again.' };
  }

  const cached = getCloudProducts();
  const exists = cached.some((existing) => existing.id === product.id);
  setCloudProducts(
    exists
      ? cached.map((existing) => (existing.id === product.id ? product : existing))
      : [product, ...cached]
  );
  return { ok: true };
}

/** Removes an admin-added product from the live catalogue, cloud first. */
export async function removeProduct(productId: string): Promise<SaveResult> {
  if (!isSupabaseConfigured) {
    deleteProduct(productId);
    return { ok: true };
  }

  const removed = await deleteProductFromDB(productId);
  if (!removed) {
    return { ok: false, message: 'Could not delete the product. Check your connection and try again.' };
  }

  setCloudProducts(getCloudProducts().filter((existing) => existing.id !== productId));
  deleteProduct(productId);
  return { ok: true };
}