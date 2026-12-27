'use client';
import { useEffect } from 'react';
import { reason, useNotify } from '@/components/Dialog';
import Link from 'next/link';
import Section from '@/components/Section';
import { useSession } from '@/components/Session';
import { removeAccount, removeChannel } from '@/lib/channels';
import { GOOGLE_CLIENT_ID, hasSupabase } from '@/lib/env';

export default function Home() {
  const { email, signedIn, clientId, setClientId, accounts, channels, reload, login, error } = useSession();
  const notify = useNotify();
  const run = (fn: () => Promise<void>) => fn().catch((e) => notify({ kind: 'error', title: 'Something went wrong', message: reason(e) }));
  useEffect(() => { if (error) notify({ kind: 'error', title: 'Could not load your channels', message: error }); }, [error, notify]);

  if (!email) {
    return (
      <header className="grid">
        <h1>Huncher.</h1>
        <p className="lead">Audio and one image in.<br />A video on your channel out.</p>
        {!hasSupabase && !GOOGLE_CLIENT_ID && (
          <label>Google Client ID
            <input value={clientId} placeholder="xxxx.apps.googleusercontent.com" onChange={(e) => setClientId(e.target.value.trim())} />
          </label>
        )}
        <button className="primary" onClick={() => run(login)}>Log in with Google →</button>
      </header>
    );
  }

  return (
    <main>
      <header className="grid"><h1>Channels.</h1><p className="lead">Choose a channel to see its dashboard.</p></header>
      <Section title="Your channels" step={1}>
        {accounts.map((account) => {
          const own = channels.filter((c) => c.account === account);
          return (
            <div key={account}>
              <h3>{account}</h3>
              <ul className="channels">
                {own.map((c) => (
                  <li key={c.id}>
                    <Link href={`/channel/${c.id}`}>
                      <img src={c.picture} alt="" width={48} height={48} referrerPolicy="no-referrer" />
                      <span>{c.name} →</span>
                    </Link>
                    <button className="small" aria-label={`Remove ${c.name}`}
                      onClick={() => run(async () => { await removeChannel(signedIn, c.id); await reload(); })}>✕</button>
                  </li>
                ))}
              </ul>
              {own.length === 0 && <p className="hint">No channels connected yet.</p>}
              {account !== email.toLowerCase() && (
                <button className="small" onClick={() => {
                  if (confirm(`Remove ${account} and its channels from this app?`)) void run(async () => { await removeAccount(signedIn, account); await reload(); });
                }}>Remove account</button>
              )}
            </div>
          );
        })}
        <p><Link className="button" href="/connect">+ Connect a channel</Link></p>
        <p className="hint">Google shares one channel at a time, so connect each of your channels once.</p>
      </Section>
    </main>
  );
}
