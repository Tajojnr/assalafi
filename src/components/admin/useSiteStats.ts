import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

export interface SiteStats {
  visitorsToday: number;
  visitorsWeek: number;
  installsWeek: number;
  installsTotal: number;
  appUsersWeek: number;
}

export interface SiteStatsState {
  stats: SiteStats | null;
  isLoading: boolean;
}

/** Loads the site numbers, and again each time the admin data finishes refreshing. */
export function useSiteStats(isDataLoading: boolean): SiteStatsState {
  const [state, setState] = useState<SiteStatsState>({ stats: null, isLoading: true });

  useEffect(() => {
    if (isDataLoading) return;
    let isCurrent = true;

    const load = async () => {
      try {
        if (!supabase) throw new Error('Supabase is not configured');
        const { data, error } = await supabase.rpc('site_stats');
        if (error) throw error;
        if (isCurrent) setState({ stats: data as SiteStats, isLoading: false });
      } catch (error) {
        console.warn('site_stats failed:', error);
        if (isCurrent) setState({ stats: null, isLoading: false });
      }
    };

    void load();
    return () => {
      isCurrent = false;
    };
  }, [isDataLoading]);

  return state;
}