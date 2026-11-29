import { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  getProducts,
  INVENTORY_EVENT,
  logTelemetry,
  setCloudProducts,
} from './lib/storage';
import { addToCart, changeQuantity, getCartCount, removeFromCart } from './lib/cart';
import {
  EMPTY_FILTERS,
  applyFilters,
  countActiveFilters,
  type CatalogFilters,
} from './lib/catalog-filter';
import { WARRANTY_DAYS } from './lib/policy';
import { parseRoute, routePath, type NavigableRoute, type Route } from './lib/routes';
import { getPageMeta } from './lib/seo';
import { fetchProductsFromDB } from './lib/supabase';
import { getStructuredData } from './lib/structured-data';
import { usePageMeta } from './lib/use-page-meta';
import { useStructuredData } from './lib/use-structured-data';
import type { CartItem, CategoryFilter, Product } from './types';
import { Navbar } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { ProductPage } from './components/ProductPage';
import { FilterSidebar } from './components/FilterSidebar';
import { Footer } from './components/Footer';
import { PolicyPage } from './components/PolicyPage';
import { FaqPage } from './components/FaqPage';
import { CartDrawer } from './components/CartDrawer';
import { AvatarDock } from './components/AvatarDock';
import { InstallPrompt } from './components/InstallPrompt';
import { CheckoutModal } from './components/CheckoutModal';
import { CustomOrderModal } from './components/CustomOrderModal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { NotFound404 } from './components/NotFound404';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const HOME: NavigableRoute = { name: 'home' };

const readRoute = (): Route =>
  parseRoute(window.location.pathname, window.location.search);

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newly listed' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
] as const;

type SortOption = (typeof SORT_OPTIONS)[number]['value'];

const isSortOption = (value: string): value is SortOption =>
  SORT_OPTIONS.some((option) => option.value === value);

const byNewest = (a: Product, b: Product): number => b.listedAt.localeCompare(a.listedAt);

/** Unpriced listings go last in both price orders. */
function sortProducts(products: Product[], sort: SortOption): Product[] {
  return [...products].sort((a, b) => {
    if (sort === 'newest') return byNewest(a, b);
    if (a.price === null && b.price === null) return byNewest(a, b);
    if (a.price === null) return 1;
    if (b.price === null) return -1;
    return sort === 'price_asc' ? a.price - b.price : b.price - a.price;
  });
}

/** Search covers name, brand and description only, never unconfirmed spec rows. */
function matchesSearch(product: Product, query: string): boolean {
  if (!query) return true;
  return [product.name, product.brand, product.description ?? ''].some((field) =>
    field.toLowerCase().includes(query),
  );
}

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [products, setProducts] = useState<Product[]>(getProducts);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<CatalogFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortOption>('newest');
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isCustomOrderOpen, setIsCustomOrderOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    logTelemetry('STORE_VISIT');

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => setInstallPrompt(null);
    const handlePopState = () => setRoute(readRoute());
    const handleInventoryChange = () => setProducts(getProducts());

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener(INVENTORY_EVENT, handleInventoryChange);
    window.addEventListener('storage', handleInventoryChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener(INVENTORY_EVENT, handleInventoryChange);
      window.removeEventListener('storage', handleInventoryChange);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchProductsFromDB()
      .then((cloudProducts) => {
        if (!cancelled && cloudProducts !== null && cloudProducts.length > 0) {
          setCloudProducts(cloudProducts);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const routeKey = route.name === 'product' ? `product:${route.id}` : route.name;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [routeKey]);

  /** Products in the chosen category that match the search; the filters narrow these. */
  const scopeProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter(
      (product) =>
        (selectedCategory === 'all' || product.category === selectedCategory) &&
        matchesSearch(product, query),
    );
  }, [products, selectedCategory, searchQuery]);

  const visibleProducts = useMemo(
    () => sortProducts(applyFilters(scopeProducts, filters), sort),
    [scopeProducts, filters, sort],
  );

  const activeFilterCount = countActiveFilters(filters);

  usePageMeta(getPageMeta(route, products));
  useStructuredData(getStructuredData(route, products));

  const navigate = (target: NavigableRoute) => {
    window.history.pushState({}, '', routePath(target));
    setRoute(target);
  };

  const showCatalogue = () => {
    if (route.name !== 'home') navigate(HOME);
  };

  const handleSelectCategory = (category: CategoryFilter) => {
    setSelectedCategory(category);
    setFilters(EMPTY_FILTERS);
    showCatalogue();
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    showCatalogue();
  };

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setFilters(EMPTY_FILTERS);
  };

  const handleTriggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') logTelemetry('PWA_INSTALL');
    setInstallPrompt(null);
  };

  const handleAddToCart = (product: Product) => {
    setCart((items) => addToCart(items, product));
  };

  const handleCheckout = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const openProduct = (product: Product) => navigate({ name: 'product', id: product.id });
  const openPolicy = () => navigate({ name: 'policy' });

  if (route.name === 'admin') {
    return <AdminDashboard />;
  }

  if (route.name === 'not_found') {
    return <NotFound404 onBackHome={() => navigate(HOME)} />;
  }

  const linkClass =
    'underline-offset-2 transition-colors hover:text-titanium-100 hover:underline';

  return (
    <div className="flex min-h-screen flex-col bg-gunmetal-950 font-sans text-titanium-100 selection:bg-amber-glow selection:text-gunmetal-950">
      <Navbar
        cartCount={getCartCount(cart)}
        onOpenCart={() => setIsCartOpen(true)}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onOpenCustomOrder={() => setIsCustomOrderOpen(true)}
        onTriggerInstall={handleTriggerInstall}
        canInstallPwa={installPrompt !== null}
      />

      <div className="border-b border-gunmetal-800 bg-gunmetal-900">
        <ul className="mx-auto flex max-w-7xl flex-wrap gap-x-6 gap-y-1 px-4 py-2 text-[11px] text-titanium-400">
          <li>{WARRANTY_DAYS}-day warranty on laptops</li>
          <li>Condition notes on every listing</li>
          <li>
            <button type="button" onClick={openPolicy} className={linkClass}>
              Warranty and policies
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => navigate({ name: 'faq' })}
              className={linkClass}
            >
              Questions and answers
            </button>
          </li>
        </ul>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        {route.name === 'policy' && <PolicyPage onBack={() => navigate(HOME)} />}

        {route.name === 'faq' && (
          <FaqPage onBack={() => navigate(HOME)} onOpenPolicy={openPolicy} />
        )}

        {route.name === 'product' &&
          (() => {
            const openedProduct = products.find((product) => product.id === route.id);
            return openedProduct ? (
              <ProductPage
                key={openedProduct.id}
                product={openedProduct}
                onBack={() => navigate(HOME)}
                onAddToCart={handleAddToCart}
              />
            ) : (
              <div className="rounded-2xl border border-gunmetal-800 bg-gunmetal-900 p-12 text-center">
                <p className="text-sm text-titanium-400">This listing is no longer available.</p>
                <button
                  type="button"
                  onClick={() => navigate(HOME)}
                  className="mt-4 rounded-xl bg-amber-glow px-5 py-2 text-xs font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover"
                >
                  Back to all listings
                </button>
              </div>
            );
          })()}

        {route.name === 'home' && (
          <div className="flex items-start gap-8">
            <FilterSidebar
              scope={scopeProducts}
              filters={filters}
              onChange={setFilters}
              resultCount={visibleProducts.length}
              isDrawerOpen={isFilterDrawerOpen}
              onCloseDrawer={() => setIsFilterDrawerOpen(false)}
            />

            <div className="min-w-0 flex-1">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsFilterDrawerOpen(true)}
                    className="flex items-center gap-1.5 rounded-lg border border-gunmetal-700 bg-gunmetal-800 px-3 py-1.5 text-xs font-semibold text-titanium-100 lg:hidden"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>
                      Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                    </span>
                  </button>
                  <p className="text-xs text-titanium-500">
                    <span className="font-bold text-titanium-100">
                      {visibleProducts.length}
                    </span>{' '}
                    {visibleProducts.length === 1 ? 'listing' : 'listings'}
                  </p>
                </div>

                <label className="flex items-center gap-2 text-xs text-titanium-400">
                  <span>Sort by</span>
                  <select
                    value={sort}
                    onChange={(event) => {
                      if (isSortOption(event.target.value)) setSort(event.target.value);
                    }}
                    className="rounded-lg border border-gunmetal-700 bg-gunmetal-800 px-2.5 py-1.5 text-titanium-100"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {visibleProducts.length === 0 ? (
                <div className="rounded-2xl border border-gunmetal-800 bg-gunmetal-900 p-16 text-center">
                  <p className="text-sm text-titanium-400">
                    No listings match your search or filters.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-4 rounded-xl bg-amber-glow px-5 py-2 text-xs font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
                  {visibleProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onOpen={openProduct}
                      onAddToCart={handleAddToCart}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer
        onOpenPolicy={openPolicy}
        onOpenFaq={() => navigate({ name: 'faq' })}
      />

      {isCartOpen && (
        <CartDrawer
          items={cart}
          onClose={() => setIsCartOpen(false)}
          onChangeQuantity={(productId, delta) =>
            setCart((items) => changeQuantity(items, productId, delta))
          }
          onRemove={(productId) => setCart((items) => removeFromCart(items, productId))}
          onCheckout={handleCheckout}
        />
      )}

      <AvatarDock
        products={products}
        onOpenProduct={openProduct}
        onOpenCustomOrder={() => setIsCustomOrderOpen(true)}
        onOpenPolicy={openPolicy}
        onAddToCart={handleAddToCart}
      />

      <InstallPrompt canInstall={installPrompt !== null} onInstall={handleTriggerInstall} />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cart}
        onClearCart={() => setCart([])}
      />

      <CustomOrderModal
        isOpen={isCustomOrderOpen}
        onClose={() => setIsCustomOrderOpen(false)}
      />
    </div>
  );
}