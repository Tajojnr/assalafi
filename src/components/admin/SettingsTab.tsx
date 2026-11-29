import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  MIN_PASSWORD_LENGTH,
  changeAdminPassword,
  getAdminName,
  saveAdminName
} from '../../lib/admin-auth';

interface SettingsTabProps {
  session: Session;
}

interface Feedback {
  kind: 'ok' | 'error';
  text: string;
}

const INPUT =
  'mt-1.5 w-full rounded-xl border border-gunmetal-700 bg-gunmetal-950 px-3.5 py-3 text-base text-titanium-100 focus:border-amber-glow focus:outline-none sm:text-sm';
const LABEL = 'block text-xs font-semibold text-titanium-300';
const BUTTON =
  'rounded-xl bg-amber-glow px-5 py-3 text-sm font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover disabled:cursor-not-allowed disabled:opacity-40';

function FeedbackLine({ feedback }: { feedback: Feedback | null }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className={`min-h-5 text-sm ${feedback?.kind === 'error' ? 'text-status-danger' : 'text-status-success'}`}
    >
      {feedback?.text ?? ''}
    </p>
  );
}

export function SettingsTab({ session }: SettingsTabProps) {
  const [name, setName] = useState(getAdminName(session) ?? '');
  const [nameFeedback, setNameFeedback] = useState<Feedback | null>(null);
  const [isSavingName, setIsSavingName] = useState(false);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState<Feedback | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const handleName = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSavingName) return;
    setIsSavingName(true);
    setNameFeedback(null);
    const result = await saveAdminName(name);
    setIsSavingName(false);
    setNameFeedback(
      result.ok ? { kind: 'ok', text: 'Name saved.' } : { kind: 'error', text: result.message }
    );
  };

  const handlePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSavingPassword) return;

    if (password !== confirm) {
      setPasswordFeedback({ kind: 'error', text: 'The two passwords do not match.' });
      return;
    }

    setIsSavingPassword(true);
    setPasswordFeedback(null);
    const result = await changeAdminPassword(password);
    setIsSavingPassword(false);

    if (result.ok) {
      setPassword('');
      setConfirm('');
      setPasswordFeedback({ kind: 'ok', text: 'Password changed.' });
    } else {
      setPasswordFeedback({ kind: 'error', text: result.message });
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-4 sm:space-y-6">
      <section className="rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-4 sm:p-6">
        <h2 className="text-sm font-bold text-titanium-100">Your name</h2>
        <p className="mt-1 text-xs text-titanium-400">Shown in the daily briefing greeting.</p>
        <form onSubmit={(event) => void handleName(event)} noValidate className="mt-4 space-y-3">
          <div>
            <label htmlFor="settings-name" className={LABEL}>
              Name
            </label>
            <input
              id="settings-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameFeedback(null);
              }}
              className={INPUT}
            />
          </div>
          <FeedbackLine feedback={nameFeedback} />
          <button type="submit" disabled={isSavingName || name.trim().length === 0} className={BUTTON}>
            {isSavingName ? 'Saving...' : 'Save name'}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-4 sm:p-6">
        <h2 className="text-sm font-bold text-titanium-100">Change password</h2>
        <p className="mt-1 text-xs text-titanium-400">
          Signed in as {session.user.email ?? 'admin'}. Use at least {MIN_PASSWORD_LENGTH} characters.
        </p>
        <form onSubmit={(event) => void handlePassword(event)} noValidate className="mt-4 space-y-3">
          <div>
            <label htmlFor="settings-password" className={LABEL}>
              New password
            </label>
            <input
              id="settings-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setPasswordFeedback(null);
              }}
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor="settings-confirm" className={LABEL}>
              Confirm new password
            </label>
            <input
              id="settings-confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
                setPasswordFeedback(null);
              }}
              className={INPUT}
            />
          </div>
          <FeedbackLine feedback={passwordFeedback} />
          <button
            type="submit"
            disabled={isSavingPassword || password.length === 0 || confirm.length === 0}
            className={BUTTON}
          >
            {isSavingPassword ? 'Changing...' : 'Change password'}
          </button>
        </form>
      </section>
    </div>
  );
}