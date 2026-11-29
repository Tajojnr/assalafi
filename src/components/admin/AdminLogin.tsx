import { useState } from 'react';
import type { FormEvent } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { signInAdmin } from '../../lib/admin-auth';
import { SHOP } from '../../lib/policy';

export function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordShown, setIsPasswordShown] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = email.trim().length > 0 && password.length > 0 && !isSubmitting;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setIsSubmitting(true);
    setError('');
    const result = await signInAdmin(email, password);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.message);
      setPassword('');
    }
    // On success the dashboard shell hears the session change and swaps this screen out.
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gunmetal-950 px-4 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-glow/15 blur-3xl sm:h-96 sm:w-96"
      />

      <div className="relative w-full max-w-sm rounded-3xl border border-amber-glow/30 bg-gunmetal-900 p-6 shadow-2xl shadow-black/80 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span
            aria-hidden
            className="flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-glow/50 bg-gunmetal-800 text-xl font-bold text-amber-glow shadow-beveled-gold"
          >
            AS
          </span>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-widest text-titanium-400">
            {SHOP.name}
          </p>
          <h1 className="mt-1 text-xl font-bold text-titanium-100">Admin sign in</h1>
          <p className="mt-1 text-xs text-titanium-400">Owner access only</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-titanium-300">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              className="mt-1.5 w-full rounded-xl border border-gunmetal-700 bg-gunmetal-950 px-3.5 py-3 text-base text-titanium-100 placeholder:text-titanium-500 focus:border-amber-glow focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold text-titanium-300">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password"
                type={isPasswordShown ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                className="w-full rounded-xl border border-gunmetal-700 bg-gunmetal-950 py-3 pl-3.5 pr-12 text-base text-titanium-100 placeholder:text-titanium-500 focus:border-amber-glow focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setIsPasswordShown((current) => !current)}
                aria-label={isPasswordShown ? 'Hide password' : 'Show password'}
                aria-pressed={isPasswordShown}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-titanium-400 transition-colors hover:text-titanium-100"
              >
                {isPasswordShown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <p role="alert" aria-live="polite" className="min-h-5 text-sm text-status-danger">
            {error}
          </p>

          <button
            type="submit"
            disabled={!canSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-glow px-4 py-3 text-sm font-bold text-gunmetal-950 shadow-beveled-gold transition-colors hover:bg-amber-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isSubmitting ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}