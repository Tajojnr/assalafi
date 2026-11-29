import { SHOP, whatsappUrl } from '../lib/policy';

interface FooterProps {
  onOpenPolicy: () => void;
  onOpenFaq: () => void;
}

const LINK_CLASS = 'transition-colors hover:text-titanium-100';

export function Footer({ onOpenPolicy, onOpenFaq }: FooterProps) {
  return (
    <footer className="border-t border-gunmetal-800 bg-gunmetal-900">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-xs text-titanium-400 sm:grid-cols-3">
        <div>
          <p className="text-sm font-bold text-titanium-100">{SHOP.name}</p>
          <p className="mt-1">{SHOP.address}</p>
        </div>

        <div className="space-y-1">
          <p className="font-bold uppercase tracking-wider text-titanium-300">Contact</p>
          <p>
            <a href={`tel:+${SHOP.whatsappNumber}`} className={LINK_CLASS}>
              {SHOP.phoneDisplay}
            </a>
          </p>
          <p>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLASS}
            >
              WhatsApp
            </a>
          </p>
          <p>
            <a href={`mailto:${SHOP.email}`} className={LINK_CLASS}>
              {SHOP.email}
            </a>
          </p>
        </div>

        <div className="space-y-1">
          <p className="font-bold uppercase tracking-wider text-titanium-300">Buying</p>
          <p>
            <button type="button" onClick={onOpenPolicy} className={LINK_CLASS}>
              Warranty and policies
            </button>
          </p>
          <p>
            <button type="button" onClick={onOpenFaq} className={LINK_CLASS}>
              Questions and answers
            </button>
          </p>
        </div>
      </div>

      <div className="border-t border-gunmetal-800 px-4 py-4 text-center text-[11px] text-titanium-600">
        &copy; {new Date().getFullYear()} {SHOP.name}
      </div>
    </footer>
  );
}