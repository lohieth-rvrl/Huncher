'use client';
import { useEffect } from 'react';
import { useNotify } from '@/components/Dialog';
import { supabaseBrowser } from '@/lib/supabase-browser';
import { hasSupabase } from '@/lib/env';

export default function Login() {
  const notify = useNotify();
  const setError = (message: string) => notify({ kind: 'error', title: 'Could not sign in', message });
  useEffect(() => {
    if (location.search.includes('error')) setError('Google sign-in did not finish. Please try again.');
    // Runs once, for the error that Google sent back.
  }, []);
  async function signIn() {
    if (!hasSupabase) return setError('Sign-in is not set up yet.');
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
    if (error) setError(error.message);
  }
  return (
    <main className="center">
      <div className="panel">
        <h1 className="small-title">Hunchy POP Studio</h1>
        <p>This studio is for approved members. Sign in with your Google account.</p>
        <button className="primary" onClick={signIn}>Sign in with Google</button>
      </div>
    </main>
  );
}
