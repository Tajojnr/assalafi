import { supabase } from './supabase';

const ADMIN_PATH = '/asslafydashboardadmin';
const VISITOR_KEY = 'as_visitor_id';
const IGNORE_KEY = 'as_ignore_tracking';

type SiteEvent = 'visit' | 'app_installed' | 'app_opened';

function getVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing) return existing;
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(VISITOR_KEY, id);
    return id;
  } catch {
    return 'anonymous';
  }
}

function shouldSkip(): boolean {
  if (window.location.pathname.startsWith(ADMIN_PATH)) return true;
  if (navigator.webdriver || /bot|crawl|spider|headless/i.test(navigator.userAgent)) return true;
  try {
    return localStorage.getItem(IGNORE_KEY) === '1';
  } catch {
    return false;
  }
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

async function logEvent(event: SiteEvent): Promise<void> {
  try {
    if (!supabase) return;
    await supabase.from('site_events').insert({
      visitor_id: getVisitorId(),
      event,
      path: window.location.pathname.slice(0, 200),
    });
  } catch {
    // Tracking must never break the shop.
  }
}

/** Logs each event at most once per browser tab session. */
function logOncePerSession(event: SiteEvent): void {
  const key = `as_logged_${event}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    // Storage blocked: log anyway.
  }
  void logEvent(event);
}

/** Call once when the site starts. */
export function startSiteTracking(): void {
  if (typeof window === 'undefined' || shouldSkip()) return;

  logOncePerSession('visit');
  if (isStandalone()) logOncePerSession('app_opened');

  window.addEventListener('appinstalled', () => {
    void logEvent('app_installed');
  });
}