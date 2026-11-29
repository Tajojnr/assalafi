import { useState } from 'react';
import { ArrowLeft, MessageCircle, ShoppingBag } from 'lucide-react';
import type { GpuSeries, Product, ProductCategory } from '../types';
import { sounds } from '../lib/audio';
import {
  CONDITION_LABELS,
  canAddToCart,
  formatNaira,
  formatPrice,
  getAvailabilityLabel,
  getDiscountPercent,
} from '../lib/format';
import {
  DISCLOSURES,
  PRE_ORDER_TERMS,
  SWAP_CONDITIONS,
  SWAP_NOTE,
  WARRANTY_DAYS,
  WARRANTY_EXCLUSIONS,
  WARRANTY_TERMS,
  whatsappUrl,
} from '../lib/policy';

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  gaming_laptops: 'Gaming laptops',
  laptops: 'Laptops',
  iphones: 'iPhones',
  samsung: 'Samsung',
  gaming_phones: 'Gaming phones',
  consoles_vr: 'Consoles and VR',
  mice: 'Mice',
  headsets: 'Headsets',
  earbuds: 'Earbuds',
  laptop_stands: 'Laptop stands',
  coolers: 'Coolers',
  workspace: 'Workspace',
  power: 'Power and connectivity',
  setups: 'Setups',
};

const GPU_LABELS: Record<GpuSeries, string> = {
  rtx_40: 'RTX 40 series',
  rtx_30: 'RTX 30 series',
  rtx_20: 'RTX 20 series',
  gtx: 'GTX series',
};

interface ProductPageProps {
  product: Product;
  onBack: () => void;
  onAddToCart: (product: Product) => void;
}

interface SpecRow {
  label: string;
  value: string;
}

function isLaptop(product: Product): boolean {
  return product.category === 'gaming_laptops' || product.category === 'laptops';
}

function buildSpecRows(product: Product): SpecRow[] {
  const rows: SpecRow[] = [
    { label: 'Brand', value: product.brand },
    { label: 'Category', value: CATEGORY_LABELS[product.category] },
    { label: 'Condition', value: CONDITION_LABELS[product.condition] },
  ];
  if (product.gpuSeries) {
    rows.push({ label: 'Graphics series', value: GPU_LABELS[product.gpuSeries] });
  }
  if (product.specsConfirmed) rows.push(...product.specs);
  return rows;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-5">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-titanium-100">
        {title}
      </h2>
      {children}
    </section>
  );
}

function BulletList({ items }: { items: readonly string[] }) {
  return (
    <ul className="space-y-1.5 text-sm text-titanium-300">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <span aria-hidden="true" className="mt-2 h-1 w-1 flex-shrink-0 rounded-full bg-titanium-400" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function ProductPage({ product, onBack, onAddToCart }: ProductPageProps) {
  const [imageIndex, setImageIndex] = useState(0);

  const image = product.images[imageIndex] ?? product.images[0];
  const discount = getDiscountPercent(product);
  const purchasable = canAddToCart(product);
  const soldOut = product.stockCount === 0;
  const laptop = isLaptop(product);
  const showUsedNotes = product.condition !== 'new';
  const specRows = buildSpecRows(product);

  const enquiryUrl = whatsappUrl(
    `Hello, I would like to ask about the ${product.name}${
      product.price === null ? '.' : ` listed at ${formatNaira(product.price)}.`
    }`,
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6">
      <button
        type="button"
        onClick={() => {
          sounds.click();
          onBack();
        }}
        className="mb-4 inline-flex items-center gap-2 text-sm text-titanium-300 transition-colors hover:text-amber-glow"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to results
      </button>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <div className="relative flex h-80 items-center justify-center overflow-hidden rounded-2xl border border-gunmetal-700 bg-gunmetal-800 sm:h-[28rem]">
            {image ? (
              <img src={image} alt={product.name} className="max-h-full w-auto object-contain" />
            ) : (
              <span className="text-sm text-titanium-400">No photo yet</span>
            )}
            {product.imageIsPlaceholder && (
              <span className="absolute bottom-3 left-3 rounded bg-gunmetal-950/80 px-2.5 py-1 text-xs text-titanium-300">
                Representative image
              </span>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {product.images.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setImageIndex(index)}
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={index === imageIndex}
                  className={`h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border bg-gunmetal-800 p-1 ${
                    index === imageIndex ? 'border-amber-glow' : 'border-gunmetal-700'
                  }`}
                >
                  <img src={src} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}

          {product.imageIsPlaceholder && (
            <p className="mt-3 text-xs text-titanium-400">
              This is a stand-in photo of a similar model. Ask us on WhatsApp for photos of the
              actual unit.
            </p>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-titanium-400">{product.brand}</p>
            <h1 className="mt-1 text-2xl font-bold text-titanium-100 sm:text-3xl">
              {product.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded border border-gunmetal-700 bg-gunmetal-800 px-2.5 py-1 text-xs font-medium text-titanium-300">
                {CONDITION_LABELS[product.condition]}
              </span>
              {product.isRare && (
                <span className="rounded border border-amber-glow/50 px-2.5 py-1 text-xs font-medium text-amber-glow">
                  Rare find
                </span>
              )}
              {product.isPreOrder && (
                <span className="rounded border border-gunmetal-700 px-2.5 py-1 text-xs font-medium text-titanium-300">
                  Pre-order
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-5">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold text-amber-glow">
                {formatPrice(product.price)}
              </span>
              {discount !== null && product.originalPrice !== undefined && (
                <>
                  <span className="text-sm text-titanium-500 line-through">
                    {formatNaira(product.originalPrice)}
                  </span>
                  <span className="rounded bg-amber-glow px-2 py-0.5 text-xs font-bold text-gunmetal-950">
                    {discount}% off
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-sm text-titanium-400">{getAvailabilityLabel(product)}</p>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              {purchasable && (
                <button
                  type="button"
                  onClick={() => {
                    sounds.click();
                    onAddToCart(product);
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-glow px-5 py-3 text-sm font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to bag
                </button>
              )}
              {soldOut && (
                <span className="flex flex-1 items-center justify-center rounded-xl border border-gunmetal-700 px-5 py-3 text-sm font-bold text-titanium-400">
                  Sold out
                </span>
              )}
              <a
                href={enquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-amber-glow px-5 py-3 text-sm font-bold text-amber-glow transition-colors hover:bg-amber-glow hover:text-gunmetal-950"
              >
                <MessageCircle className="h-4 w-4" />
                Ask on WhatsApp
              </a>
            </div>

            <ul className="mt-4 space-y-1.5 border-t border-gunmetal-700 pt-4 text-sm text-titanium-300">
              {product.isPreOrder ? (
                <li>Pre-order: this item is not covered by the warranty.</li>
              ) : (
                laptop && <li>{WARRANTY_DAYS}-day warranty from the date on your receipt.</li>
              )}
              {product.condition === 'ungraded' && (
                <li>
                  This unit has not been graded yet. Ask us on WhatsApp for its exact condition
                  before you buy.
                </li>
              )}
              {product.price === null && (
                <li>Price on request. Message us and we will confirm the price.</li>
              )}
            </ul>
          </div>

          {product.description && (
            <Section title="Description">
              <p className="text-sm leading-relaxed text-titanium-300">{product.description}</p>
            </Section>
          )}

          <Section title="Item specifics">
            <dl className="divide-y divide-gunmetal-800 text-sm">
              {specRows.map((row, index) => (
                <div key={`${row.label}-${index}`} className="flex justify-between gap-4 py-2">
                  <dt className="text-titanium-400">{row.label}</dt>
                  <dd className="text-right text-titanium-100">{row.value}</dd>
                </div>
              ))}
            </dl>
            {!product.specsConfirmed && (
              <p className="mt-3 text-xs text-titanium-400">
                Full specs on request. Message us on WhatsApp for the exact configuration of this
                unit.
              </p>
            )}
          </Section>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {showUsedNotes && (
          <Section title="About used items">
            <BulletList items={laptop ? DISCLOSURES : DISCLOSURES.slice(0, 1)} />
          </Section>
        )}

        {product.isPreOrder && (
          <Section title="Pre-order terms">
            <BulletList items={PRE_ORDER_TERMS} />
          </Section>
        )}

        {laptop && !product.isPreOrder && (
          <Section title={`${WARRANTY_DAYS}-day warranty`}>
            <BulletList items={WARRANTY_TERMS} />
            <details className="mt-3 text-sm text-titanium-300">
              <summary className="cursor-pointer font-medium text-titanium-100">
                What is not covered
              </summary>
              <div className="mt-2">
                <BulletList items={WARRANTY_EXCLUSIONS} />
              </div>
            </details>
          </Section>
        )}

        {laptop && (
          <Section title="Swap for returning customers">
            <p className="mb-3 text-sm text-titanium-300">{SWAP_NOTE}</p>
            <BulletList items={SWAP_CONDITIONS} />
          </Section>
        )}
      </div>
    </div>
  );
}