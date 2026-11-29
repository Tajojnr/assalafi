import type { ReactNode } from 'react';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import {
  DISCLOSURES,
  PRE_ORDER_TERMS,
  RETURN_DAYS,
  RETURN_TERMS,
  SHOP,
  SWAP_CONDITIONS,
  SWAP_NOTE,
  WARRANTY_DAYS,
  WARRANTY_EXCLUSIONS,
  WARRANTY_TERMS,
  whatsappUrl,
} from '../lib/policy';

interface PolicySectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

function PolicySection({ id, title, children }: PolicySectionProps) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-2xl border border-gunmetal-800 bg-gunmetal-900 p-6"
    >
      <h2 id={id} className="text-base font-bold text-titanium-100">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-titanium-300">
        {children}
      </div>
    </section>
  );
}

function BulletList({ items }: { items: readonly string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

interface PolicyPageProps {
  onBack: () => void;
}

export function PolicyPage({ onBack }: PolicyPageProps) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs font-semibold text-titanium-400 transition-colors hover:text-titanium-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to all listings</span>
      </button>

      <header>
        <h1 className="text-2xl font-extrabold text-titanium-100">Warranty and policies</h1>
        <p className="mt-2 text-sm leading-relaxed text-titanium-400">
          What you can expect when you buy from {SHOP.name}. Please read the notes on used
          items before you pay.
        </p>
      </header>

      <PolicySection id="used-items" title="About used items">
        <BulletList items={DISCLOSURES} />
      </PolicySection>

      <PolicySection id="warranty" title={`Warranty on laptops: ${WARRANTY_DAYS} days`}>
        <BulletList items={WARRANTY_TERMS} />
        <div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-titanium-400">
            Not covered
          </h3>
          <BulletList items={WARRANTY_EXCLUSIONS} />
        </div>
      </PolicySection>

      <PolicySection id="returns" title={`Returns: ${RETURN_DAYS} days`}>
        <BulletList items={RETURN_TERMS} />
        <p>
          This is separate from the {WARRANTY_DAYS}-day warranty above, which covers defects in
          laptops.
        </p>
      </PolicySection>

      <PolicySection id="pre-orders" title="Pre-orders">
        <BulletList items={PRE_ORDER_TERMS} />
      </PolicySection>

      <PolicySection id="swaps" title="Swaps for returning customers">
        <p>{SWAP_NOTE}</p>
        <ol className="list-decimal space-y-2 pl-5">
          {SWAP_CONDITIONS.map((condition) => (
            <li key={condition}>{condition}</li>
          ))}
        </ol>
      </PolicySection>

      <PolicySection id="questions" title="Questions before you buy">
        <p>
          Ask about the exact condition, battery health or screen of any listing. We will
          answer on WhatsApp or by phone on {SHOP.phoneDisplay}.
        </p>
        <a
          href={whatsappUrl('Hello, I have a question about a listing.')}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-amber-glow px-4 py-2.5 text-xs font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Message us on WhatsApp</span>
        </a>
      </PolicySection>
    </div>
  );
}