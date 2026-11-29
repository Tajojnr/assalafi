import { useCallback, useEffect, useRef, useState } from 'react';
import type { CustomOrder, Expense, Order, Product } from '../../types';
import {
  INVENTORY_EVENT,
  getCustomOrders,
  getExpenses,
  getOrders,
  getProducts
} from '../../lib/storage';
import {
  fetchCustomOrdersFromDB,
  fetchExpensesFromDB,
  fetchOrdersFromDB
} from '../../lib/supabase';

export type DataSource = 'cloud' | 'local';

export interface AdminData {
  orders: Order[];
  customOrders: CustomOrder[];
  expenses: Expense[];
  products: Product[];
  sources: {
    orders: DataSource;
    customOrders: DataSource;
    expenses: DataSource;
  };
  isLoading: boolean;
  refresh: () => Promise<void>;
}

type Snapshot = Omit<AdminData, 'isLoading' | 'refresh'>;

function readLocalSnapshot(): Snapshot {
  return {
    orders: getOrders(),
    customOrders: getCustomOrders(),
    expenses: getExpenses(),
    products: getProducts(),
    sources: { orders: 'local', customOrders: 'local', expenses: 'local' }
  };
}

export function useAdminData(): AdminData {
  const [snapshot, setSnapshot] = useState<Snapshot>(readLocalSnapshot);
  const [isLoading, setIsLoading] = useState(true);
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    latestRequest.current += 1;
    const requestId = latestRequest.current;
    setIsLoading(true);

    const [cloudOrders, cloudCustomOrders, cloudExpenses] = await Promise.all([
      fetchOrdersFromDB().catch(() => null),
      fetchCustomOrdersFromDB().catch(() => null),
      fetchExpensesFromDB().catch(() => null)
    ]);

    // A newer refresh started, or the component unmounted: drop this result.
    if (requestId !== latestRequest.current) return;

    setSnapshot({
      orders: cloudOrders ?? getOrders(),
      customOrders: cloudCustomOrders ?? getCustomOrders(),
      expenses: cloudExpenses ?? getExpenses(),
      products: getProducts(),
      sources: {
        orders: cloudOrders ? 'cloud' : 'local',
        customOrders: cloudCustomOrders ? 'cloud' : 'local',
        expenses: cloudExpenses ? 'cloud' : 'local'
      }
    });
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void refresh();

    const refreshProducts = () => {
      setSnapshot((prev) => ({ ...prev, products: getProducts() }));
    };
    window.addEventListener(INVENTORY_EVENT, refreshProducts);
    window.addEventListener('storage', refreshProducts);

    return () => {
      latestRequest.current += 1;
      window.removeEventListener(INVENTORY_EVENT, refreshProducts);
      window.removeEventListener('storage', refreshProducts);
    };
  }, [refresh]);

  return { ...snapshot, isLoading, refresh };
}