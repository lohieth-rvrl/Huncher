'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { loadLibrary, saveAccount } from '@/lib/channels';
import { GOOGLE_CLIENT_ID, hasSupabase } from '@/lib/env';
import { supabaseBrowser } from '@/lib/supabase-browser';
import { forgetTokens, pickAccount, type Channel } from '@/lib/youtube';

type Session = {
  email: string | null;
  signedIn: boolean; // true when the list is stored in Supabase
  ready: boolean;
  clientId: string;
  setClientId: (value: string) => void;
  accounts: string[];
  channels: Channel[];
  reload: () => Promise<void>;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  error: string;
};

const Context = createContext<Session | null>(null);
export const useSession = () => useContext(Context)!;

export function SessionProvider({ user, approved, children }: { user: string | null; approved: boolean; children: React.ReactNode }) {
  const [email, setEmail] = useState(user);
  const [ready, setReady] = useState(false);
  const [clientId, setId] = useState(GOOGLE_CLIENT_ID);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [error, setError] = useState('');
  const path = usePathname();
  const signedIn = hasSupabase && Boolean(user) && approved;

  const reload = useCallback(async () => {
    const data = await loadLibrary(signedIn);
    setAccounts(data.accounts);
    setChannels(data.channels);
  }, [signedIn]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) setId(localStorage.getItem('cid') ?? '');
    const me = hasSupabase ? user : localStorage.getItem('me');
    setEmail(me);
    const load = async () => {
      if (hasSupabase && !signedIn) return;
      if (signedIn && me) await saveAccount(true, me.toLowerCase());
      await reload();
    };
    load().catch((e) => setError(e.message)).finally(() => setReady(true));
  }, [user, signedIn, reload]);

  const setClientId = (value: string) => { setId(value); localStorage.setItem('cid', value); };

  // In local mode "logging in" only records which Google account you are. It is not a security lock.
  const login = async () => {
    if (hasSupabase) return location.assign('/login');
    const found = await pickAccount(clientId);
    await saveAccount(false, found);
    localStorage.setItem('me', found);
    setEmail(found);
    await reload();
  };
  const logout = async () => {
    forgetTokens();
    if (hasSupabase) await supabaseBrowser().auth.signOut();
    else localStorage.removeItem('me');
    location.assign('/');
  };

  const links = [['/', 'Home'], ['/connect', 'Connect channel'], ['/plugins', 'Plugins'], ['/post', 'Upload']];
  const blocked = hasSupabase && user && !approved;

  return (
    <Context.Provider value={{ email, signedIn, ready, clientId, setClientId, accounts, channels, reload, login, logout, error }}>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      {email && !blocked && (
        <nav>
          <Link href="/" className="brand">Huncher.</Link>
          {links.map(([href, label]) => <Link key={href} href={href} aria-current={path === href || (href !== '/' && path.startsWith(`${href}/`)) ? 'page' : undefined}>{label}</Link>)}
          <div className="who"><span>{email}</span><button onClick={logout}>Log out</button></div>
        </nav>
      )}
      {blocked ? (
        <main className="center">
          <div className="panel">
            <h1 className="small-title">Not approved yet</h1>
            <p>{user} is not on the approved list.</p>
            <button onClick={logout}>Log out</button>
          </div>
        </main>
      ) : !ready ? (
        <p className="center">Loading…</p>
      ) : !email && path !== '/' && path !== '/login' ? (
        <main className="center"><div className="panel"><h1 className="small-title">Log in first</h1><Link className="button" href="/">Go to the home page</Link></div></main>
      ) : <div className="page" key={path}>{children}</div>}
    </Context.Provider>
  );
}
