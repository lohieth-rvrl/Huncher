'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase-browser';
import { hasSupabase } from '@/lib/env';

export default function Login() {
  const [error, setError] = useState('');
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
      <div className="window pink plain">
        <h1 className="small-title">Hunchy POP Studio</h1>
        <p>This studio is for approved members. Sign in with your Google account.</p>
        <button className="primary" onClick={signIn}>Sign in with Google</button>
        <p role="status">{error}</p>
      </div>
    </main>
  );
}
