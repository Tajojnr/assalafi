import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

const DISMISS_KEY = 'as_install_dismissed_at';
const DISMISS_DAYS = 7;
const SHOW_DELAY_MS = 6000;

interface InstallPromptProps {
  /** True once the browser has said the shop can be installed (App holds the event). */
  canInstall: boolean;
  onInstall: () => Promise<void>;
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosDevice(): boolean {
  const agent = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(agent) || (/Macintosh/i.test(agent) && navigator.maxTouchPoints > 1);
}

function wasDismissedRecently(): boolean {
  try {
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY));
    return dismissedAt > 0 && Date.now() - dismissedAt < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function rememberDismissal(): void {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    // Storage blocked: the banner may come back next visit, which is fine.
  }
}

export function InstallPrompt({ canInstall, onInstall }: InstallPromptProps) {
  const [isReady, setIsReady] = useState(false);
  const [isHidden, setIsHidden] = useState(() => isStandalone() || wasDismissedRecently());

  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const hide = () => {
    rememberDismissal();
    setIsHidden(true);
  };

  const install = async () => {
    try {
      await onInstall();
    } finally {
      hide();
    }
  };

  if (isHidden || !isReady) return null;
  const isIos = isIosDevice();
  if (!canInstall && !isIos) return null;

  return (
    <div
      role="dialog"
      aria-label="Install the As-Salafi app"
      className="fixed inset-x-3 top-3 z-50 sm:inset-x-auto sm:right-6 sm:top-6 sm:w-96 print:hidden"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-amber-glow/40 bg-gunmetal-900/95 p-3.5 shadow-2xl shadow-black/70 backdrop-blur-xl">
        <img
          src="/assets/assalafy-mark.webp"
          alt=""
          className="h-11 w-11 flex-shrink-0 rounded-xl border border-gunmetal-700 bg-gunmetal-800 object-contain p-1"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-titanium-100">Get the As-Salafi app</p>
          {canInstall ? (
            <>
              <p className="mt-0.5 text-xs leading-snug text-titanium-400">
                Open the shop from your home screen. No app store needed.
              </p>
              <button
                type="button"
                onClick={() => void install()}
                className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-amber-glow px-3.5 py-2 text-xs font-bold text-gunmetal-950 shadow-beveled-gold transition-colors hover:bg-amber-hover"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install</span>
              </button>
            </>
          ) : (
            <p className="mt-0.5 text-xs leading-snug text-titanium-400">
              Tap <Share className="mx-0.5 inline h-3.5 w-3.5 align-text-bottom text-amber-glow" /> in your
              browser, then choose “Add to Home Screen”.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={hide}
          aria-label="Close"
          className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gunmetal-800 text-titanium-400 transition-colors hover:text-titanium-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}