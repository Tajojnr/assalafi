import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { Product } from '../types';
import {
  CONDITION_ORDER,
  EMPTY_FILTERS,
  GPU_SERIES_LABELS,
  GPU_SERIES_ORDER,
  buildFacet,
  countActiveFilters,
  hasPriceFilter,
  toggleValue,
  type CatalogFilters,
  type FacetOption,
} from '../lib/catalog-filter';
import { CONDITION_LABELS } from '../lib/format';

const INPUT_CLASS =
  'w-full rounded-lg border border-gunmetal-700 bg-gunmetal-800 px-2.5 py-1.5 text-xs text-titanium-100 placeholder:text-titanium-600';

const parsePrice = (value: string): number | null => {
  if (value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

interface FilterGroupProps {
  title: string;
  children: ReactNode;
}

function FilterGroup({ title, children }: FilterGroupProps) {
  return (
    <fieldset className="border-b border-gunmetal-800 py-4">
      <legend className="mb-2 text-[11px] font-bold uppercase tracking-wider text-titanium-400">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

interface CheckboxRowProps {
  label: string;
  count: number;
  checked: boolean;
  onChange: () => void;
}

function CheckboxRow({ label, count, checked, onChange }: CheckboxRowProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-titanium-200">
      <span className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="h-3.5 w-3.5 accent-amber-glow"
        />
        <span>{label}</span>
      </span>
      <span className="text-titanium-500">{count}</span>
    </label>
  );
}

interface CheckboxFacetProps<T extends string> {
  title: string;
  options: FacetOption<T>[];
  selected: T[];
  getLabel: (value: T) => string;
  onToggle: (value: T) => void;
  scrollable?: boolean;
}

function CheckboxFacet<T extends string>({
  title,
  options,
  selected,
  getLabel,
  onToggle,
  scrollable = false,
}: CheckboxFacetProps<T>) {
  if (options.length === 0) return null;
  return (
    <FilterGroup title={title}>
      <div className={`space-y-1.5 ${scrollable ? 'max-h-56 overflow-y-auto pr-1' : ''}`}>
        {options.map(({ value, count }) => (
          <CheckboxRow
            key={value}
            label={getLabel(value)}
            count={count}
            checked={selected.includes(value)}
            onChange={() => onToggle(value)}
          />
        ))}
      </div>
    </FilterGroup>
  );
}

interface FilterPanelProps {
  scope: Product[];
  filters: CatalogFilters;
  onChange: (filters: CatalogFilters) => void;
}

function FilterPanel({ scope, filters, onChange }: FilterPanelProps) {
  const activeCount = countActiveFilters(filters);
  const rareCount = scope.filter((product) => product.isRare).length;
  const update = (changes: Partial<CatalogFilters>) => onChange({ ...filters, ...changes });

  return (
    <div>
      {activeCount > 0 && (
        <div className="flex justify-end pb-2">
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="text-xs font-semibold text-amber-glow hover:underline"
          >
            Clear all ({activeCount})
          </button>
        </div>
      )}

      <CheckboxFacet
        title="Brand"
        options={buildFacet(scope, (product) => product.brand, filters.brands)}
        selected={filters.brands}
        getLabel={(brand) => brand}
        onToggle={(brand) => update({ brands: toggleValue(filters.brands, brand) })}
        scrollable
      />

      <CheckboxFacet
        title="Graphics"
        options={buildFacet(
          scope,
          (product) => product.gpuSeries,
          filters.gpuSeries,
          GPU_SERIES_ORDER,
        )}
        selected={filters.gpuSeries}
        getLabel={(series) => GPU_SERIES_LABELS[series]}
        onToggle={(series) => update({ gpuSeries: toggleValue(filters.gpuSeries, series) })}
      />

      <CheckboxFacet
        title="Condition"
        options={buildFacet(
          scope,
          (product) => product.condition,
          filters.conditions,
          CONDITION_ORDER,
        )}
        selected={filters.conditions}
        getLabel={(condition) => CONDITION_LABELS[condition]}
        onToggle={(condition) =>
          update({ conditions: toggleValue(filters.conditions, condition) })
        }
      />

      <FilterGroup title="Price (naira)">
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Min"
            aria-label="Minimum price in naira"
            value={filters.minPrice ?? ''}
            onChange={(event) => update({ minPrice: parsePrice(event.target.value) })}
            className={INPUT_CLASS}
          />
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Max"
            aria-label="Maximum price in naira"
            value={filters.maxPrice ?? ''}
            onChange={(event) => update({ maxPrice: parsePrice(event.target.value) })}
            className={INPUT_CLASS}
          />
        </div>
        {hasPriceFilter(filters) && (
          <p className="mt-2 text-[11px] leading-snug text-titanium-500">
            Listings without a price are hidden while a price range is set.
          </p>
        )}
      </FilterGroup>

      {(rareCount > 0 || filters.rareOnly) && (
        <FilterGroup title="Collection">
          <CheckboxRow
            label="Rare finds only"
            count={rareCount}
            checked={filters.rareOnly}
            onChange={() => update({ rareOnly: !filters.rareOnly })}
          />
        </FilterGroup>
      )}
    </div>
  );
}

interface FilterDrawerProps extends FilterPanelProps {
  resultCount: number;
  onClose: () => void;
}

function FilterDrawer({ scope, filters, onChange, resultCount, onClose }: FilterDrawerProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex bg-gunmetal-950/80 backdrop-blur-sm lg:hidden"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Filters"
        className="flex h-full w-full max-w-xs flex-col border-r border-gunmetal-700 bg-gunmetal-900 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gunmetal-800 p-4">
          <h3 className="text-sm font-bold text-titanium-100">Filters</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="rounded-xl bg-gunmetal-800 p-2 text-titanium-400 transition-colors hover:text-titanium-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-3">
          <FilterPanel scope={scope} filters={filters} onChange={onChange} />
        </div>

        <div className="border-t border-gunmetal-800 p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-amber-glow py-3 text-xs font-bold uppercase tracking-wider text-gunmetal-950 transition-colors hover:bg-amber-hover"
          >
            Show {resultCount} {resultCount === 1 ? 'listing' : 'listings'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface FilterSidebarProps {
  /** Products matching the current category and search; facet counts are taken from these. */
  scope: Product[];
  filters: CatalogFilters;
  onChange: (filters: CatalogFilters) => void;
  resultCount: number;
  isDrawerOpen: boolean;
  onCloseDrawer: () => void;
}

export function FilterSidebar({
  scope,
  filters,
  onChange,
  resultCount,
  isDrawerOpen,
  onCloseDrawer,
}: FilterSidebarProps) {
  return (
    <>
      <aside className="hidden w-60 flex-shrink-0 lg:block">
        <div className="sticky top-24">
          <h3 className="mb-1 text-sm font-bold text-titanium-100">Filters</h3>
          <FilterPanel scope={scope} filters={filters} onChange={onChange} />
        </div>
      </aside>

      {isDrawerOpen && (
        <FilterDrawer
          scope={scope}
          filters={filters}
          onChange={onChange}
          resultCount={resultCount}
          onClose={onCloseDrawer}
        />
      )}
    </>
  );
}