import { useState } from 'react';
import type { FormEvent } from 'react';
import { saveAdminName } from '../../lib/admin-auth';

interface NamePromptProps {
  onClose: () => void;
}

const AVATAR = '/assets/waving-welcome.webp';
const FALLBACK = '/assets/assalafy-logo.webp';

export function NamePrompt({ onClose }: NamePromptProps) {
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setError('');
    const result = await saveAdminName(name);
    setIsSaving(false);

    if (result.ok) {
      setSavedName(name.trim());
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="name-prompt-title"
        className="w-full max-w-md rounded-3xl border border-amber-glow/40 bg-gunmetal-900 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl shadow-black/80 sm:p-6"
      >
        <div className="flex items-end gap-3">
          <img
            src={AVATAR}
            alt=""
            aria-hidden
            onError={(event) => {
              const image = event.currentTarget;
              if (image.dataset.fallbackUsed) return;
              image.dataset.fallbackUsed = 'true';
              image.src = FALLBACK;
            }}
            className="h-28 w-20 flex-shrink-0 object-contain object-bottom drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)]"
          />
          <div className="min-w-0 flex-1 rounded-2xl border border-gunmetal-700 bg-gunmetal-950 px-4 py-3 text-sm text-titanium-100">
            {savedName === null ? (
              <p id="name-prompt-title" className="font-medium leading-relaxed">
                Welcome, admin. Please enter your name so I can greet you properly.
              </p>
            ) : (
              <p id="name-prompt-title" className="font-medium leading-relaxed">
                Your name is saved as {savedName}. You can change it, and your password, in Settings.
              </p>
            )}
          </div>
        </div>

        {savedName === null ? (
          <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-5 space-y-3">
            <label htmlFor="admin-display-name" className="block text-xs font-semibold text-titanium-300">
              Your name
            </label>
            <input
              id="admin-display-name"
              type="text"
              autoComplete="name"
              autoFocus
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError('');
              }}
              className="w-full rounded-xl border border-gunmetal-700 bg-gunmetal-950 px-3.5 py-3 text-base text-titanium-100 focus:border-amber-glow focus:outline-none sm:text-sm"
            />
            <p role="alert" aria-live="polite" className="min-h-5 text-sm text-status-danger">
              {error}
            </p>
            <button
              type="submit"
              disabled={isSaving || name.trim().length === 0}
              className="w-full rounded-xl bg-amber-glow px-4 py-3 text-sm font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isSaving ? 'Saving...' : 'Save my name'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl px-4 py-2 text-xs font-semibold text-titanium-400 transition-colors hover:text-titanium-100"
            >
              Skip for now
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="mt-5 w-full rounded-xl bg-amber-glow px-4 py-3 text-sm font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover"
          >
            Continue to the dashboard
          </button>
        )}
      </div>
    </div>
  );
}