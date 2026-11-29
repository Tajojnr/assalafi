import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';

export type SignInResult = { ok: true } | { ok: false; message: string };
export type UpdateResult = { ok: true } | { ok: false; message: string };

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 60;
export const MIN_PASSWORD_LENGTH = 8;

export async function signInAdmin(email: string, password: string): Promise<SignInResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: 'Supabase is not configured. Check the project environment variables.' };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password
  });

  if (error) {
    return { ok: false, message: 'Sign-in failed. Check the email and password.' };
  }
  return { ok: true };
}

export async function signOutAdmin(): Promise<void> {
  await supabase.auth.signOut();
}

export async function getAdminSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/** Subscribes to sign-in and sign-out. Returns an unsubscribe function. */
export function onAdminSessionChange(listener: (session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    listener(session);
  });
  return () => data.subscription.unsubscribe();
}

/** The name saved on the admin's account, or null when none has been saved yet. */
export function getAdminName(session: Session): string | null {
  const value: unknown = session.user.user_metadata['display_name'];
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function saveAdminName(name: string): Promise<UpdateResult> {
  const trimmed = name.trim();
  if (trimmed.length < MIN_NAME_LENGTH) {
    return { ok: false, message: 'Enter your full name.' };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return { ok: false, message: `Keep the name under ${MAX_NAME_LENGTH} characters.` };
  }

  const { error } = await supabase.auth.updateUser({ data: { display_name: trimmed } });
  if (error) {
    return { ok: false, message: 'Could not save the name. Check your connection and try again.' };
  }
  return { ok: true };
}

export async function changeAdminPassword(newPassword: string): Promise<UpdateResult> {
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, message: `Use at least ${MIN_PASSWORD_LENGTH} characters.` };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}