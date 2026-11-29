import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';

export type SignInResult = { ok: true } | { ok: false; message: string };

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