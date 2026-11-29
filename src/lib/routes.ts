export const ADMIN_PATH = '/asslafydashboardadmin';

const PRODUCT_PREFIX = '/product/';

export type Route =
  | { name: 'home' }
  | { name: 'product'; id: string }
  | { name: 'policy' }
  | { name: 'faq' }
  | { name: 'admin' }
  | { name: 'not_found' };

/** Routes that have a URL of their own. */
export type NavigableRoute = Exclude<Route, { name: 'not_found' }>;

export const productPath = (id: string): string =>
  `${PRODUCT_PREFIX}${encodeURIComponent(id)}`;

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

/**
 * Maps a URL to a route. The old `/?item=<id>` links still resolve to the
 * product page, so anything already shared keeps working.
 */
export function parseRoute(pathname: string, search = ''): Route {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  if (path === '' || path === '/') {
    const legacyId = new URLSearchParams(search).get('item');
    return legacyId ? { name: 'product', id: legacyId } : { name: 'home' };
  }
  if (path === '/policy') return { name: 'policy' };
  if (path === '/faq') return { name: 'faq' };
  if (path === ADMIN_PATH) return { name: 'admin' };

  if (path.startsWith(PRODUCT_PREFIX)) {
    const id = safeDecode(path.slice(PRODUCT_PREFIX.length));
    if (id && !id.includes('/')) return { name: 'product', id };
  }

  return { name: 'not_found' };
}

export function routePath(route: NavigableRoute): string {
  switch (route.name) {
    case 'home':
      return '/';
    case 'product':
      return productPath(route.id);
    case 'policy':
      return '/policy';
    case 'faq':
      return '/faq';
    case 'admin':
      return ADMIN_PATH;
  }
}