import { ArrowLeft, MessageCircle } from 'lucide-react';
import { FAQ_ITEMS } from '../lib/faq';
import { SHOP, whatsappUrl } from '../lib/policy';

interface FaqPageProps {
  onBack: () => void;
  onOpenPolicy: () => void;
}

export function FaqPage({ onBack, onOpenPolicy }: FaqPageProps) {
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
        <h1 className="text-2xl font-extrabold text-titanium-100">
          Frequently asked questions
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-titanium-400">
          Straight answers about warranty, used items and swaps at {SHOP.name}. The full terms
          are on the{' '}
          <button
            type="button"
            onClick={onOpenPolicy}
            className="underline underline-offset-2 transition-colors hover:text-titanium-100"
          >
            warranty and policies page
          </button>
          .
        </p>
      </header>

      <div className="space-y-3">
        {FAQ_ITEMS.map((item) => (
          <section
            key={item.question}
            className="rounded-2xl border border-gunmetal-800 bg-gunmetal-900 p-6"
          >
            <h2 className="text-base font-bold text-titanium-100">{item.question}</h2>
            <p className="mt-2 text-sm leading-relaxed text-titanium-300">{item.answer}</p>
          </section>
        ))}
      </div>

      <section className="rounded-2xl border border-gunmetal-800 bg-gunmetal-900 p-6">
        <h2 className="text-base font-bold text-titanium-100">Still have a question?</h2>
        <p className="mt-2 text-sm leading-relaxed text-titanium-300">
          Message the shop on WhatsApp or call {SHOP.phoneDisplay}.
        </p>
        <a
          href={whatsappUrl('Hello, I have a question before I buy.')}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-amber-glow px-4 py-2.5 text-xs font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Message us on WhatsApp</span>
        </a>
      </section>
    </div>
  );
}