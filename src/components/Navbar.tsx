import { useEffect, useRef, useState } from 'react';
import { Download, PackagePlus, Search, ShoppingBag, X } from 'lucide-react';
import type { CategoryFilter } from '../types';
import { sounds } from '../lib/audio';
import { SHOP, whatsappUrl } from '../lib/policy';

const LOGO_PRIMARY = '/assets/assalafy-logo.webp';
const LOGO_FALLBACK = '/assets/assalafy-mark.webp';

/** Scrolled distance below which the header is always visible. */
const ALWAYS_SHOWN_Y = 80;
/** Scroll movement (px) needed before the header changes direction. */
const SCROLL_THRESHOLD = 8;

interface CategoryTab {
  id: CategoryFilter;
  label: string;
}

const CATEGORY_TABS: readonly CategoryTab[] = [
  { id: 'all', label: 'All items' },
  { id: 'gaming_laptops', label: 'Gaming laptops' },
  { id: 'laptops', label: 'Laptops' },
  { id: 'iphones', label: 'iPhones' },
  { id: 'samsung', label: 'Samsung' },
  { id: 'gaming_phones', label: 'Gaming phones' },
  { id: 'consoles_vr', label: 'Consoles and VR' },
  { id: 'mice', label: 'Mice' },
  { id: 'headsets', label: 'Headsets' },
  { id: 'earbuds', label: 'Earbuds' },
  { id: 'laptop_stands', label: 'Laptop stands' },
  { id: 'coolers', label: 'Coolers' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'power', label: 'Power and connectivity' },
  { id: 'setups', label: 'Setups' },
];

interface NavbarProps {
  selectedCategory: CategoryFilter;
  onSelectCategory: (category: CategoryFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenCustomOrder: () => void;
  onTriggerInstall: () => void;
  canInstallPwa: boolean;
}

/** Swaps to the fallback logo once, so a missing fallback cannot loop. */
function swapToFallbackLogo(event: { currentTarget: HTMLImageElement }): void {
  const image = event.currentTarget;
  if (image.dataset.fallbackUsed) return;
  image.dataset.fallbackUsed = 'true';
  image.src = LOGO_FALLBACK;
}

export function Navbar({
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
  onOpenCustomOrder,
  onTriggerInstall,
  canInstallPwa,
}: NavbarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastScrollY = useRef(0);
  const isFrameQueued = useRef(false);

  const [isScrolled, setIsScrolled] = useState(false);
  const [isScrollHidden, setIsScrollHidden] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const isHidden = isScrollHidden && !isSearchFocused;

  useEffect(() => {
    const update = () => {
      isFrameQueued.current = false;
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY.current;

      setIsScrolled(currentY > SCROLL_THRESHOLD);

      if (currentY < ALWAYS_SHOWN_Y) {
        setIsScrollHidden(false);
        lastScrollY.current = currentY;
      } else if (delta > SCROLL_THRESHOLD) {
        setIsScrollHidden(true);
        lastScrollY.current = currentY;
      } else if (delta < -SCROLL_THRESHOLD) {
        setIsScrollHidden(false);
        lastScrollY.current = currentY;
      }
    };

    const handleScroll = () => {
      if (isFrameQueued.current) return;
      isFrameQueued.current = true;
      window.requestAnimationFrame(update);
    };

    lastScrollY.current = window.scrollY;
    update();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/') return;
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const selectCategory = (category: CategoryFilter) => {
    sounds.click();
    onSelectCategory(category);
  };

  const handleLogoClick = () => {
    selectCategory('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header
      onFocusCapture={() => setIsScrollHidden(false)}
      className={`sticky top-0 z-40 w-full border-b border-gunmetal-700 bg-gunmetal-900/95 pt-[env(safe-area-inset-top)] backdrop-blur transition-[transform,box-shadow] duration-300 motion-reduce:transition-none ${
        isHidden ? '-translate-y-full' : 'translate-y-0'
      } ${isScrolled ? 'shadow-lg shadow-black/50' : ''}`}
    >
      <div className="mx-auto hidden max-w-7xl items-center justify-between border-b border-gunmetal-800 px-4 py-1.5 text-[11px] text-titanium-400 sm:px-6 md:flex lg:px-8">
        <span>
          {SHOP.name}, {SHOP.address}
        </span>
        <a
          href={whatsappUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-titanium-300 transition-colors hover:text-amber-glow"
        >
          Chat on WhatsApp
        </a>
      </div>

      <div className="mx-auto max-w-7xl px-3 py-2 sm:px-6 sm:py-3 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 md:flex-nowrap md:gap-6">
          <button
            type="button"
            onClick={handleLogoClick}
            className="flex flex-shrink-0 items-center gap-2.5 text-left active:opacity-70"
            aria-label={`${SHOP.name}, show all items`}
          >
            <img
              src={LOGO_PRIMARY}
              alt=""
              className="h-10 w-10 flex-shrink-0 object-contain"
              onError={swapToFallbackLogo}
            />
            <span>
              <span className="block text-base font-extrabold uppercase leading-tight tracking-wider text-titanium-100 sm:text-lg">
                As-salafi <span className="text-amber-glow">Gadgets</span>
              </span>
              <span className="hidden text-xs text-titanium-400 sm:block">
                Gaming laptops and gadgets, Kaduna
              </span>
            </span>
          </button>

          <div className="relative order-last w-full md:order-none md:max-w-md md:flex-1">
            <Search
              className="pointer-events-none absolute inset-y-0 left-3.5 my-auto h-4 w-4 text-titanium-400"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              placeholder="Search laptops, phones and accessories"
              aria-label="Search the shop"
              className="w-full rounded-full border border-gunmetal-700 bg-gunmetal-800 py-2.5 pl-10 pr-10 text-base text-titanium-100 placeholder-titanium-500 focus:border-amber-glow focus:outline-none sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  sounds.click();
                  onSearchChange('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-titanium-400 hover:text-amber-glow"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {canInstallPwa && (
              <button
                type="button"
                onClick={onTriggerInstall}
                aria-label="Install the app"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-gunmetal-700 bg-gunmetal-800 px-3 text-xs font-semibold text-titanium-200 transition-all hover:border-amber-glow hover:text-amber-glow active:scale-95"
              >
                <Download className="h-4 w-4" />
                <span className="hidden lg:inline">Install app</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sounds.click();
                onOpenCustomOrder();
              }}
              aria-label="Request an item"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-gunmetal-700 bg-gunmetal-800 px-3 text-xs font-semibold text-titanium-200 transition-all hover:border-amber-glow hover:text-amber-glow active:scale-95"
            >
              <PackagePlus className="h-4 w-4" />
              <span className="hidden sm:inline">Request an item</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sounds.click();
                onOpenCart();
              }}
              aria-label={`Open your bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-amber-glow px-3.5 text-xs font-bold text-gunmetal-950 transition-all hover:bg-amber-hover active:scale-95 sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gunmetal-950 px-1 text-xs font-bold text-amber-glow">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Categories"
          className="no-scrollbar mt-2 flex items-center gap-2 overflow-x-auto border-t border-gunmetal-800 pb-1 pt-2.5 sm:mt-3"
        >
          {CATEGORY_TABS.map((tab) => {
            const isSelected = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => selectCategory(tab.id)}
                className={`flex-shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                  isSelected
                    ? 'border-amber-glow bg-amber-glow font-bold text-gunmetal-950'
                    : 'border-gunmetal-700 bg-gunmetal-800 text-titanium-300 hover:border-titanium-400 hover:text-titanium-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}